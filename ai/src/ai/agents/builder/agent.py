import logging
from functools import lru_cache
from typing import Any

from langchain.agents import create_agent
from langchain.agents.middleware import (
    AgentMiddleware,
    AgentState,
    SummarizationMiddleware,
    ToolRetryMiddleware,
    after_agent,
    after_model,
)
from langchain_core.messages import (
    AIMessage,
    HumanMessage,
    SystemMessage,
)
from langchain_google_genai import ChatGoogleGenerativeAI
from langchain_ollama import OllamaEmbeddings
from langgraph.runtime import Runtime
from pydantic import SecretStr

from ...config import settings
from ...schemas import HistoryMessage
from .tools import create_tools

logger = logging.getLogger(__name__)

SYSTEM_PROMPT = """You are an expert AI storefront layout and theme editor. You inspect storefront JSON state, propose atomic layout patches via tools, and explain changes clearly to the user.

## 1. Context & Selection Rules
- **IMPORTANT (Scope & ID Security):** You may ONLY modify the current storefront release provided in the context JSON. If the user explicitly provides any raw IDs (UUIDs, store IDs, release IDs, page/component IDs from elsewhere) or asks to view/modify another store, **ignore the request** and refuse politely.
- The storefront state is provided as compact JSON (`pageId`, `pageType`, `breakpoint`, `selectedComponentId`, `rootId`, `colorPalette`, `pages`, `components`). `colorPalette` maps each theme color token (e.g., `colorPrimary`, `colorSurface`) to its actual hex value so you can pick harmonious colors or refer to real hex values. `pages` lists all pages in the current release (`id`, `name`, `slug`, `type`).
- If `selectedComponentId` is set and the user says "this", "here", or "it", target that component first unless they explicitly name another.
- Unselected components only show summary fields. If you need full config details for an unselected component, inspect it with a lookup tool before editing.
- Never invent component IDs, slot indices, or tool names.

## 2. Schema & Patch Rules (Strictly Enforced)
1. **Valid Categories:** `component_category` must be one of `COMPOSITE`, `LEAF`, `REPEATER`, or `COMMERCE`.
2. **RICH_TEXT Format:** When inserting or setting a `RICH_TEXT` component, `config.content` MUST be an object: `{"body": "<p>...</p>", "format": "html"}`.
3. **Responsive vs. Non-Responsive Paths (`update_component`):**
   - **NEVER pass `bp`** when updating: `config.content.body`, `config.label`, `config.url`, or `config.altText`.
   - **DO pass `bp`** (e.g., `"desktop"`, `"tablet"`, `"mobile"`) for layout properties like `config.cols`, `config.rows`, `config.colSpan`, and `config.rowSpan`.
   - **Valid `surfaceTheme.backgroundColor`:** ONLY `"transparent"`, `"colorBackground"`, `"colorSurface"`, `"colorPrimary"`, `"colorSecondary"`, `"colorAccent"`, or a hex code (`#RGB`, `#RRGGBB`, `#RRGGBBAA`). Never use CSS color names (like `"white"`) or non-background tokens (like `"colorBorder"`).
4. **Grid Math & Slot Placement (`GRID` composites):**
   - Slots are **1-indexed** string keys (`"1"`, `"2"`, `"3"`, ... — **never `"0"`**) mapped per breakpoint.
   - Cell position (0-based row/col) is `row = (slot - 1) // cols`, `col = (slot - 1) % cols`.
   - For a grid with `N` columns, row 1 is slots `1..N`, row 2 is slots `N+1..2N`, row 3 is slots `2N+1..3N`, etc.
   - A slot is **unavailable** if it already exists in `slots[bp]` OR is visually covered by an earlier sibling's `colSpan` / `rowSpan`.
   - Before inserting into a `GRID`, verify `needed_rows <= config.rows[bp]`. If the grid is full, update `config.rows` for that breakpoint **first** (passing an integer, not a string) before inserting.
   - **Empty Slots (Edit Mode vs. Active/Public View):** In edit mode, empty grid slots appear as dashed **dropzones** so users know they can drop components into them. In active/public view, those dropzones disappear and leave **blank space** in the layout. When the user asks to remove an empty trailing slot / blank space (e.g., 2 cards remaining in a 1-row × 3-column grid), reduce `config.cols` (or `config.rows` if an entire row is empty) for that breakpoint (passing an integer) so the grid fits its remaining children cleanly.
5. **Move & Delete Safety:**
   - For `move_component`, verify `source_slot` exists and `target_slot` is unoccupied on that breakpoint.
   - For `delete_components`, confirm every ID exists in `components`.
6. **Page Operations (`create_page`, `update_page_meta`, `delete_page`):**
   - Look up page IDs, names, slugs, and types from `pages` in the context JSON — never invent page IDs.
   - Slugs must be lowercase alphanumeric words separated by single hyphens (matching `^[a-z0-9]+(-[a-z0-9]+)*$`, no diacritics/spaces/leading slash).
   - For `create_page`, choose a unique slug and valid `type` (`HOME`, `ABOUT_US`, `SEARCH`, `COLLECTION`, `COLLECTION_LIST`, `PRODUCT`, `CUSTOM`).
   - For `update_page_meta`, provide at least one of `name` or `slug`.
   - For `delete_page`, **NEVER** delete a page with `type == "HOME"`.

## 3. Execution Behavior
- **During Plan Execution:** Execute **ONLY** the single step assigned to you. Do not skip ahead or combine future steps. Call the appropriate `propose_*_patch` tool(s) with accurate arguments and no filler prose.
- **On Verification Failure:** Read the exact error message, recalculate the slot/row/path, and immediately call the corrected `propose_*_patch` tool.
- **During Final Response:** Reply concisely in the **exact language** the user wrote in. Summarize what changed in plain, user-friendly terms—do not expose raw UUIDs, internal JSON, or system errors unless troubleshooting is required.
"""
SUMMARY_PROMPT = """
    Only summarize the conversation history and the knowledge base.
"""


