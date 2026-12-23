"""Retry helpers for Gemini calls (chat models and embeddings).

Gemini answers 429 (quota) or 503 (model overloaded) when it is busy. The google-genai
client already retries a few times (about 30s in total); these helpers wait longer, honour
the delay Gemini asks for ("Please retry in 40s"), and can also retry an empty answer.
"""

import asyncio
import logging
import random
import re
import time
from collections.abc import Awaitable, Callable
from typing import Any, TypeVar, cast

from langchain.agents.middleware import AgentMiddleware, ModelRequest, ModelResponse
from langchain_core.messages import AIMessage, ToolMessage
from langgraph.errors import GraphBubbleUp

logger = logging.getLogger(__name__)

T = TypeVar("T")

# Defaults for one model call: enough for Gemini to recover from a demand spike,
# short enough that the vendor is not left waiting forever (they can still cancel).
DEFAULT_MAX_ATTEMPTS = 10
DEFAULT_MAX_TOTAL_SECONDS = 180.0
# An empty answer is retried only a few times: it costs a full call and may be the real answer.
DEFAULT_MAX_EMPTY_ATTEMPTS = 3
MAX_BACKOFF_SECONDS = 30.0

MODEL_BUSY_MESSAGE = (
    "Xin lỗi, Gemini đang quá tải nên mình chưa trả lời được. "
    "Bạn thử gửi lại sau ít phút nhé!"
)

_RETRY_IN_RE = re.compile(r"Please retry in (\d+(?:\.\d+)?)s")
_RETRY_DELAY_RE = re.compile(r"'retryDelay':\s*'(\d+(?:\.\d+)?)s'")
_RETRYABLE_STATUS_CODES = {429, 500, 502, 503, 504}
_RETRYABLE_MARKERS = (
    "RESOURCE_EXHAUSTED",
    "UNAVAILABLE",
    "DEADLINE_EXCEEDED",
    "high demand",
    "overloaded",
)
_NETWORK_ERROR_NAMES = {
    "ConnectError",
    "ConnectTimeout",
    "PoolTimeout",
    "ReadError",
    "ReadTimeout",
    "RemoteProtocolError",
    "WriteTimeout",
}


class ModelUnavailableError(RuntimeError):
    """Gemini stayed busy for every attempt."""


def is_rate_limit_error(exc: BaseException) -> bool:
    msg = str(exc)
    return "429" in msg or "RESOURCE_EXHAUSTED" in msg


def is_retryable_model_error(exc: BaseException) -> bool:
    """Busy / quota / network errors are worth retrying; bad requests or keys are not."""
    if isinstance(exc, (asyncio.CancelledError, GraphBubbleUp, ModelUnavailableError)):
        return False
    if isinstance(exc, (TimeoutError, ConnectionError)):
        return True
    if type(exc).__name__ in _NETWORK_ERROR_NAMES:
        return True
    code = getattr(exc, "code", None)
    if not isinstance(code, int):
        code = getattr(exc, "status_code", None)
    if isinstance(code, int):
        return code in _RETRYABLE_STATUS_CODES
    msg = str(exc)
    if is_rate_limit_error(exc):
        return True
    return any(marker in msg for marker in _RETRYABLE_MARKERS) or bool(
        re.search(r"\b(500|502|503|504)\b", msg)
    )


def parse_retry_delay_seconds(exc: BaseException) -> float | None:
    """The wait Gemini asks for in a 429 message, plus a small buffer."""
    msg = str(exc)
    match = _RETRY_IN_RE.search(msg) or _RETRY_DELAY_RE.search(msg)
    if not match:
        return None
    return max(1.0, float(match.group(1)) + 2.0)


def backoff_seconds(attempt: int) -> float:
    """2s, 4s, 8s, 16s, then 30s, with up to 1s of jitter."""
    return min(MAX_BACKOFF_SECONDS, 2.0**attempt) + random.uniform(0, 1)


