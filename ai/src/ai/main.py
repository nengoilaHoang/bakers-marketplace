import asyncio
import copy
import logging
import re
from contextlib import asynccontextmanager
from typing import Annotated, cast

from fastapi import FastAPI, Header, HTTPException, Request

logging.basicConfig(level=logging.INFO)
logger = logging.getLogger(__name__)

from .agent import build_embeddings, to_lc_messages
from .agents.builder.graph import build_graph
from .agents.dashboard.agent import run_vendor_chat
from .db import close_pool, open_pool
from .schemas import (
    ChatRequest,
    ChatResponse,
    EmbedRequest,
    EmbedResponse,
    GeneratedMessage,
    StorefrontPatch,
    VendorChatRequest,
)


@asynccontextmanager
async def lifespan(_app: FastAPI):
    open_pool()
    try:
        yield
    finally:
        close_pool()


app = FastAPI(title="Bakers Marketplace AI Service", lifespan=lifespan)


@app.get("/health")
def health():
    return {"status": "ok"}


async def run_cancellable(request: Request, coro):
    task = asyncio.create_task(coro)
    try:
        while not task.done():
            done, _ = await asyncio.wait([task], timeout=1)
            if done:
                break
            if await request.is_disconnected():
                task.cancel()
                try:
                    await task
                except asyncio.CancelledError:
                    pass
                raise HTTPException(status_code=499, detail="Client disconnected")
        return task.result()
    except asyncio.CancelledError:
        task.cancel()
        raise


@app.post("/chat", response_model=ChatResponse, response_model_exclude_none=True)
async def chat(
    request: Request,
    payload: ChatRequest,
    authorization: Annotated[str | None, Header()] = None,
):
    api_key = authorization.split(" ")[1] if authorization else None
    graph = build_graph(api_key, vendor_id=payload.vendor_id)

    result = await run_cancellable(
        request,
        graph.ainvoke(
            {
                "history": to_lc_messages(payload.messages),
                "working_layout": copy.deepcopy(payload.context or {}),
                "plan": [],
                "step_index": 0,
                "step_patches": [],
                "verified_patches": [],
                "generated_messages": [],
                "errors": [],
                "retries": 0,
                "final_reply": "",
            }
        ),
    )

    out: list[GeneratedMessage] = []
    for raw in result["generated_messages"]:
        patch = raw.get("proposed_patch")
        out.append(
            GeneratedMessage(
                sender=raw["sender"],
                content=raw.get("content", ""),
                is_internal=raw.get("is_internal", False),
                tool_calls=raw.get("tool_calls"),
                tool_call_id=raw.get("tool_call_id"),
                tool_name=raw.get("tool_name"),
                tool_result=raw.get("tool_result"),
                proposed_patch=cast(StorefrontPatch | None, patch),
            )
        )

    return ChatResponse(messages=out)


@app.post("/vendor-chat", response_model=ChatResponse, response_model_exclude_none=True)
async def vendor_chat(
    request: Request,
    payload: VendorChatRequest,
    authorization: Annotated[str | None, Header()] = None,
):
    api_key = authorization.split(" ")[1] if authorization else None
    messages = await run_cancellable(request, run_vendor_chat(payload, api_key=api_key))
    return ChatResponse(messages=messages)


_EMBED_CHUNK_SIZE = 50
_EMBED_MAX_RATE_LIMIT_RETRIES = 30
_RETRY_IN_RE = re.compile(r"Please retry in (\d+(?:\.\d+)?)s")
_RETRY_DELAY_RE = re.compile(r"'retryDelay':\s*'(\d+)s'")


def _is_rate_limit_error(exc: Exception) -> bool:
    msg = str(exc)
    return "429" in msg or "RESOURCE_EXHAUSTED" in msg


def _parse_retry_delay_seconds(exc: Exception, default: float = 45.0) -> float:
    msg = str(exc)
    match = _RETRY_IN_RE.search(msg) or _RETRY_DELAY_RE.search(msg)
    if not match:
        return default
    return max(1.0, float(match.group(1)) + 2.0)


@app.post("/embed", response_model=EmbedResponse)
async def embed(req: EmbedRequest):
    if not req.texts:
        return EmbedResponse(embeddings=[])

    request_embeddings = build_embeddings()
    vectors: list[list[float]] = []

    for start in range(0, len(req.texts), _EMBED_CHUNK_SIZE):
        chunk = req.texts[start : start + _EMBED_CHUNK_SIZE]
        attempt = 0
        while True:
            try:
                chunk_vectors = await request_embeddings.aembed_documents(chunk)
                vectors.extend(chunk_vectors)
                break
            except Exception as exc:
                if (
                    not _is_rate_limit_error(exc)
                    or attempt >= _EMBED_MAX_RATE_LIMIT_RETRIES
                ):
                    raise
                attempt += 1
                delay = _parse_retry_delay_seconds(exc)
                logger.warning(
                    "Embedding rate-limited (429); retrying chunk %d-%d in %.1fs (attempt %d/%d)",
                    start,
                    start + len(chunk),
                    delay,
                    attempt,
                    _EMBED_MAX_RATE_LIMIT_RETRIES,
                )
                await asyncio.sleep(delay)

    return EmbedResponse(embeddings=vectors)
