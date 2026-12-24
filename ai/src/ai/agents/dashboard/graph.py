import copy
import json
import logging
from typing import Any, Literal, TypedDict

from langchain.agents import create_agent
from langchain.agents.middleware import TodoListMiddleware
from langchain_core.messages import BaseMessage, SystemMessage
from langgraph.graph import END, StateGraph

from ...agent import (
    build_embeddings,
    build_llm,
    build_planner_llm,
    create_configured_agent,
)
from ..builder.graph import (
    extract_text_content,
    extract_thinking_content,
    parse_tool_content,
)
from .agent import VENDOR_SYSTEM_PROMPT
from .tools import create_vendor_tools
from ...retry import ModelCallRetryMiddleware, call_with_retry

logger = logging.getLogger(__name__)

MAX_VENDOR_PLAN_STEPS = 4


class TodoItem(TypedDict):
    content: str
    status: Literal["pending", "in_progress", "completed"]


class VendorGraphState(TypedDict):
    history: list[BaseMessage]
    todos: list[TodoItem]
    step_index: int
    step_summaries: list[str]
    generated_messages: list[dict[str, Any]]
    final_reply: str


VENDOR_PLANNER_PROMPT = f"""You are a planner for a bakery vendor's AI Store Assistant.
Break the user's latest request into the smallest ordered atomic steps (1 to {MAX_VENDOR_PLAN_STEPS}).

## Supported Capabilities
- Read store overview, wallet balance, sales & profits, product sales, orders, ratings, products & stock.
- Search vendor FAQ & platform guide.
- Create/update/delete products and adjust stock (use bulk steps when creating, updating, or deleting >1 product).
- Render visual charts (`bar` for trends or product/category comparisons, `breakdown` for horizontal proportions).

## Rules
1. **No tools needed:** For greetings, chitchat, or replies that do not need store data, tools, or guides, do NOT call `write_todos`. Reply directly without calling any tool.
2. **Simple 1-step requests:** Call `write_todos` once with 1 clear item marked `"in_progress"` (e.g., `"Check current wallet balance and recent entries"`).
3. **Compound requests:** Call `write_todos` once with 1 to {MAX_VENDOR_PLAN_STEPS} ordered, atomic items (first `"in_progress"`, remaining `"pending"`), for example:
   - Step 1: Fetch data needed (e.g., products/sales).
   - Step 2: Apply mutations (bulk create / bulk update / bulk delete).
   - Step 3: Render a chart from the fetched numbers if requested or helpful.
4. **IMPORTANT (Scope & ID Security):** If the user explicitly provides any raw IDs (UUIDs) or asks to view/modify another store, do NOT call `write_todos` so the request is ignored/refused.
"""


