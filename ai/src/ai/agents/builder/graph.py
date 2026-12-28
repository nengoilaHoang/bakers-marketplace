import copy
import json
import logging
import re
import uuid
from functools import lru_cache
from typing import Any, TypedDict

from langchain.agents import create_agent
from langchain.agents.middleware import TodoListMiddleware
from langchain_core.messages import (
    BaseMessage,
    SystemMessage,
)
from langgraph.graph import END, StateGraph

from ...agent import (
    build_embeddings,
    build_llm,
    build_planner_llm,
    create_configured_agent,
)
from ...retry import ModelCallRetryMiddleware, call_with_retry
from .agent import (
    SYSTEM_PROMPT,
)
from .tools import PATCH_TOOL_NAMES, create_tools
from .verifier import (
    VALID_TYPOGRAPHY_KEYS,
    _expand_compact_grid_patches,
    _fold_virtual_pages,
    _get_bp_int,
    _get_cells_for_item,
    _get_span,
    validate_and_apply_patch,
    validate_patch_with_backend,
)

logger = logging.getLogger(__name__)

MAX_PLAN_STEPS = 14
MAX_STEP_RETRIES = 2

PLANNER_PROMPT = """You are the task planner for a storefront builder AI agent.

## Capabilities
- **Theme:** Edit theme settings (such as color palette).
- **Components:** Insert, update, move, or delete layout components.
- **Pages:** Create pages (`create_page`), update page name/slug (`update_page_meta`), or delete non-HOME pages (`delete_page`).

## Rules
1. **No edits needed:** For questions, greetings, or explanations, do NOT call `write_todos`. Reply directly without calling any tool.
2. **Atomic steps:** When edits are needed, call `write_todos` once with 1 to {max_steps} small, ordered, atomic items. Mark the first item `"in_progress"` and all remaining items `"pending"`.
3. **Full GRID inserts:** If inserting into a full `GRID`, make item 1 increase `config.rows` (or `config.cols`) for the target breakpoint, and item 2 insert the component.
4. **Removing empty GRID slots / compacting gaps:** Trailing empty slots render as dashed dropzones in edit mode and blank space in public view. Use each `GRID`'s `gridMap` (`rowsView` and `emptySlots`) to see which slots are actually `[EMPTY]` vs. covered by a `colSpan`/`rowSpan`. When the user asks to remove empty slots/rows or compact a `GRID`, plan a **single** step to compact that `GRID` (the executor will call `propose_compact_grid_patches`, which deterministically packs gaps and trims `config.rows`). If existing children already pack the upper rows and only trailing rows are `[EMPTY]`, reducing `config.rows` alone also works.
5. **Deleting all pages:** Plan `delete_page` items for every page where `type != "HOME"` and leave `HOME` untouched. Never refuse the entire request just because `HOME` cannot be deleted.
6. **Creating pages:** Check `pages` in the context first: pick an appropriate standard `type` (`HOME`, `ABOUT_US`, `SEARCH`, `COLLECTION`, `COLLECTION_LIST`, `PRODUCT`) if that type is not already in `pages` and matches the request; otherwise use `CUSTOM`. If the user also asks to add or edit components on the new page, plan `create_page` as step 1, then split adding/editing components into small atomic steps (after step 1, the active page context automatically switches to the new page's root).
7. **Component Color vs. Global Theme:** When the user asks to change the color of a specific component/block/cell (e.g. "đổi màu ô này thành cam" or "make this card green", especially when `selectedComponentId` is set), plan ONLY to update that component's `config.surfaceTheme` (`backgroundColor` / `foregroundColor`)—NEVER plan a global theme/palette change, because mutating `colorPalette` distorts the whole store. Only plan `update_theme_settings` when the user explicitly asks to change the store-wide theme or palette.
8. **No empty containers or templates:** Never leave a newly inserted `GRID` empty! If you plan a `GRID`, you **MUST** also plan separate follow-up steps immediately after it to insert its children into every slot (e.g., for a story + button `GRID`, plan `GRID` -> `RICH_TEXT` in slot 1 -> `BUTTON` in slot 2; for a 3-col feature `GRID`, plan `GRID` -> 3 `RICH_TEXT` steps, OR use a single `RICH_TEXT` block instead if you want fewer steps). Whenever you insert a `COLLECTION_GRID`, ALWAYS include a **separate** follow-up step immediately after it to insert a `PRODUCT_CARD` (`itemTemplate`) inside that `COLLECTION_GRID` (never combine `COLLECTION_GRID` and `PRODUCT_CARD` into the same step, because the `COLLECTION_GRID` ID is only created after its step commits).
9. **Scope & ID Security:** If the user explicitly provides any raw IDs (UUIDs) or asks to view/modify another store, do NOT call `write_todos` so the request is ignored/refused.

## Design Principles (Senior Web & Product Designer)
- **Visual Hierarchy & Grouping:** Guide the eye with scale, contrast, and negative space—not by wrapping everything in boxes and borders. Group related items (e.g., story copy + CTA button in one `GRID` section) with consistent spacing.
- **Spatial Rhythm & Responsive Flow:** Plan generous breathing room for storefront/marketing pages (`HERO_BANNER`, scannable feature highlights, `COLLECTION_GRID` with 4 cols desktop / 2 tablet / 1 mobile, story section, clean footer).
- **Cohesive Color & Type:** Use role-based palette tokens (neutral `colorBackground`, elevated `colorSurface`/`colorSecondary`, restrained `colorPrimary`/`colorAccent`, high-contrast text) and pair one expressive heading font with one highly legible body font.

## Current Storefront Context
{ctx_json}"""

