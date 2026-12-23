import asyncio
import copy
import logging
from contextlib import asynccontextmanager
from typing import Annotated, cast

from fastapi import FastAPI, Header, HTTPException, Request

logging.basicConfig(level=logging.INFO)
logger = logging.getLogger(__name__)

from .agent import build_embeddings, to_lc_messages
from .agents.builder.graph import build_graph
from .agents.dashboard.agent import run_vendor_chat
from .db import close_pool, open_pool
from .retry import (
    MODEL_BUSY_MESSAGE,
    ModelUnavailableError,
    call_with_retry,
    is_retryable_model_error,
)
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

    try:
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
    except ModelUnavailableError:
        return _model_busy_response()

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
    try:
        messages = await run_cancellable(
            request, run_vendor_chat(payload, api_key=api_key)
        )
    except ModelUnavailableError:
        return _model_busy_response()
    return ChatResponse(messages=messages)


def _model_busy_response() -> ChatResponse:
    """Gemini stayed busy after every retry: answer with a friendly message, not a 500."""
    return ChatResponse(
        messages=[GeneratedMessage(sender="ASSISTANT", content=MODEL_BUSY_MESSAGE)]
    )


_EMBED_CHUNK_SIZE = 50
# Seeding embeds hundreds of texts: wait out quota windows for as long as it takes.
_EMBED_MAX_ATTEMPTS = 30
_EMBED_MAX_TOTAL_SECONDS = 30 * 60


@app.post("/embed", response_model=EmbedResponse)
async def embed(req: EmbedRequest):
    if not req.texts:
        return EmbedResponse(embeddings=[])

    request_embeddings = build_embeddings()
    vectors: list[list[float]] = []

    for start in range(0, len(req.texts), _EMBED_CHUNK_SIZE):
        chunk = req.texts[start : start + _EMBED_CHUNK_SIZE]
        chunk_vectors = await call_with_retry(
            lambda chunk=chunk: request_embeddings.aembed_documents(chunk),
            label=f"embedding chunk {start}-{start + len(chunk)}",
            retry_on=is_retryable_model_error,
            max_attempts=_EMBED_MAX_ATTEMPTS,
            max_total_seconds=_EMBED_MAX_TOTAL_SECONDS,
        )
        vectors.extend(chunk_vectors)

    return EmbedResponse(embeddings=vectors)