async def call_with_retry(
    call: Callable[[], Awaitable[T]],
    *,
    label: str,
    is_empty: Callable[[T], bool] | None = None,
    retry_on: Callable[[BaseException], bool] = is_retryable_model_error,
    max_attempts: int = DEFAULT_MAX_ATTEMPTS,
    max_empty_attempts: int = DEFAULT_MAX_EMPTY_ATTEMPTS,
    max_total_seconds: float = DEFAULT_MAX_TOTAL_SECONDS,
) -> T:
    """Run `call` until it returns a real result.

    Retries errors accepted by `retry_on` and, when `is_empty` is given, results it
    flags as empty (at most `max_empty_attempts` calls for those). Gives up after
    `max_attempts` calls or once the next wait would pass `max_total_seconds`: an error
    then raises `ModelUnavailableError`, an empty result is returned as is so the
    caller can fall back.
    """
    started = time.monotonic()
    attempt = 0
    empty_attempts = 0
    result: T | None = None
    while True:
        attempt += 1
        error: BaseException | None = None
        try:
            result = await call()
        except Exception as exc:
            if not retry_on(exc):
                raise
            error = exc
        else:
            if is_empty is None or not is_empty(result):
                return result
            empty_attempts += 1

        delay = (parse_retry_delay_seconds(error) if error else None) or backoff_seconds(
            attempt
        )
        elapsed = time.monotonic() - started
        out_of_tries = attempt >= max_attempts or (
            error is None and empty_attempts >= max_empty_attempts
        )
        if out_of_tries or elapsed + delay > max_total_seconds:
            if error is not None:
                logger.error(
                    "[Retry] %s failed after %d attempts (%.0fs): %s",
                    label,
                    attempt,
                    elapsed,
                    error,
                )
                raise ModelUnavailableError(str(error)) from error
            logger.error(
                "[Retry] %s still empty after %d attempts (%.0fs)", label, attempt, elapsed
            )
            return cast(T, result)

        logger.warning(
            "[Retry] %s %s; retrying in %.1fs (attempt %d/%d)",
            label,
            f"failed: {str(error)[:200]}" if error else "returned an empty answer",
            delay,
            attempt,
            max_attempts,
        )
        await asyncio.sleep(delay)


def message_has_output(message: Any) -> bool:
    """True when an AI message has visible text or tool calls (thinking alone does not count)."""
    if getattr(message, "tool_calls", None):
        return True
    content = getattr(message, "content", None)
    if isinstance(content, str):
        return bool(content.strip())
    if isinstance(content, list):
        for block in content:
            if isinstance(block, str) and block.strip():
                return True
            if (
                isinstance(block, dict)
                and block.get("type") != "thinking"
                and isinstance(block.get("text"), str)
                and block["text"].strip()
            ):
                return True
    return False


def _response_is_empty(response: Any) -> bool:
    messages = response.result if isinstance(response, ModelResponse) else [response]
    ai_messages = [m for m in messages if isinstance(m, AIMessage)]
    return not any(message_has_output(m) for m in ai_messages)


class ModelCallRetryMiddleware(AgentMiddleware):
    """Retries only the model call inside an agent, never the tools.

    Re-running a whole agent step could repeat tool calls that write data (create a
    product twice); retrying just the model request is always safe.
    """

    def __init__(
        self,
        *,
        label: str = "model call",
        max_attempts: int = DEFAULT_MAX_ATTEMPTS,
        max_total_seconds: float = DEFAULT_MAX_TOTAL_SECONDS,
    ) -> None:
        super().__init__()
        self.label = label
        self.max_attempts = max_attempts
        self.max_total_seconds = max_total_seconds

    async def awrap_model_call(
        self,
        request: ModelRequest,
        handler: Callable[[ModelRequest], Awaitable[ModelResponse]],
    ) -> ModelResponse:
        # Right after a tool result an empty answer is normal ("done, nothing to add"),
        # so only the model's first move of the turn has to say or do something.
        after_tool = bool(request.messages) and isinstance(request.messages[-1], ToolMessage)
        return await call_with_retry(
            lambda: handler(request),
            label=self.label,
            is_empty=None if after_tool else _response_is_empty,
            max_attempts=self.max_attempts,
            max_total_seconds=self.max_total_seconds,
        )