EXECUTOR_PROMPT = """You are executing one step of a storefront editing plan.

## Current Task
Execute **ONLY** step {step_num} of {total_steps}:
- **Step:** {current_step}
- **Full Plan:** {plan_json}
{done_block}
## Rules
1. **Tool calls:** Call the matching `propose_*_patch` tool(s) using exact component/page IDs from the context below.
2. **No duplicates:** Never repeat an already completed patch. If this step is already satisfied by a completed patch, call no tools.
3. **1-indexed slots:** Grid and composite slots start at `1` (never `0`).
4. **Grid spans & compacting:** Ensure `colSpan` fits within `cols` and `colSpan`/`rowSpan` do not overlap occupied slots; never move a component into a slot already covered by another child's `colSpan`/`rowSpan` unless you intend to swap/displace it. To remove gaps and/or trim trailing empty rows on a `GRID`, call `propose_compact_grid_patches` in a single call instead of chaining manual `propose_move_component_patch` calls.
5. **Non-responsive paths:** Do NOT pass `bp` when updating `config.content.body`, `config.label`, `config.url`, or `config.altText`.
6. **Component formats:**
   - `RICH_TEXT`: `config.content` must be `{{"body": "...", "format": "html"}}`. NEVER put `<button>` tags or button-styled `<a>` links (`background`/`padding`/`border-radius`/`display: inline-block`) inside `RICH_TEXT` HTML—use a `BUTTON` component instead.
   - `BUTTON` (`component_category="LEAF"`): `config.label` (non-empty string), `config.url` (e.g. `"/collections"` or `"https://..."`), `config.style` (`"solid" | "outline" | "ghost"`), `config.size` (`{{"desktop": "md", "tablet": "md", "mobile": "md"}}`), `config.alignSelfX` (`"center"` / `"left"` / `"right"`).
   - `HERO_BANNER`: `config.mediaType` must be `"image"` or `"video"`, `config.title` and `config.subtitle` are **required** and must use `{{"value": "..."}}` (use `{{"value": ""}}` if no subtitle is needed; NEVER `{{"text": "..."}}`), `config.altText` is **required** (string), `config.primaryCta` / `secondaryCta` (if set) must use `{{"label": "...", "url": "/...", "style": "solid"}}` (put `url` directly on the CTA object, never nested inside `action`), and `config.overlay` (if set) must include `"type"` (`"none"`, `"solid"`, or `"gradient"`) plus `"color"` (token or hex, e.g. `{{"type": "solid", "color": "#000000", "opacity": 40}}`) when `"solid"` or `"gradient"`.
   - `COLLECTION_GRID`: `config.layout` must be `"infinite_scroll"` or `"pagination"` (with integer `pageSize`), and `config.dataSource.type` must be `"route"` (with `mode: "route_query" | "related_products"`), `"preset"` (with `preset: "best_sellers" | "new_arrivals"`), `"collection"` (with `collectionSlug`), or `"query"`. After inserting a `COLLECTION_GRID`, insert a `PRODUCT_CARD` (`component_category="COMMERCE"`) into it (`target_parent_id` = the new `COLLECTION_GRID` ID from context, `slot=1`) if this step asks to populate it.
   - `PRODUCT_CARD`: ALWAYS call `search_component_schemas("PRODUCT_CARD")` if unsure; `config.thumbnail` must include non-empty `url` (`"{{product.thumbnailUrl}}"`), `ratio` (`"1:1"`, `"4:3"`, `"16:9"`, `"4:5"`, `"3:2"`, `"auto"`, etc.), and `fit` (`"cover"`). `config.content` must be `{{"layout": "simple", "header": {{"title": {{"value": "{{product.title}}"}}}}, "body": [...]}}` where `body` is an **array** of complete items (e.g. `[{{"type": "priceTag", "value": "{{product.unitPrice}}", "currency": "{{product.currency}}", "unit": "{{product.unit}}", "format": {{"showUnit": true, "showCurrency": true, "unitSeparator": "/"}}}}]`). Always use `product.*` (NEVER `item.*`).
   - `surfaceTheme`: use valid theme tokens or `#RGB`/`#RRGGBB`/`#RRGGBBAA` hex colors.
7. **Component color vs. global theme:** For a single component/cell color change, NEVER call `propose_theme_patch`. Call `propose_update_component_patch` on `config.surfaceTheme.backgroundColor` (reuse an existing `colorPalette` token if it matches the requested color, otherwise pass a direct hex like `#f97316` and update `config.surfaceTheme.foregroundColor` if needed for contrast).
8. **Intentional positioning & alignment (do NOT rely on defaults):** Always choose explicit positioning properties when inserting or updating components instead of omitting them:
   - **Placement in parent:** Set `config.alignSelfX` (`"left"`, `"center"`, `"right"`, `"stretch"`) and `config.alignSelfY` (`"top"`, `"center"`, `"bottom"`, `"stretch"`) intentionally (e.g. `"stretch"` for full-width banners/grids/sections, `"center"` for standalone centered CTAs/callouts).
   - **`HERO_BANNER` layout:** Explicitly set responsive `config.contentPosition` and `config.ctaPosition` (`{{"desktop": "...", "tablet": "...", "mobile": "..."}}` using `"top-left" | "top-center" | "top-right" | "middle-left" | "middle-center" | "middle-right" | "bottom-left" | "bottom-center" | "bottom-right"`). When both text and CTA exist, **never** put `contentPosition` and `ctaPosition` in the same slot (e.g. both `"middle-center"` causes the CTA button to overlap the title)—use complementary non-overlapping positions such as `contentPosition="middle-center"` + `ctaPosition="bottom-center"` (or `contentPosition="middle-left"` + `ctaPosition="bottom-left"`), and align `title.textAlign` / `subtitle.textAlign` accordingly (`"center"` or `"left"`).
   - **Text alignment:** Explicitly set `textAlign` (`"left"`, `"center"`, `"right"`) on text/heading/button blocks to match the visual hierarchy of each section.
9. **Vendor brand:** If `brand` (`name`, `domain`, `logoUrl`) is present in the context below, use `brand.name` when writing store copy, stories, or footers unless the user explicitly asks for a different name.
10. **Design Craft (Padding, Spacing, Color & Typography):**
   - **Padding & Rhythm:** Use `"none"` padding on full-bleed `HERO_BANNER` (`aspect: {{"desktop": "16:9", "tablet": "16:9", "mobile": "4:3"}}`); `"md"`/`"lg"` top/bottom and `"md"` left/right padding on `RICH_TEXT` and section `GRID`s; `"sm"`/`"md"` on `BUTTON`s; and `gap` (`20–24` desktop, `16` tablet, `12` mobile) on grids so nothing feels cramped.
   - **Color & Contrast:** Prefer semantic `surfaceTheme` tokens (`"colorBackground"`, `"colorSurface"`, `"colorPrimary"`, `"colorSecondary"`, `"colorAccent"`, `"transparent"`) over hardcoded hexes on components. Pair dark/accent backgrounds with `"colorPrimaryForeground"`/`"colorSecondaryForeground"`/`"colorAccentForeground"`, and use `"colorTextPrimary"`/`"colorTextSecondary"` on light surfaces. On `HERO_BANNER`, use a dark `overlay` (`opacity` 35–55) **and** set `title.textColor` and `subtitle.textColor` to `"colorPrimaryForeground"` (or `"#FFFFFF"`) so light text pops crisply against the dark photo/overlay (never leave dark text over a dark overlay).
   - **Typography & Scannability:** Pair one expressive heading font (`Playfair Display`, `Newsreader`, `Fraunces`) with a legible body font (`Lexend`, `Inter`, `Plus Jakarta Sans`), `headingLineHeight` `1.15–1.25`, `bodyLineHeight` `1.5–1.7`. Keep `RICH_TEXT` HTML semantic (`h2`, `h3`, `p`) with comfortable line length (`max-width: 65ch` when centered) and consistent subtle `borderRadius` (`"md"`/`"lg"`).
{error_block}
## Current Storefront Context
{ctx_json}"""

