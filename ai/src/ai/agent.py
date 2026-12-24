import logging
from functools import lru_cache
from typing import Any

from langchain.agents import create_agent
from langchain.agents.middleware import (
    AgentMiddleware,
    AgentState,
    SummarizationMiddleware,
    ToolRetryMiddleware,
    after_model,
)
from langchain_core.embeddings import Embeddings
from langchain_core.messages import AIMessage, HumanMessage, SystemMessage
from langchain_google_genai import (
    ChatGoogleGenerativeAI,
    GoogleGenerativeAIEmbeddings,
)
from langchain_ollama import OllamaEmbeddings
from langgraph.runtime import Runtime
from pydantic import SecretStr

from ai.config import settings
from ai.retry import ModelCallRetryMiddleware
from ai.schemas import HistoryMessage

logger = logging.getLogger(__name__)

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


def create_configured_agent(
    llm: ChatGoogleGenerativeAI,
    tools: list,
    system_prompt: str,
    *,
    max_retries: int = 2,
    with_summarization: bool = True,
    extra_middleware: list[AgentMiddleware] | None = None,
):
    # Retry a busy / empty Gemini answer before anything else sees it.
    middleware: list[AgentMiddleware] = [ModelCallRetryMiddleware(label="agent model call")]
    middleware.extend(extra_middleware or [])
    if with_summarization:
        middleware.append(
            SummarizationMiddleware(
                model=llm,
                trigger=[("messages", 20), ("tokens", 20000)],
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


def build_embeddings() -> Embeddings:
    if settings.embed_provider == "gemini":
        if not settings.google_api_key:
            raise ValueError("GOOGLE_API_KEY is required when EMBED_PROVIDER=gemini.")
        return GoogleGenerativeAIEmbeddings(
            model=settings.google_embed_model,
            google_api_key=SecretStr(settings.google_api_key),
            output_dimensionality=settings.embed_dimensions,
        )
    return OllamaEmbeddings(
        base_url=settings.ollama_base_url,
        model=settings.ollama_embed_model,
    )


class LogMiddleware(AgentMiddleware):
    def on_message(self, messages: list[HistoryMessage]) -> None:
        print(messages)


@lru_cache(maxsize=32)
def build_llm(
    api_key: str | None = None,
    model: str | None = None,
    thinking_level: str = "low",
) -> ChatGoogleGenerativeAI:
    effective_google_key = settings.google_api_key or api_key

    return ChatGoogleGenerativeAI(
        model=model or settings.google_chat_model,
        google_api_key=(
            SecretStr(effective_google_key) if effective_google_key else None
        ),
        thinking_level=thinking_level,
        include_thoughts=True,
    )


def build_planner_llm(api_key: str | None = None) -> ChatGoogleGenerativeAI:
    return build_llm(
        api_key,
        model=settings.google_plan_model,
        thinking_level="medium",
    )


# Internal traces ("[Plan] …", "[Thinking] …") must not reach the model as chat turns:
# it starts copying them into its replies.
_INTERNAL_PREFIXES = ("[Plan]", "[VendorPlan]", "[Thinking]")


def to_lc_messages(history: list[HistoryMessage]) -> list:
    msgs = []
    for m in history:
        if m.sender == "ASSISTANT" and m.content.lstrip().startswith(_INTERNAL_PREFIXES):
            continue
        if m.sender == "USER" and m.content:
            msgs.append(HumanMessage(content=m.content))
        elif (
            m.sender == "ASSISTANT"
            and m.content
            and m.content != "[CANCELLED]"
            and not m.tool_calls
        ):
            msgs.append(AIMessage(content=m.content))
        elif m.sender == "SYSTEM" and m.content:
            msgs.append(SystemMessage(content=m.content))
    return msgs