def build_vendor_graph(vendor_id: str, api_key: str | None = None):
    llm = build_llm(api_key)
    planner_llm = build_planner_llm(api_key)
    embeddings = build_embeddings()
    tools = create_vendor_tools(vendor_id, embeddings, api_key=api_key)
    planner_agent = create_agent(
        model=planner_llm,
        tools=[],
        middleware=[
            TodoListMiddleware(
                system_prompt=(
                    "Use the `write_todos` tool to create a structured task list "
                    "ONLY when the request needs store data, product/stock mutations, "
                    "charts, or vendor FAQ/guide lookup."
                ),
                tool_description=(
                    "Create the ordered list of atomic store-assistant steps."
                ),
            ),
            ModelCallRetryMiddleware(label="vendor planner"),
        ],
    )
    step_agent = create_configured_agent(
        llm, tools, VENDOR_SYSTEM_PROMPT, with_summarization=False
    )

    async def plan_node(state: VendorGraphState) -> dict[str, Any]:
        prompt = [
            SystemMessage(content=VENDOR_PLANNER_PROMPT),
            *state["history"],
        ]
        plan_result = await planner_agent.ainvoke({"messages": prompt})
        raw_todos = plan_result.get("todos") or []
        todos: list[TodoItem] = []
        for idx, item in enumerate(raw_todos[:MAX_VENDOR_PLAN_STEPS]):
            content = (
                item.get("content", "").strip()
                if isinstance(item, dict)
                else str(item).strip()
            )
            if not content:
                continue
            todos.append(
                {
                    "content": content,
                    "status": "in_progress" if idx == 0 else "pending",
                }
            )

        logger.info(
            "[VendorPlanner] needs_tools=%s | todos=%s",
            bool(todos),
            todos,
        )
        reasoning_trace: list[dict[str, Any]] = []
        if todos:
            reasoning_trace.append(
                {
                    "sender": "ASSISTANT",
                    "content": f"[VendorPlan]\n{json.dumps(todos, ensure_ascii=False)}",
                    "is_internal": True,
                    "tool_calls": None,
                }
            )
        return {
            "todos": todos,
            "step_index": 0,
            "generated_messages": [
                *state["generated_messages"],
                *reasoning_trace,
            ],
        }

    async def execute_node(state: VendorGraphState) -> dict[str, Any]:
        todos = state.get("todos", [])
        current_step = todos[state["step_index"]]["content"]
        plan_texts = [t["content"] for t in todos]
        completed_block = ""
        if state["step_summaries"]:
            completed_block = (
                "\nCompleted earlier steps and their findings (reuse these numbers/IDs instead of repeating work):\n- "
                + "\n- ".join(state["step_summaries"])
                + "\n"
            )

        step_prompt = [
            SystemMessage(
                content=(
                    f"Overall plan: {json.dumps(plan_texts, ensure_ascii=False)}\n"
                    f"{completed_block}"
                    f"Execute ONLY step {state['step_index'] + 1}/{len(todos)}: {current_step}\n"
                    "Call the appropriate tool(s) for this step, then summarize the result of this step concisely.\n"
                    "IMPORTANT: Do NOT call `render_chart` during a data-fetching step if a later step in the plan is dedicated to rendering the chart, and NEVER call `render_chart` again if an earlier step already rendered that chart."
                )
            ),
            *state["history"],
        ]

        result = await step_agent.ainvoke({"messages": step_prompt})
        new_msgs = result["messages"][len(step_prompt) :]

        trace: list[dict[str, Any]] = []
        step_notes: list[str] = []

        for msg in new_msgs:
            if msg.type == "ai":
                tool_calls = getattr(msg, "tool_calls", None) or None
                thinking = extract_thinking_content(msg.content).strip()
                text = extract_text_content(msg.content).strip()
                if tool_calls:
                    content_parts = [p for p in (thinking, text) if p]
                    trace.append(
                        {
                            "sender": "ASSISTANT",
                            "content": "\n\n".join(content_parts),
                            "is_internal": True,
                            "tool_calls": tool_calls,
                        }
                    )
                elif thinking or text:
                    if text:
                        step_notes.append(text)
                    content_parts = [
                        f"[Thinking]\n{thinking}" if thinking else "",
                        text,
                    ]
                    trace.append(
                        {
                            "sender": "ASSISTANT",
                            "content": "\n\n".join(p for p in content_parts if p),
                            "is_internal": True,
                            "tool_calls": None,
                        }
                    )
            elif msg.type == "tool":
                parsed = parse_tool_content(msg.content)
                raw_text = (
                    msg.content
                    if isinstance(msg.content, str)
                    else json.dumps(parsed, ensure_ascii=False)
                )
                trace.append(
                    {
                        "sender": "TOOL",
                        "content": raw_text,
                        "is_internal": True,
                        "tool_calls": None,
                        "tool_call_id": msg.tool_call_id,
                        "tool_name": msg.name,
                        "tool_result": parsed,
                    }
                )
                if msg.name == "render_chart":
                    chart_title = (
                        parsed.get("title") if isinstance(parsed, dict) else ""
                    )
                    chart_kind = (
                        parsed.get("kind") if isinstance(parsed, dict) else ""
                    )
                    step_notes.append(
                        f"render_chart: ALREADY RENDERED {chart_kind} chart '{chart_title}'"
                    )
                else:
                    step_notes.append(f"{msg.name}: {raw_text[:8000]}")

        summary_line = f"Step {state['step_index'] + 1} ({current_step}): " + (
            " | ".join(step_notes) if step_notes else "completed"
        )
        next_index = state["step_index"] + 1
        updated_todos = copy.deepcopy(todos)
        if state["step_index"] < len(updated_todos):
            updated_todos[state["step_index"]]["status"] = "completed"
        if next_index < len(updated_todos):
            updated_todos[next_index]["status"] = "in_progress"

        logger.info(
            "[VendorExecute] step=%d/%d | trace=%d",
            state["step_index"] + 1,
            len(todos),
            len(trace),
        )
        return {
            "todos": updated_todos,
            "step_index": next_index,
            "step_summaries": [*state["step_summaries"], summary_line],
            "generated_messages": [*state["generated_messages"], *trace],
        }

    async def respond_node(state: VendorGraphState) -> dict[str, Any]:
        if state["step_summaries"]:
            findings = "\n".join(state["step_summaries"])
            system_text = (
                f"{VENDOR_SYSTEM_PROMPT}\n\n"
                "You are writing the final user-facing reply. "
                "All planned steps below have ALREADY been executed. "
                "Synthesize a clear, friendly response in the exact language the user wrote in using ONLY the verified findings below. "
                "NEVER expose URLs, UUIDs, database/JSON field names, or tool names.\n\n"
                f"Executed findings:\n{findings}"
            )
        else:
            system_text = (
                f"{VENDOR_SYSTEM_PROMPT}\n\n"
                "Respond directly and concisely in the user's language without calling tools. "
                "If the user supplied raw IDs or asked about another store, refuse politely."
            )

        messages = [SystemMessage(content=system_text), *state["history"]]
        reply = await call_with_retry(
            lambda: llm.ainvoke(messages),
            label="vendor reply",
            is_empty=lambda r: not extract_text_content(r.content).strip(),
        )
        thinking = extract_thinking_content(reply.content).strip()
        reasoning_trace: list[dict[str, Any]] = []
        if thinking:
            reasoning_trace.append(
                {
                    "sender": "ASSISTANT",
                    "content": f"[Thinking]\n{thinking}",
                    "is_internal": True,
                    "tool_calls": None,
                }
            )
        text = extract_text_content(reply.content).strip()
        if not text:
            # call_with_retry already asked again; fall back to the findings or an apology.
            text = (
                "\n".join(state["step_summaries"])
                or "Xin lỗi, mình chưa thể trả lời câu hỏi này lúc này. Bạn thử hỏi cụ thể hơn nhé!"
            )
        return {
            "final_reply": text,
            "generated_messages": [
                *state["generated_messages"],
                *reasoning_trace,
                {
                    "sender": "ASSISTANT",
                    "content": text,
                    "is_internal": False,
                    "tool_calls": None,
                },
            ],
        }

    def route_after_plan(state: VendorGraphState) -> str:
        return "execute" if state.get("todos") else "respond"

    def route_after_execute(state: VendorGraphState) -> str:
        return (
            "execute"
            if state["step_index"] < len(state.get("todos", []))
            else "respond"
        )

    workflow = StateGraph(VendorGraphState)
    workflow.add_node("plan", plan_node)
    workflow.add_node("execute", execute_node)
    workflow.add_node("respond", respond_node)

    workflow.set_entry_point("plan")
    workflow.add_conditional_edges("plan", route_after_plan)
    workflow.add_conditional_edges("execute", route_after_execute)
    workflow.add_edge("respond", END)

    return workflow.compile()
