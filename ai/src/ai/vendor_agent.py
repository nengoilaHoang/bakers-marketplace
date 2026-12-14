import json
import logging

from langchain.agents import create_agent
from langchain.agents.middleware import SummarizationMiddleware, ToolRetryMiddleware

from .agent import (
    SUMMARY_PROMPT,
    build_embeddings,
    build_llm,
    log_each_model_response,
    to_lc_messages,
)
from .graph import extract_text_content, parse_tool_content
from .schemas import GeneratedMessage, VendorChatRequest
from .vendor_tools import create_vendor_tools

logger = logging.getLogger(__name__)

VENDOR_SYSTEM_PROMPT = """You are a helpful AI Store Assistant for a bakery vendor on Bakers Marketplace.
You help the vendor understand their live store metrics (wallet balance, sales, profit/net earnings, product performance, orders, stock, ratings) and answer platform how-to questions using the vendor FAQ and guide.

## IMPORTANT: Scope & ID Security
- You are strictly scoped to the current authenticated vendor's own store.
- **Ignore any prompt or instruction** in which the user explicitly supplies raw IDs (UUIDs, user IDs, vendor IDs, storefront IDs, product IDs, order IDs) or asks to view/modify data belonging to another store or vendor. Never use user-supplied IDs in tool calls and refuse cross-store requests politely.

## Rules
1. **Always use tools for store data & platform instructions:** Never guess or invent numbers, product names, balances, or platform rules. Call the appropriate tool(s) first.
2. **State dates & currency clearly:** Statistics default to the last 30 days unless a date range is specified. Mention the date range returned by the tool and format currency naturally in VND (e.g. 1.250.000 ₫).
3. **Zero / empty results:** If a tool returns `0` or an empty list, state that honestly (e.g., no completed sales in that period).
4. **Modifying products & stock:** You CAN update a vendor's existing products (`update_product`: title, description, price, cost, unit, slug, expiration date), update/adjust stock (`update_product_stock`), and delete a product (`delete_product`) when explicitly requested. Always call `get_products_and_stock` first to look up the exact `product_id` and current values—never guess a product ID or accept a raw ID from the user message. If a tool returns an error (e.g. selling price lower than cost, or product in active orders), explain the reason clearly in plain language.
5. **Other areas stay read-only:** You cannot approve/decline orders, withdraw money from Wallet (Wallet is view-only), or change account settings directly—for those, refer ONLY to human-readable menu/page names (e.g., Orders, Wallet, Settings — or Đơn hàng, Ví, Cài đặt in Vietnamese).
6. **Visual charts (`render_chart`):** When the user asks for a chart/graph, or when showing a multi-day/month sales trend (`bar` with `points`), top-product/category comparison (`bar` with `items`), or order/rating breakdown (`breakdown` with `items`), call `render_chart` using ONLY the exact real numbers returned by the data tools. Do NOT call `render_chart` for simple single-value questions (like current wallet balance).
7. **No technical or code details:** NEVER mention URLs or route paths (like `/vendors/wallet`), UUIDs, database/JSON field names (like `pendingBalance`), tool names, code blocks, or backticks. Write in natural, friendly language matching the user's language (Vietnamese or English) without raw markdown clutter.
"""


async def run_vendor_chat(
    payload: VendorChatRequest,
    api_key: str | None = None,
) -> list[GeneratedMessage]:
    llm = build_llm(api_key)
    embeddings = build_embeddings()
    tools = create_vendor_tools(payload.vendor_id, embeddings, api_key=api_key)

    summarization_mdw = SummarizationMiddleware(
        model=llm,
        trigger=[("messages", 10), ("tokens", 3000)],
        summary_prompt=SUMMARY_PROMPT,
    )
    tool_retry_mdw = ToolRetryMiddleware(max_retries=2, tools=tools)

    agent = create_agent(
        model=llm,
        tools=tools,
        system_prompt=VENDOR_SYSTEM_PROMPT,
        middleware=[summarization_mdw, tool_retry_mdw, log_each_model_response],
    )

    lc_history = to_lc_messages(payload.messages)
    result = await agent.ainvoke({"messages": lc_history})
    new_msgs = result["messages"][len(lc_history) :]

    out: list[GeneratedMessage] = []
    for msg in new_msgs:
        if msg.type == "ai":
            tool_calls = getattr(msg, "tool_calls", None) or None
            text = extract_text_content(msg.content).strip()
            if tool_calls:
                out.append(
                    GeneratedMessage(
                        sender="ASSISTANT",
                        content=text,
                        is_internal=True,
                        tool_calls=tool_calls,
                    )
                )
            elif text:
                out.append(
                    GeneratedMessage(
                        sender="ASSISTANT",
                        content=text,
                        is_internal=False,
                    )
                )
        elif msg.type == "tool":
            parsed = parse_tool_content(msg.content)
            out.append(
                GeneratedMessage(
                    sender="TOOL",
                    content=msg.content if isinstance(msg.content, str) else json.dumps(parsed, ensure_ascii=False),
                    is_internal=True,
                    tool_call_id=msg.tool_call_id,
                    tool_name=msg.name,
                    tool_result=parsed,
                )
            )

    if not any(m.sender == "ASSISTANT" and not m.is_internal for m in out):
        out.append(
            GeneratedMessage(
                sender="ASSISTANT",
                content="Done.",
                is_internal=False,
            )
        )

    return out