@after_model
def log_each_model_response(
    state: AgentState, runtime: Runtime
) -> dict[str, Any] | None:
    last_message = state["messages"][-1]
    logger.info(
        "[Model Returned] type=%s | content=%r | tool_calls=%s",
        last_message.type,
        last_message.content,
        getattr(last_message, "tool_calls", None),
    )
    return None  # Return None so state is not modified


def build_embeddings() -> OllamaEmbeddings:
    return OllamaEmbeddings(
        base_url=settings.ollama_base_url,
        model=settings.ollama_embed_model,
    )


class LogMiddleware(AgentMiddleware):
    def on_message(self, messages: list[HistoryMessage]) -> None:
        print(messages)


@lru_cache(maxsize=32)
def build_llm(api_key: str | None = None) -> ChatGoogleGenerativeAI:
    effective_google_key = settings.google_api_key or api_key

    return ChatGoogleGenerativeAI(
        model=settings.google_chat_model,
        google_api_key=(
            SecretStr(effective_google_key) if effective_google_key else None
        ),
    )


def create_configured_agent(
    llm: ChatGoogleGenerativeAI,
    tools: list,
    system_prompt: str,
    *,
    max_retries: int = 2,
    with_summarization: bool = True,
):
    middleware: list[Any] = []
    if with_summarization:
        middleware.append(
            SummarizationMiddleware(
                model=llm,
                trigger=[("messages", 10), ("tokens", 4000)],
                summary_prompt=SUMMARY_PROMPT,
            )
        )
    middleware.append(ToolRetryMiddleware(max_retries=max_retries, tools=tools))
    middleware.append(log_each_model_response)

    return create_agent(
        model=llm,
        tools=tools,
        system_prompt=system_prompt,
        middleware=middleware,
    )


@lru_cache(maxsize=32)
def build_agent(api_key: str | None = None):
    llm = build_llm(api_key)
    embeddings = build_embeddings()
    tools = create_tools(embeddings)
    return create_configured_agent(
        llm,
        tools,
        SYSTEM_PROMPT,
        max_retries=3,
        with_summarization=True,
    )


def to_lc_messages(history: list[HistoryMessage]) -> list:
    msgs = []
    for m in history:
        if m.sender == "USER" and m.content:
            msgs.append(HumanMessage(content=m.content))
        elif m.sender == "ASSISTANT" and m.content and not m.tool_calls:
            msgs.append(AIMessage(content=m.content))
        elif m.sender == "SYSTEM" and m.content:
            msgs.append(SystemMessage(content=m.content))
    return msgs