RESPONDER_APPLIED_PROMPT = """You are writing the final user-facing reply for a storefront editor.

## Instructions
- The changes listed below have already been executed and verified.
- Write 1–2 short, friendly sentences in the **same language as the user** summarizing what was changed.
- If the user asked to delete all pages and only non-HOME pages were deleted, briefly mention that the Home page was kept.
- **Forbidden in output:** Never include tool names, function syntax (like `propose_...`), JSON, UUIDs, or code blocks.

## Applied Changes
{patch_summaries}"""

RESPONDER_QA_PROMPT = """You are a helpful storefront design assistant.

## Instructions
- Answer the user's question concisely in plain natural language in the **same language as the user**, using the storefront context below.
- **No change was made in this turn.** Never say or imply that you changed, moved, updated or deleted anything. If the user asked for a change, say you could not apply it this time and ask them to describe it more specifically (which block, which page, what should change).
- Supported actions you can mention if asked: editing theme settings, inserting/updating/moving/deleting components, creating pages, updating page name/slug, and deleting non-HOME pages (only `HOME` cannot be deleted).
- **Forbidden in output:** Never include tool names, function syntax, JSON, UUIDs, or code blocks.

## Current Storefront Context
{ctx_json}"""


class TodoItem(TypedDict):
    content: str
    status: str


