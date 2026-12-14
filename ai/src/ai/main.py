import copy
import logging
from contextlib import asynccontextmanager
from typing import Annotated, cast

from fastapi import FastAPI, Header

logging.basicConfig(level=logging.INFO)

from .agents.builder.agent import build_embeddings, to_lc_messages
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


@app.post("/chat", response_model=ChatResponse)
async def chat(
    payload: ChatRequest,
    authorization: Annotated[str | None, Header()] = None,
):
    api_key = authorization.split(" ")[1] if authorization else None
    graph = build_graph(api_key)

    result = await graph.ainvoke(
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


@app.post("/vendor-chat", response_model=ChatResponse)
async def vendor_chat(
    payload: VendorChatRequest,
    authorization: Annotated[str | None, Header()] = None,
):
    api_key = authorization.split(" ")[1] if authorization else None
    messages = await run_vendor_chat(payload, api_key=api_key)
    return ChatResponse(messages=messages)


@app.post("/embed", response_model=EmbedResponse)
async def embed(req: EmbedRequest):
    request_embeddings = build_embeddings()
    vectors = await request_embeddings.aembed_documents(req.texts)
    return EmbedResponse(embeddings=vectors)
