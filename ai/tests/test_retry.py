"""Tests for the Gemini retry helper. Run: python -m unittest discover -s tests"""

import unittest
from unittest import mock

from langchain.agents.middleware import ModelResponse
from langchain_core.messages import AIMessage, HumanMessage, ToolMessage

from ai import retry
from ai.agent import to_lc_messages
from ai.agents.builder.graph import _strip_leaked_plan
from ai.schemas import HistoryMessage


class FakeApiError(Exception):
    def __init__(self, code: int, message: str = ""):
        super().__init__(f"{code} {message}")
        self.code = code


def sequence(*outcomes):
    """An async call that raises / returns the given outcomes in order."""
    calls = {"count": 0}

    async def call():
        outcome = outcomes[calls["count"]]
        calls["count"] += 1
        if isinstance(outcome, BaseException):
            raise outcome
        return outcome

    return call, calls


class CallWithRetryTest(unittest.IsolatedAsyncioTestCase):
    def setUp(self):
        sleep = mock.patch.object(retry.asyncio, "sleep", new=mock.AsyncMock())
        self.sleep = sleep.start()
        self.addCleanup(sleep.stop)

    async def test_retries_busy_model_until_it_answers(self):
        call, calls = sequence(
            FakeApiError(503, "UNAVAILABLE high demand"),
            FakeApiError(429, "RESOURCE_EXHAUSTED"),
            "ok",
        )
        self.assertEqual(await retry.call_with_retry(call, label="t"), "ok")
        self.assertEqual(calls["count"], 3)

    async def test_waits_the_delay_gemini_asks_for(self):
        call, _ = sequence(FakeApiError(429, "Please retry in 40s"), "ok")
        await retry.call_with_retry(call, label="t")
        self.sleep.assert_awaited_once_with(42.0)

    async def test_bad_request_is_not_retried(self):
        call, calls = sequence(FakeApiError(400, "INVALID_ARGUMENT"), "ok")
        with self.assertRaises(FakeApiError):
            await retry.call_with_retry(call, label="t")
        self.assertEqual(calls["count"], 1)

    async def test_gives_up_with_model_unavailable(self):
        call, calls = sequence(*[FakeApiError(503)] * 3)
        with self.assertRaises(retry.ModelUnavailableError):
            await retry.call_with_retry(call, label="t", max_attempts=3)
        self.assertEqual(calls["count"], 3)

    async def test_empty_answer_is_retried_then_returned(self):
        call, calls = sequence("", "", "", "late")
        result = await retry.call_with_retry(
            call, label="t", is_empty=lambda r: not r, max_empty_attempts=3
        )
        self.assertEqual(result, "")
        self.assertEqual(calls["count"], 3)

    async def test_empty_then_real_answer(self):
        call, _ = sequence("", "hello")
        result = await retry.call_with_retry(call, label="t", is_empty=lambda r: not r)
        self.assertEqual(result, "hello")


class MiddlewareTest(unittest.IsolatedAsyncioTestCase):
    def setUp(self):
        sleep = mock.patch.object(retry.asyncio, "sleep", new=mock.AsyncMock())
        sleep.start()
        self.addCleanup(sleep.stop)

    async def run_middleware(self, last_message, *responses):
        handler, calls = sequence(*responses)
        request = mock.Mock(messages=[HumanMessage("hi"), last_message])
        middleware = retry.ModelCallRetryMiddleware()
        result = await middleware.awrap_model_call(request, lambda _req: handler())
        return result, calls["count"]

    async def test_retries_empty_first_move(self):
        empty = ModelResponse(result=[AIMessage(content="")])
        real = ModelResponse(result=[AIMessage(content="Xong")])
        result, count = await self.run_middleware(HumanMessage("đổi màu"), empty, real)
        self.assertIs(result, real)
        self.assertEqual(count, 2)

    async def test_empty_answer_after_tool_is_accepted(self):
        empty = ModelResponse(result=[AIMessage(content="")])
        tool = ToolMessage(content="{}", tool_call_id="1")
        result, count = await self.run_middleware(tool, empty)
        self.assertIs(result, empty)
        self.assertEqual(count, 1)

    async def test_thinking_only_counts_as_empty(self):
        thinking = ModelResponse(
            result=[AIMessage(content=[{"type": "thinking", "thinking": "hmm"}])]
        )
        real = ModelResponse(result=[AIMessage(content="", tool_calls=[{"name": "x", "args": {}, "id": "1"}])])
        result, count = await self.run_middleware(HumanMessage("hi"), thinking, real)
        self.assertIs(result, real)
        self.assertEqual(count, 2)


class HistoryCleanupTest(unittest.TestCase):
    def test_internal_traces_are_not_sent_as_history(self):
        history = [
            HistoryMessage(sender="USER", content="đổi màu"),
            HistoryMessage(sender="ASSISTANT", content='[Plan]\n[{"content":"x"}]'),
            HistoryMessage(sender="ASSISTANT", content="[Thinking]\nhmm"),
            HistoryMessage(sender="ASSISTANT", content="Đã đổi màu."),
        ]
        contents = [m.content for m in to_lc_messages(history)]
        self.assertEqual(contents, ["đổi màu", "Đã đổi màu."])

    def test_leaked_plan_is_stripped_from_reply(self):
        text = '[Plan] [{"content": "Di chuyển", "status": "in_progress"}]Mình đã di chuyển.'
        self.assertEqual(_strip_leaked_plan(text), "Mình đã di chuyển.")
        self.assertEqual(_strip_leaked_plan("Mình đã đổi màu."), "Mình đã đổi màu.")


if __name__ == "__main__":
    unittest.main()