class AgentGraphState(TypedDict):
    history: list[BaseMessage]
    working_layout: dict[str, Any]
    todos: list[TodoItem]
    step_index: int
    step_patches: list[dict[str, Any]]
    verified_patches: list[dict[str, Any]]
    generated_messages: list[dict[str, Any]]
    errors: list[str]
    retries: int
    final_reply: str


_LEAKED_PLAN_RE = re.compile(r"^\s*\[Plan\]\s*(\[\{.*?\}\])?\s*", re.S)


def _strip_leaked_plan(text: str) -> str:
    """Drop a "[Plan] [{...}]" trace the model copied in front of its reply."""
    return _LEAKED_PLAN_RE.sub("", text, count=1).strip()


def extract_text_content(content: Any) -> str:
    if isinstance(content, str):
        return content
    if isinstance(content, list):
        parts: list[str] = []
        for block in content:
            if isinstance(block, str):
                parts.append(block)
            elif isinstance(block, dict) and isinstance(block.get("text"), str):
                parts.append(block["text"])
        return "".join(parts)
    return ""


def extract_thinking_content(content: Any) -> str:
    if isinstance(content, list):
        parts: list[str] = []
        for block in content:
            if (
                isinstance(block, dict)
                and block.get("type") == "thinking"
                and isinstance(block.get("thinking"), str)
            ):
                parts.append(block["thinking"])
        return "\n".join(parts)
    return ""


def parse_tool_content(content: Any) -> Any:
    if isinstance(content, str):
        try:
            return json.loads(content)
        except json.JSONDecodeError:
            return content
    return content


