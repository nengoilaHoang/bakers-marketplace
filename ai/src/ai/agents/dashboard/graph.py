import json
import logging
from typing import Any, TypedDict

from langchain_core.messages import BaseMessage, SystemMessage
from langgraph.graph import END, StateGraph
from pydantic import BaseModel, Field

from ..builder.agent import build_embeddings, build_llm, create_configured_agent
from ..builder.graph import extract_text_content, parse_tool_content
from .agent import VENDOR_SYSTEM_PROMPT
from .tools import create_vendor_tools

logger = logging.getLogger(__name__)

MAX_VENDOR_PLAN_STEPS = 6


class VendorPlanOutput(BaseModel):
    needs_tools: bool = Field(
        description=(
            "True if the request needs store data, product/stock mutations, charts, "
            "or vendor FAQ/guide lookup; False only for greetings, chitchat, or "
            "out-of-scope/raw-ID requests that must be refused."
        )
    )
    steps: list[str] = Field(
        default_factory=list,
        description=(
            "Ordered list of 1 to 6 atomic steps when needs_tools is True. "
            "Empty if needs_tools is False."
        ),
    )


class VendorGraphState(TypedDict):
    history: list[BaseMessage]
    plan: list[str]
    step_index: int
    step_summaries: list[str]
    generated_messages: list[dict[str, Any]]
    final_reply: str


VENDOR_PLANNER_PROMPT = f"""You are a planner for a bakery vendor's AI Store Assistant.
Break the user's latest request into the smallest ordered atomic steps (1 to {MAX_VENDOR_PLAN_STEPS}).

## Supported Capabilities
- Read store overview, wallet balance, sales & profits, product sales, orders, ratings, products & stock.
- Search vendor FAQ & platform guide.
- Create/update/delete products and adjust stock (use bulk steps when creating or updating >1 product).
- Render visual charts (`bar` for trends or product/category comparisons, `breakdown` for horizontal proportions).

## Rules
1. **Simple 1-step requests:** Return `needs_tools=True` with 1 clear step (e.g., `["Check current wallet balance and recent entries"]`).
2. **Compound requests:** Split into ordered steps—for example:
   - Step 1: Fetch data needed (e.g., products/sales).
   - Step 2: Apply mutations (bulk create / bulk update).
   - Step 3: Render a chart from the fetched numbers if requested or helpful.
3. **Greetings / chitchat:** Return `needs_tools=False` and `steps=[]`.
4. **IMPORTANT (Scope & ID Security):** If the user explicitly provides any raw IDs (UUIDs) or asks to view/modify another store, return `needs_tools=False` and `steps=[]` so the request is ignored/refused.
"""


def build_vendor_graph(vendor_id: str, api_key: str | None = None):
    llm = build_llm(api_key)
    embeddings = build_embeddings()
    tools = create_vendor_tools(vendor_id, embeddings, api_key=api_key)
    planner = llm.with_structured_output(VendorPlanOutput)
    step_agent = create_configured_agent(
        llm, tools, VENDOR_SYSTEM_PROMPT, with_summarization=False
    )

    async def plan_node(state: VendorGraphState) -> dict[str, Any]:
        prompt = [
            SystemMessage(content=VENDOR_PLANNER_PROMPT),
            *state["history"],
        ]
        plan_result = VendorPlanOutput.model_validate(await planner.ainvoke(prompt))
        steps = (
            plan_result.steps[:MAX_VENDOR_PLAN_STEPS] if plan_result.needs_tools else []
        )
        logger.info(
            "[VendorPlanner] needs_tools=%s | steps=%s",
            plan_result.needs_tools,
            steps,
        )
        return {
            "plan": steps,
            "step_index": 0,
        }

    async def execute_node(state: VendorGraphState) -> dict[str, Any]:
        current_step = state["plan"][state["step_index"]]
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
                    f"Overall plan: {json.dumps(state['plan'], ensure_ascii=False)}\n"
                    f"{completed_block}"
                    f"Execute ONLY step {state['step_index'] + 1}/{len(state['plan'])}: {current_step}\n"
                    "Call the appropriate tool(s) for this step, then summarize the result of this step concisely."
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
                text = extract_text_content(msg.content).strip()
                if tool_calls:
                    trace.append(
                        {
                            "sender": "ASSISTANT",
                            "content": text,
                            "is_internal": True,
                            "tool_calls": tool_calls,
                        }
                    )
                elif text:
                    step_notes.append(text)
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
                if msg.name != "render_chart":
                    step_notes.append(f"{msg.name}: {raw_text[:1200]}")

        summary_line = f"Step {state['step_index'] + 1} ({current_step}): " + (
            " | ".join(step_notes) if step_notes else "completed"
        )
        logger.info(
            "[VendorExecute] step=%d/%d | trace=%d",
            state["step_index"] + 1,
            len(state["plan"]),
            len(trace),
        )
        return {
            "step_index": state["step_index"] + 1,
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

        reply = await llm.ainvoke(
            [
                SystemMessage(content=system_text),
                *state["history"],
            ]
        )
        text = extract_text_content(reply.content).strip() or "Done."
        return {
            "final_reply": text,
            "generated_messages": [
                *state["generated_messages"],
                {
                    "sender": "ASSISTANT",
                    "content": text,
                    "is_internal": False,
                    "tool_calls": None,
                },
            ],
        }

    def route_after_plan(state: VendorGraphState) -> str:
        return "execute" if state["plan"] else "respond"

    def route_after_execute(state: VendorGraphState) -> str:
        return "execute" if state["step_index"] < len(state["plan"]) else "respond"

    workflow = StateGraph(VendorGraphState)
    workflow.add_node("plan", plan_node)
    workflow.add_node("execute", execute_node)
    workflow.add_node("respond", respond_node)

    workflow.set_entry_point("plan")
    workflow.add_conditional_edges("plan", route_after_plan)
    workflow.add_conditional_edges("execute", route_after_execute)
    workflow.add_edge("respond", END)

    return workflow.compile()