def _extract_summary_text(config: dict) -> dict:
    summary: dict = {}
    if isinstance(config.get("content"), dict):
        content = config["content"]
        if isinstance(content.get("body"), str):
            summary["body"] = content["body"]
        if isinstance(content.get("header"), dict):
            header = content["header"]
            if isinstance(header.get("title"), dict) and header["title"].get("value"):
                summary["title"] = header["title"]["value"]
            if isinstance(header.get("subtitle"), dict) and header["subtitle"].get(
                "value"
            ):
                summary["subtitle"] = header["subtitle"]["value"]
    for key in ("eyebrow", "title", "subtitle"):
        val = config.get(key)
        if isinstance(val, dict) and val.get("value"):
            summary[key] = val["value"]
    for key in (
        "label",
        "url",
        "layout",
        "cols",
        "rows",
        "dataSource",
        "altText",
        "mediaType",
        "desktopMediaUrl",
        "mobileMediaUrl",
        "posterMediaUrl",
    ):
        if key in config and config[key] is not None:
            summary[key] = config[key]
    if isinstance(config.get("thumbnail"), dict) and isinstance(
        config["thumbnail"].get("url"), str
    ):
        summary["thumbnailUrl"] = config["thumbnail"]["url"]
    for cta_key in ("primaryCta", "secondaryCta"):
        cta = config.get(cta_key)
        if isinstance(cta, dict) and cta.get("label"):
            summary[cta_key] = {"label": cta["label"], "url": cta.get("url")}
    return summary


def _build_grid_map(
    comp: dict[str, Any],
    raw_components: dict[str, Any],
    bp: str,
) -> dict[str, Any] | None:
    if comp.get("componentType") != "GRID":
        return None
    cfg = comp.get("config") or {}
    cols = _get_bp_int(cfg, "cols", bp) or 1
    rows = _get_bp_int(cfg, "rows", bp) or 1
    bp_slots = (comp.get("slots") or {}).get(bp) or {}
    if cols < 1 or rows < 1:
        return None

    grid: dict[int, str] = {}
    for slot_key, cid in bp_slots.items():
        try:
            start = int(slot_key)
        except (TypeError, ValueError):
            continue
        if start < 1:
            continue
        child = raw_components.get(cid)
        child_cfg = child.get("config") if isinstance(child, dict) else None
        cs = min(_get_span(child_cfg, "colSpan", bp), cols)
        rs = _get_span(child_cfg, "rowSpan", bp)
        child_name = (child.get("name") if isinstance(child, dict) else None) or cid
        for cell in _get_cells_for_item(start, cs, rs, cols):
            grid[cell] = child_name

    visual_rows = max(rows, max(((c - 1) // cols + 1 for c in grid), default=1))
    row_lines: list[str] = []
    empty_slots: list[int] = []
    for r in range(visual_rows):
        cells_str: list[str] = []
        for c in range(cols):
            slot_num = r * cols + c + 1
            occupant = grid.get(slot_num)
            if occupant:
                cells_str.append(f"{slot_num}:{occupant}")
            else:
                cells_str.append(f"{slot_num}:[EMPTY]")
                empty_slots.append(slot_num)
        row_lines.append(" | ".join(cells_str))

    return {
        "bp": bp,
        "cols": cols,
        "rows": rows,
        "rowsView": row_lines,
        "emptySlots": empty_slots,
    }


def compact_context(context: dict) -> dict:
    selected_id = context.get("selectedComponentId")
    active_bp = context.get("breakpoint") or "desktop"
    if active_bp == "fluid":
        active_bp = "desktop"
    raw_components = context.get("components")
    components: list[dict] = []

    if isinstance(raw_components, dict):
        for cid, comp in raw_components.items():
            if not isinstance(comp, dict):
                continue
            grid_map = _build_grid_map(comp, raw_components, active_bp)
            if cid == selected_id:
                selected_entry: dict = {
                    "id": cid,
                    "selected": True,
                    "name": comp.get("name"),
                    "category": comp.get("componentCategory"),
                    "type": comp.get("componentType"),
                    "slots": comp.get("slots"),
                    "config": comp.get("config"),
                }
                if grid_map is not None:
                    selected_entry["gridMap"] = grid_map
                components.append(selected_entry)
                continue
            entry: dict = {
                "id": cid,
                "name": comp.get("name"),
                "category": comp.get("componentCategory"),
                "type": comp.get("componentType"),
            }
            if isinstance(comp.get("slots"), dict):
                entry["slots"] = comp["slots"]
            if grid_map is not None:
                entry["gridMap"] = grid_map
            if isinstance(comp.get("config"), dict):
                entry.update(_extract_summary_text(comp["config"]))
            components.append(entry)

    result: dict = {
        k: context[k]
        for k in ("pageId", "pageType", "breakpoint", "selectedComponentId", "rootId")
        if k in context and context[k] is not None
    }
    if isinstance(context.get("brand"), dict):
        result["brand"] = {
            k: context["brand"].get(k)
            for k in ("name", "domain", "logoUrl")
            if context["brand"].get(k) is not None
        }
    theme_settings = context.get("themeSettings")
    if isinstance(theme_settings, dict):
        if isinstance(theme_settings.get("colorPalette"), dict):
            result["colorPalette"] = theme_settings["colorPalette"]
        if isinstance(theme_settings.get("typography"), dict):
            result["typography"] = {
                k: v
                for k, v in theme_settings["typography"].items()
                if k in VALID_TYPOGRAPHY_KEYS
            }
    raw_pages = context.get("pages")
    if isinstance(raw_pages, list):
        result["pages"] = [
            {
                k: p.get(k)
                for k in ("id", "name", "slug", "type")
                if k in p and p.get(k) is not None
            }
            for p in raw_pages
            if isinstance(p, dict)
        ]
    if components:
        result["components"] = components

    return result


@lru_cache(maxsize=32)
def build_graph(api_key: str | None = None, vendor_id: str | None = None):
    llm = build_llm(api_key)
    planner_llm = build_planner_llm(api_key)
    embeddings = build_embeddings()
    tools = create_tools(embeddings, vendor_id=vendor_id, api_key=api_key)

    planner_middleware: list[Any] = [
        TodoListMiddleware(
            system_prompt=(
                "Use the `write_todos` tool to create a structured task list "
                "ONLY when the user requests changes to the storefront."
            ),
            tool_description=(
                "Create the ordered list of atomic storefront editing steps."
            ),
        ),
        ModelCallRetryMiddleware(label="builder planner"),
    ]
    planner_agent = create_agent(
        model=planner_llm,
        tools=[],
        middleware=planner_middleware,
    )

    step_agent = create_configured_agent(
        llm, tools, SYSTEM_PROMPT, with_summarization=False
    )

    async def plan_node(state: AgentGraphState) -> dict[str, Any]:
        ctx_json = json.dumps(
            compact_context(state["working_layout"]),
            ensure_ascii=False,
            separators=(",", ":"),
        )
        prompt = [
            SystemMessage(
                content=PLANNER_PROMPT.format(
                    max_steps=MAX_PLAN_STEPS,
                    ctx_json=ctx_json,
                )
            ),
            *state["history"],
        ]
        plan_result = await planner_agent.ainvoke({"messages": prompt})
        raw_todos = plan_result.get("todos") or []
        todos: list[TodoItem] = []
        for idx, item in enumerate(raw_todos[:MAX_PLAN_STEPS]):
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

        logger.info("[Planner] needs_changes=%s | todos=%s", bool(todos), todos)
        reasoning_trace: list[dict[str, Any]] = []
        if todos:
            reasoning_trace.append(
                {
                    "sender": "ASSISTANT",
                    "content": f"[Plan]\n{json.dumps(todos, ensure_ascii=False)}",
                    "is_internal": True,
                    "tool_calls": None,
                }
            )
        return {
            "todos": todos,
            "step_index": 0,
            "errors": [],
            "retries": 0,
            "generated_messages": [
                *state["generated_messages"],
                *reasoning_trace,
            ],
        }

    async def execute_node(state: AgentGraphState) -> dict[str, Any]:
        todos = state.get("todos", [])
        current_step = todos[state["step_index"]]["content"]
        plan_texts = [t["content"] for t in todos]
        ctx_json = json.dumps(
            compact_context(state["working_layout"]),
            ensure_ascii=False,
            separators=(",", ":"),
        )

        done_block = ""
        if state["verified_patches"]:
            done_lines = "\n".join(
                f"- `{p.get('op')}`: {p.get('summary')}"
                for p in state["verified_patches"]
            )
            done_block = f"\n## Completed Patches (Do Not Repeat)\n{done_lines}\n"

        error_block = ""
        if state["errors"]:
            err_lines = "\n".join(f"- {err}" for err in state["errors"])
            error_block = (
                "\n## Verification Errors From Previous Attempt (Fix All)\n"
                f"{err_lines}\n"
            )

        step_prompt = [
            SystemMessage(
                content=EXECUTOR_PROMPT.format(
                    step_num=state["step_index"] + 1,
                    total_steps=len(todos),
                    current_step=current_step,
                    plan_json=json.dumps(plan_texts, ensure_ascii=False),
                    done_block=done_block,
                    error_block=error_block,
                    ctx_json=ctx_json,
                )
            ),
            *state["history"],
        ]

        result = await step_agent.ainvoke({"messages": step_prompt})
        new_msgs = result["messages"][len(step_prompt) :]

        step_patches: list[dict[str, Any]] = []
        raw_trace: list[dict[str, Any]] = []

        for msg in new_msgs:
            if msg.type == "ai":
                has_tool_calls = bool(getattr(msg, "tool_calls", None))
                thinking = extract_thinking_content(msg.content).strip()
                text = extract_text_content(msg.content).strip()
                if has_tool_calls:
                    content_parts = [p for p in (thinking, text) if p]
                    raw_trace.append(
                        {
                            "sender": "ASSISTANT",
                            "content": "\n\n".join(content_parts),
                            "is_internal": True,
                            "tool_calls": msg.tool_calls,
                        }
                    )
                elif thinking or text:
                    content_parts = [
                        f"[Thinking]\n{thinking}" if thinking else "",
                        text,
                    ]
                    raw_trace.append(
                        {
                            "sender": "ASSISTANT",
                            "content": "\n\n".join(p for p in content_parts if p),
                            "is_internal": True,
                            "tool_calls": None,
                        }
                    )
            elif msg.type == "tool":
                parsed = parse_tool_content(msg.content)
                patch = (
                    parsed
                    if msg.name in PATCH_TOOL_NAMES and isinstance(parsed, dict)
                    else None
                )
                if patch is not None:
                    if patch.get("op") == "_compact_grid":
                        sim_layout = copy.deepcopy(state["working_layout"])
                        for prev_patch in step_patches:
                            validate_and_apply_patch(sim_layout, prev_patch)
                        step_patches.extend(
                            _expand_compact_grid_patches(sim_layout, patch)
                        )
                    else:
                        step_patches.append(patch)
                else:
                    # Only log non-patch tool calls here; verified patches are
                    # appended in verify_node so failed retries never reach FE.
                    raw_trace.append(
                        {
                            "sender": "TOOL",
                            "content": (
                                msg.content if isinstance(msg.content, str) else ""
                            ),
                            "is_internal": True,
                            "tool_calls": None,
                            "tool_call_id": msg.tool_call_id,
                            "tool_name": msg.name,
                            "tool_result": parsed,
                            "proposed_patch": None,
                        }
                    )

        logger.info(
            "[Execute] step=%d/%d | proposed=%d",
            state["step_index"] + 1,
            len(todos),
            len(step_patches),
        )
        return {
            "step_patches": step_patches,
            "generated_messages": [*state["generated_messages"], *raw_trace],
        }

    async def verify_node(state: AgentGraphState) -> dict[str, Any]:
        candidate = copy.deepcopy(state["working_layout"])
        all_errors: list[str] = []

        for patch in state["step_patches"]:
            ok, errs = validate_and_apply_patch(candidate, patch)
            if not ok:
                all_errors.extend(errs)
                continue
            zod_errs = await validate_patch_with_backend(patch, api_key=api_key)
            if zod_errs:
                all_errors.extend(zod_errs)

        if all_errors and state["retries"] < MAX_STEP_RETRIES:
            logger.warning(
                "[Verify] step=%d failed (retry %d/%d): %s",
                state["step_index"] + 1,
                state["retries"] + 1,
                MAX_STEP_RETRIES,
                all_errors,
            )
            return {
                "errors": all_errors,
                "retries": state["retries"] + 1,
                "step_patches": [],
            }

        next_index = state["step_index"] + 1
        updated_todos = copy.deepcopy(state.get("todos", []))

        if all_errors:
            logger.error(
                "[Verify] step=%d skipped after %d retries: %s",
                state["step_index"] + 1,
                MAX_STEP_RETRIES,
                all_errors,
            )
            if next_index < len(updated_todos):
                updated_todos[next_index]["status"] = "in_progress"
            return {
                "todos": updated_todos,
                "step_index": next_index,
                "errors": [],
                "retries": 0,
                "step_patches": [],
            }

        logger.info(
            "[Verify] step=%d passed (%d patches committed)",
            state["step_index"] + 1,
            len(state["step_patches"]),
        )
        if state["step_index"] < len(updated_todos):
            updated_todos[state["step_index"]]["status"] = "completed"

        inserted_collection_grid = any(
            p.get("op") == "insert_component"
            and (
                (p.get("component") or {}).get("component_type")
                or (p.get("component") or {}).get("componentType")
            )
            == "COLLECTION_GRID"
            for p in state["step_patches"]
        )
        if inserted_collection_grid:
            next_content = (
                updated_todos[next_index]["content"].lower()
                if next_index < len(updated_todos)
                else ""
            )
            if not any(
                kw in next_content
                for kw in ("product_card", "thẻ sản phẩm", "itemtemplate")
            ):
                updated_todos.insert(
                    next_index,
                    {
                        "content": "Insert a PRODUCT_CARD (COMMERCE) itemTemplate into the new COLLECTION_GRID",
                        "status": "pending",
                    },
                )

        if next_index < len(updated_todos):
            updated_todos[next_index]["status"] = "in_progress"

        verified_trace = [
            {
                "sender": "TOOL",
                "content": "",
                "is_internal": True,
                "tool_calls": None,
                "tool_call_id": str(uuid.uuid4()),
                "tool_name": f"verified_{p.get('op', 'patch')}",
                "tool_result": p,
                "proposed_patch": p,
            }
            for p in state["step_patches"]
        ]
        return {
            "working_layout": candidate,
            "todos": updated_todos,
            "verified_patches": [*state["verified_patches"], *state["step_patches"]],
            "generated_messages": [*state["generated_messages"], *verified_trace],
            "step_index": next_index,
            "errors": [],
            "retries": 0,
            "step_patches": [],
        }

    async def respond_node(state: AgentGraphState) -> dict[str, Any]:
        if state["verified_patches"]:
            patch_summaries = "\n".join(
                f"- {p.get('summary')}" for p in state["verified_patches"]
            )
            system_text = RESPONDER_APPLIED_PROMPT.format(
                patch_summaries=patch_summaries
            )
        else:
            ctx_json = json.dumps(
                compact_context(state["working_layout"]),
                ensure_ascii=False,
                separators=(",", ":"),
            )
            system_text = RESPONDER_QA_PROMPT.format(ctx_json=ctx_json)

        messages = [SystemMessage(content=system_text), *state["history"]]
        reply = await call_with_retry(
            lambda: llm.ainvoke(messages),
            label="builder reply",
            is_empty=lambda r: not extract_text_content(r.content).strip(),
        )
        text = _strip_leaked_plan(extract_text_content(reply.content).strip())
        if "propose_" in text or not text:
            text = (
                " ".join(
                    str(p.get("summary", "")).strip()
                    for p in state["verified_patches"]
                    if p.get("summary")
                )
                or "Done."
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
        folded_messages = _fold_virtual_pages(
            state["generated_messages"], state["working_layout"]
        )
        return {
            "final_reply": text,
            "generated_messages": [
                *folded_messages,
                *reasoning_trace,
                {
                    "sender": "ASSISTANT",
                    "content": text,
                    "is_internal": False,
                    "tool_calls": None,
                },
            ],
        }

    def route_after_plan(state: AgentGraphState) -> str:
        return "execute" if state.get("todos") else "respond"

    def route_after_verify(state: AgentGraphState) -> str:
        if state["errors"]:
            return "execute"
        if state["step_index"] < len(state.get("todos", [])):
            return "execute"
        return "respond"

    workflow = StateGraph(AgentGraphState)
    workflow.add_node("plan", plan_node)
    workflow.add_node("execute", execute_node)
    workflow.add_node("verify", verify_node)
    workflow.add_node("respond", respond_node)

    workflow.set_entry_point("plan")
    workflow.add_conditional_edges("plan", route_after_plan)
    workflow.add_edge("execute", "verify")
    workflow.add_conditional_edges("verify", route_after_verify)
    workflow.add_edge("respond", END)

    return workflow.compile()
