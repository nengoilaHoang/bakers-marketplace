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
from .agent import (
    SYSTEM_PROMPT,
)
from .tools import PATCH_TOOL_NAMES, create_tools
from ...retry import ModelCallRetryMiddleware, call_with_retry
from ...schemas import MoveComponentPatch, UpdateComponentPatch

logger = logging.getLogger(__name__)

MAX_PLAN_STEPS = 10
MAX_STEP_RETRIES = 2

NON_RESPONSIVE_PATHS = {
    "config.content.body",
    "config.eyebrow.value",
    "config.title.value",
    "config.subtitle.value",
    "config.label",
    "config.url",
    "config.altText",
    "config.desktopMediaUrl",
    "config.mobileMediaUrl",
    "config.posterMediaUrl",
}

# update_component paths start at the component: its settings live under `config`
UPDATABLE_ROOTS = {"config", "name"}
FIXED_COMPONENT_FIELDS = {
    "id",
    "componentType",
    "componentCategory",
    "component_type",
    "component_category",
    "slots",
    "children",
    "itemTemplate",
}

HEX_COLOR_RE = re.compile(r"^#([0-9a-fA-F]{3}|[0-9a-fA-F]{6}|[0-9a-fA-F]{8})$")
PAGE_SLUG_RE = re.compile(r"^[a-z0-9]+(-[a-z0-9]+)*$")
VALID_PAGE_TYPES = {
    "HOME",
    "ABOUT_US",
    "SEARCH",
    "COLLECTION",
    "COLLECTION_LIST",
    "PRODUCT",
    "CUSTOM",
}
COMPONENT_CATEGORY_MAP = {
    "GRID": "COMPOSITE",
    "RICH_TEXT": "LEAF",
    "BUTTON": "LEAF",
    "COLLECTION_GRID": "REPEATER",
    "HERO_BANNER": "COMMERCE",
    "PRODUCT_CARD": "COMMERCE",
    "PRODUCT_DETAILS": "COMMERCE",
}
VALID_COLLECTION_DATA_SOURCE_TYPES = {"route", "preset", "collection", "query"}
VALID_BANNER_POSITIONS = {
    "top-left",
    "top-center",
    "top-right",
    "middle-left",
    "middle-center",
    "middle-right",
    "bottom-left",
    "bottom-center",
    "bottom-right",
}
VALID_COLOR_PALETTE_KEYS = {
    "colorBackground",
    "colorSurface",
    "colorBorder",
    "colorTextPrimary",
    "colorTextSecondary",
    "colorPrimary",
    "colorPrimaryForeground",
    "colorSecondary",
    "colorSecondaryForeground",
    "colorAccent",
    "colorAccentForeground",
}
VALID_TYPOGRAPHY_KEYS = {
    "headingFont",
    "bodyFont",
    "headingWeight",
    "bodyWeight",
    "headingLineHeight",
    "bodyLineHeight",
    "headingLetterSpacing",
    "bodyLetterSpacing",
}
VALID_FONT_FAMILIES = {
    # System fonts
    "Arial", "Helvetica", "Verdana", "Trebuchet MS", "Tahoma", "Segoe UI",
    "Calibri", "Candara", "Corbel", "Lucida Sans", "Lucida Grande", "Gill Sans",
    "Futura", "Century Gothic", "Optima", "Geneva", "Franklin Gothic Medium",
    "Impact", "Arial Black", "Times New Roman", "Times", "Georgia", "Garamond",
    "Cambria", "Baskerville", "Palatino", "Palatino Linotype", "Book Antiqua",
    "Didot", "Bodoni MT", "Constantia", "Big Caslon", "Courier New", "Courier",
    "Lucida Console", "Monaco", "Consolas", "Menlo", "Andale Mono",
    "Comic Sans MS", "Brush Script MT", "Copperplate", "Papyrus",
    # Google fonts
    "Inter", "Geist", "Plus Jakarta Sans", "Manrope", "Figtree", "DM Sans",
    "Roboto", "Open Sans", "Outfit", "Lexend", "Montserrat", "Poppins",
    "Space Grotesk", "Bricolage Grotesque", "Syne", "Epilogue", "Cabinet Grotesk",
    "Albert Sans", "Instrument Serif", "Playfair Display", "DM Serif Display",
    "Fraunces", "Merriweather", "Newsreader", "Bodoni Moda", "Lora",
    "JetBrains Mono", "Fira Code", "Geist Mono", "Space Mono", "IBM Plex Mono",
    "Source Code Pro",
}
VALID_BG_COLORS = {
    "transparent",
    "colorBackground",
    "colorSurface",
    "colorPrimary",
    "colorSecondary",
    "colorAccent",
}
VALID_FG_COLORS = {
    "colorTextPrimary",
    "colorTextSecondary",
    "colorPrimary",
    "colorSecondary",
    "colorAccent",
    "colorPrimaryForeground",
    "colorSecondaryForeground",
    "colorAccentForeground",
}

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
8. **No empty containers or templates:** Never leave a newly inserted `GRID` empty—either use a `RICH_TEXT` block directly for text/feature sections, or include a follow-up step to insert child components into the new `GRID`. Whenever you insert a `COLLECTION_GRID`, ALWAYS include a **separate** follow-up step immediately after it to insert a `PRODUCT_CARD` (`itemTemplate`) inside that `COLLECTION_GRID` (never combine `COLLECTION_GRID` and `PRODUCT_CARD` into the same step, because the `COLLECTION_GRID` ID is only created after its step commits).
9. **Scope & ID Security:** If the user explicitly provides any raw IDs (UUIDs) or asks to view/modify another store, do NOT call `write_todos` so the request is ignored/refused.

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
   - `RICH_TEXT`: `config.content` must be `{{"body": "...", "format": "html"}}`.
   - `HERO_BANNER`: `config.mediaType` must be `"image"` or `"video"`, `config.title` and `config.subtitle` are **required** and must use `{{"value": "..."}}` (use `{{"value": ""}}` if no subtitle is needed; NEVER `{{"text": "..."}}`), `config.altText` is **required** (string), and `config.overlay` (if set) must include `"type"` (`"none"`, `"solid"`, or `"gradient"`) plus `"color"` (token or hex, e.g. `{{"type": "solid", "color": "#000000", "opacity": 40}}`) when `"solid"` or `"gradient"`.
   - `COLLECTION_GRID`: `config.layout` must be `"infinite_scroll"` or `"pagination"` (with integer `pageSize`), and `config.dataSource.type` must be `"route"` (with `mode: "route_query" | "related_products"`), `"preset"` (with `preset: "best_sellers" | "new_arrivals"`), `"collection"` (with `collectionSlug`), or `"query"`. After inserting a `COLLECTION_GRID`, insert a `PRODUCT_CARD` (`component_category="COMMERCE"`) into it (`target_parent_id` = the new `COLLECTION_GRID` ID from context, `slot=1`) if this step asks to populate it.
   - `PRODUCT_CARD`: ALWAYS call `search_component_schemas("PRODUCT_CARD")` if unsure; `config.thumbnail` must include non-empty `url` (`"{{item.thumbnailUrl}}"`), `ratio` (`"1:1"`, `"4:3"`, `"16:9"`, `"4:5"`, `"3:2"`, `"auto"`, etc.), and `fit` (`"cover"`). `config.content.header.title` must be `{{"value": "{{item.title}}"}}`, and `config.content.body` MUST be an **array** where each item is complete (e.g. `[{{"type": "priceTag", "value": "{{item.unitPrice}}", "currency": "{{item.currency}}", "unit": "{{item.unit}}", "format": {{"showUnit": true, "showCurrency": true, "unitSeparator": "/"}}}}]`).
   - `surfaceTheme`: use valid theme tokens or `#RGB`/`#RRGGBB`/`#RRGGBBAA` hex colors.
7. **Component color vs. global theme:** For a single component/cell color change, NEVER call `propose_theme_patch`. Call `propose_update_component_patch` on `config.surfaceTheme.backgroundColor` (reuse an existing `colorPalette` token if it matches the requested color, otherwise pass a direct hex like `#f97316` and update `config.surfaceTheme.foregroundColor` if needed for contrast).
8. **Intentional positioning & alignment (do NOT rely on defaults):** Always choose explicit positioning properties when inserting or updating components instead of omitting them:
   - **Placement in parent:** Set `config.alignSelfX` (`"left"`, `"center"`, `"right"`, `"stretch"`) and `config.alignSelfY` (`"top"`, `"center"`, `"bottom"`, `"stretch"`) intentionally (e.g. `"stretch"` for full-width banners/grids/sections, `"center"` for standalone centered CTAs/callouts).
   - **`HERO_BANNER` layout:** Explicitly set responsive `config.contentPosition` and `config.ctaPosition` (`{{"desktop": "...", "tablet": "...", "mobile": "..."}}` using `"top-left" | "top-center" | "top-right" | "middle-left" | "middle-center" | "middle-right" | "bottom-left" | "bottom-center" | "bottom-right"`). When both text and CTA exist, **never** put `contentPosition` and `ctaPosition` in the same slot (e.g. both `"middle-center"` causes the CTA button to overlap the title)—use complementary non-overlapping positions such as `contentPosition="middle-center"` + `ctaPosition="bottom-center"` (or `contentPosition="middle-left"` + `ctaPosition="bottom-left"`), and align `title.textAlign` / `subtitle.textAlign` accordingly (`"center"` or `"left"`).
   - **Text alignment:** Explicitly set `textAlign` (`"left"`, `"center"`, `"right"`) on text/heading/button blocks to match the visual hierarchy of each section.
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


def _is_valid_bg_color(val: Any) -> bool:
    return isinstance(val, str) and (
        val in VALID_BG_COLORS or bool(HEX_COLOR_RE.match(val))
    )


def _is_valid_fg_color(val: Any) -> bool:
    return isinstance(val, str) and (
        val in VALID_FG_COLORS or bool(HEX_COLOR_RE.match(val))
    )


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
        child_name = (
            (child.get("name") if isinstance(child, dict) else None) or cid
        )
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


def _get_span(cfg: Any, key: str, bp: str) -> int:
    if not isinstance(cfg, dict):
        return 1
    raw = cfg.get(key)
    if isinstance(raw, int) and raw > 0:
        return raw
    if isinstance(raw, dict):
        val = raw.get(bp)
        if isinstance(val, int) and val > 0:
            return val
    return 1


def _collect_defined_media_urls(layout: dict[str, Any]) -> set[str]:
    urls: set[str] = set()
    components = layout.get("components")
    if not isinstance(components, dict):
        return urls
    for comp in components.values():
        if not isinstance(comp, dict):
            continue
        cfg = comp.get("config")
        if not isinstance(cfg, dict):
            continue
        for key in ("desktopMediaUrl", "mobileMediaUrl", "posterMediaUrl"):
            val = cfg.get(key)
            if isinstance(val, str) and val.strip():
                urls.add(val.strip())
        thumb = cfg.get("thumbnail")
        if isinstance(thumb, dict):
            turl = thumb.get("url")
            if isinstance(turl, str) and turl.strip():
                urls.add(turl.strip())
    return urls


def _collect_subtree_ids(
    root_id: str, components: dict[str, Any]
) -> set[str]:
    visited: set[str] = set()
    stack = [root_id]
    while stack:
        cid = stack.pop()
        if cid in visited:
            continue
        visited.add(cid)
        comp = components.get(cid)
        if isinstance(comp, dict):
            for child_id in comp.get("childrenIds") or []:
                if isinstance(child_id, str):
                    stack.append(child_id)
    return visited


def _build_create_tree(
    comp_id: str, components: dict[str, Any]
) -> dict[str, Any]:
    comp = components[comp_id]
    node: dict[str, Any] = {
        "name": comp.get("name") or "Component",
        "description": comp.get("description"),
        "componentCategory": comp.get("componentCategory"),
        "componentType": comp.get("componentType"),
        "config": copy.deepcopy(comp.get("config") or {}),
    }
    if comp.get("componentCategory") == "COMPOSITE":
        children_ids = [
            cid
            for cid in (comp.get("childrenIds") or [])
            if isinstance(cid, str) and cid in components
        ]
        index_by_id = {cid: idx for idx, cid in enumerate(children_ids)}
        node["children"] = [
            _build_create_tree(cid, components) for cid in children_ids
        ]
        raw_slots = comp.get("slots") or {}
        slots: dict[str, dict[str, int]] = {}
        for bp in ("desktop", "tablet", "mobile"):
            bp_map = raw_slots.get(bp) or {}
            if isinstance(bp_map, dict):
                slots[bp] = {
                    str(order): index_by_id[cid]
                    for order, cid in bp_map.items()
                    if cid in index_by_id
                }
        node["slots"] = slots
    return node


def _patch_targets_subtree(patch: dict[str, Any], subtree_ids: set[str]) -> bool:
    op = patch.get("op")
    if op == "insert_component":
        return patch.get("targetParentId") in subtree_ids
    if op == "update_component":
        return patch.get("componentId") in subtree_ids
    if op == "move_component":
        return (
            patch.get("componentId") in subtree_ids
            or patch.get("sourceParentId") in subtree_ids
            or patch.get("targetParentId") in subtree_ids
        )
    if op == "delete_components":
        return any(cid in subtree_ids for cid in (patch.get("componentIds") or []))
    return False


def _fold_virtual_pages(
    generated_messages: list[dict[str, Any]],
    working_layout: dict[str, Any],
) -> list[dict[str, Any]]:
    virtual_pages = working_layout.get("_virtual_pages") or {}
    if not isinstance(virtual_pages, dict) or not virtual_pages:
        return generated_messages

    components = working_layout.get("components") or {}
    all_virtual_ids: set[str] = set()
    root_trees_by_slug: dict[str, dict[str, Any]] = {}

    for slug, v_root_id in virtual_pages.items():
        if not isinstance(v_root_id, str) or v_root_id not in components:
            continue
        all_virtual_ids |= _collect_subtree_ids(v_root_id, components)
        if components[v_root_id].get("childrenIds"):
            root_trees_by_slug[slug] = _build_create_tree(v_root_id, components)

    folded: list[dict[str, Any]] = []
    for raw in generated_messages:
        patch = raw.get("proposed_patch")
        if isinstance(patch, dict):
            if patch.get("op") == "create_page":
                slug = (patch.get("payload") or {}).get("slug")
                if isinstance(slug, str) and slug in root_trees_by_slug:
                    raw = copy.deepcopy(raw)
                    raw["proposed_patch"]["payload"]["root"] = root_trees_by_slug[
                        slug
                    ]
                    if isinstance(raw.get("tool_result"), dict):
                        raw["tool_result"].setdefault("payload", {})[
                            "root"
                        ] = root_trees_by_slug[slug]
            elif _patch_targets_subtree(patch, all_virtual_ids):
                continue
        folded.append(raw)
    return folded


def _get_bp_int(cfg: Any, key: str, bp: str) -> int | None:
    if not isinstance(cfg, dict):
        return None
    raw = cfg.get(key)
    if isinstance(raw, int):
        return raw
    if isinstance(raw, dict):
        val = raw.get(bp)
        if isinstance(val, int):
            return val
    return None


def _get_cells_for_item(
    start_slot: int,
    col_span: int,
    row_span: int,
    cols: int,
) -> list[int]:
    if start_slot < 1 or cols < 1:
        return []
    start_idx = start_slot - 1
    start_row = start_idx // cols
    start_col = start_idx % cols
    clamped_cs = min(col_span, cols)
    return [
        r * cols + c + 1
        for r in range(start_row, start_row + row_span)
        for c in range(start_col, start_col + clamped_cs)
    ]


def _clamp_slot_to_cols(target_slot: int, col_span: int, cols: int) -> int:
    safe_slot = max(1, target_slot)
    start_idx = safe_slot - 1
    row = start_idx // cols
    col = start_idx % cols
    max_col = max(0, cols - min(col_span, cols))
    return row * cols + min(col, max_col) + 1


def _can_place_at(
    start_slot: int,
    col_span: int,
    row_span: int,
    cols: int,
    occupied: set[int],
    is_grid: bool,
) -> bool:
    if start_slot < 1:
        return False
    if not is_grid:
        return start_slot not in occupied
    clamped_cs = min(col_span, cols)
    if ((start_slot - 1) % cols) + clamped_cs > cols:
        return False
    return all(
        cell not in occupied
        for cell in _get_cells_for_item(start_slot, clamped_cs, row_span, cols)
    )


def _find_free_slot(
    occupied: set[int],
    col_span: int,
    row_span: int,
    cols: int,
    is_grid: bool,
    preferred_slot: int | None = None,
) -> int:
    if preferred_slot is not None and _can_place_at(
        preferred_slot, col_span, row_span, cols, occupied, is_grid
    ):
        return preferred_slot
    candidate = 1
    while not _can_place_at(candidate, col_span, row_span, cols, occupied, is_grid):
        candidate += 1
    return candidate


def _is_self_or_descendant(
    root_id: str,
    candidate_id: str,
    components: dict[str, Any],
    bp: str,
) -> bool:
    stack = [root_id]
    seen: set[str] = set()
    while stack:
        current_id = stack.pop()
        if current_id == candidate_id:
            return True
        if current_id in seen:
            continue
        seen.add(current_id)
        node = components.get(current_id)
        if not isinstance(node, dict):
            continue
        if node.get("componentCategory") == "COMPOSITE":
            bp_slots = (node.get("slots") or {}).get(bp) or {}
            stack.extend(bp_slots.values())
        elif node.get("componentCategory") == "REPEATER" and node.get("itemTemplate"):
            stack.append(node["itemTemplate"])
    return False


def _ensure_grid_rows(
    parent: dict[str, Any],
    bp_slots: dict[str, str],
    components: dict[str, Any],
    bp: str,
) -> None:
    if parent.get("componentType") != "GRID":
        return
    cfg = parent.get("config")
    if not isinstance(cfg, dict) or not isinstance(cfg.get("rows"), dict):
        return
    current_rows = cfg["rows"].get(bp)
    cols = _get_bp_int(cfg, "cols", bp) or 1
    if not isinstance(current_rows, int) or cols < 1:
        return
    max_needed = current_rows
    for slot_key, cid in bp_slots.items():
        try:
            start = int(slot_key)
        except (TypeError, ValueError):
            continue
        if start < 1:
            continue
        child = components.get(cid)
        rs = _get_span(
            child.get("config") if isinstance(child, dict) else None, "rowSpan", bp
        )
        end_row = ((start - 1) // cols) + rs
        if end_row > max_needed:
            max_needed = end_row
    if max_needed > current_rows:
        cfg["rows"][bp] = max_needed


def _compute_occupied_cells(
    bp_slots: dict[str, str],
    components: dict[str, Any],
    cols: int,
    bp: str,
) -> set[int]:
    """Return every 1-indexed grid slot visually covered by existing children (accounting for colSpan/rowSpan)."""
    occupied: set[int] = set()
    for slot_key, cid in bp_slots.items():
        try:
            start = int(slot_key)
        except (TypeError, ValueError):
            continue
        if start < 1:
            continue
        child = components.get(cid)
        cs = _get_span(
            child.get("config") if isinstance(child, dict) else None, "colSpan", bp
        )
        rs = _get_span(
            child.get("config") if isinstance(child, dict) else None, "rowSpan", bp
        )
        if cols > 0:
            start_idx = start - 1
            start_row = start_idx // cols
            start_col = start_idx % cols
            for r in range(start_row, start_row + rs):
                for c in range(start_col, min(start_col + cs, cols)):
                    occupied.add(r * cols + c + 1)
        else:
            occupied.add(start)
    return occupied


def _set_nested_path(obj: dict, pathname: str, value: Any, bp: str | None) -> None:
    parts = pathname.split(".")
    cur = obj
    for part in parts[:-1]:
        if not isinstance(cur.get(part), dict):
            cur[part] = {}
        cur = cur[part]
    leaf = parts[-1]
    if bp:
        existing = cur.get(leaf)
        if not isinstance(existing, dict):
            existing = {}
        existing[bp] = value
        cur[leaf] = existing
    else:
        cur[leaf] = value


def validate_and_apply_patch(
    layout: dict[str, Any],
    patch: dict[str, Any],
) -> tuple[bool, list[str]]:
    """Deterministically validate a patch against `layout` and apply it if valid."""
    errors: list[str] = []
    op = patch.get("op")
    components = layout.get("components")
    if not isinstance(components, dict):
        components = {}
        layout["components"] = components

    if op == "insert_component":
        parent_id = patch.get("target_parent_id") or patch.get("targetParentId")
        bp = patch.get("breakpoint") or "desktop"
        slot = patch.get("slot")
        comp = patch.get("component") or {}

        parent = components.get(parent_id)
        if not isinstance(parent, dict):
            return False, [f"Parent component '{parent_id}' does not exist."]

        category = comp.get("component_category") or comp.get("componentCategory")
        comp_type = comp.get("component_type") or comp.get("componentType")
        if category not in {"COMPOSITE", "LEAF", "REPEATER", "COMMERCE"}:
            errors.append(f"Invalid component_category: {category!r}.")
        if not comp_type:
            errors.append("Missing component_type.")
        elif (
            comp_type in COMPONENT_CATEGORY_MAP
            and category != COMPONENT_CATEGORY_MAP[comp_type]
        ):
            errors.append(
                f"Component type '{comp_type}' must have component_category='{COMPONENT_CATEGORY_MAP[comp_type]}', not '{category}'."
            )
        cfg = comp.get("config")
        if not isinstance(cfg, dict):
            errors.append("component.config must be an object.")
        elif comp_type == "RICH_TEXT" and not (
            isinstance(cfg.get("content"), dict) and "body" in cfg["content"]
        ):
            errors.append(
                'RICH_TEXT config.content must be {"body": "...", "format": "html"}.'
            )

        if isinstance(cfg, dict):
            for file_key in ("desktopMedia", "mobileMedia", "poster"):
                if file_key in cfg:
                    errors.append(
                        f"Do not pass file upload field '{file_key}' in component.config."
                    )

            defined_media_urls = _collect_defined_media_urls(layout)
            for media_url_key in (
                "desktopMediaUrl",
                "mobileMediaUrl",
                "posterMediaUrl",
            ):
                media_url = cfg.get(media_url_key)
                if (
                    isinstance(media_url, str)
                    and media_url.strip()
                    and not media_url.strip().startswith("data:image/")
                    and media_url.strip() not in defined_media_urls
                ):
                    if defined_media_urls:
                        errors.append(
                            f"'{media_url_key}' must reuse an existing media URL already defined in the storefront context, or be omitted."
                        )
                    else:
                        errors.append(
                            f"No media URLs exist in the storefront context yet — omit '{media_url_key}' instead of inventing a URL."
                        )

            if comp_type == "GRID":
                rh = cfg.get("rowHeight")
                if isinstance(rh, dict):
                    for rh_bp, rh_val in rh.items():
                        if not isinstance(rh_val, dict) or rh_val.get("mode") not in {
                            "fixed",
                            "auto",
                        }:
                            errors.append(
                                f"GRID config.rowHeight.{rh_bp}.mode must be 'fixed' or 'auto'."
                            )

            if comp_type == "HERO_BANNER":
                if cfg.get("mediaType") not in {"image", "video"}:
                    errors.append(
                        "HERO_BANNER config.mediaType is required and must be 'image' or 'video'."
                    )
                for text_key in ("title", "subtitle"):
                    tv = cfg.get(text_key)
                    if not isinstance(tv, dict) or not isinstance(
                        tv.get("value"), str
                    ):
                        errors.append(
                            f"HERO_BANNER config.{text_key} is required and must be {{'value': '...'}} (use {{'value': ''}} if empty)."
                        )
                if not isinstance(cfg.get("altText"), str):
                    errors.append(
                        "HERO_BANNER config.altText is required and must be a string."
                    )
                if "overlay" in cfg and cfg["overlay"] is not None:
                    ov = cfg["overlay"]
                    ov_type = ov.get("type") if isinstance(ov, dict) else None
                    if ov_type not in {"none", "solid", "gradient"}:
                        errors.append(
                            "HERO_BANNER config.overlay.type must be 'none', 'solid', or 'gradient' (e.g. {'type': 'solid', 'color': '#000000', 'opacity': 40})."
                        )
                    elif ov_type in {"solid", "gradient"}:
                        if not _is_valid_bg_color(ov.get("color")):
                            errors.append(
                                f"HERO_BANNER config.overlay.color is required when type='{ov_type}' and must be a valid background color token or hex (e.g. '#000000')."
                            )
                        if "opacity" in ov and ov["opacity"] is not None:
                            op = ov["opacity"]
                            if isinstance(op, bool) or not isinstance(op, int) or not (0 <= op <= 100):
                                errors.append(
                                    "HERO_BANNER config.overlay.opacity must be an integer between 0 and 100."
                                )

            if comp_type == "COLLECTION_GRID":
                ds = cfg.get("dataSource")
                if (
                    not isinstance(ds, dict)
                    or ds.get("type") not in VALID_COLLECTION_DATA_SOURCE_TYPES
                ):
                    errors.append(
                        "COLLECTION_GRID config.dataSource.type must be one of 'route', 'preset' (e.g. {'type': 'preset', 'preset': 'best_sellers'}), 'collection', or 'query'."
                    )
                else:
                    ds_type = ds.get("type")
                    if ds_type == "route" and ds.get("mode") not in {
                        "route_query",
                        "related_products",
                    }:
                        errors.append(
                            "COLLECTION_GRID config.dataSource.mode must be 'route_query' or 'related_products' when type='route'."
                        )
                    elif ds_type == "preset" and ds.get("preset") not in {
                        "best_sellers",
                        "new_arrivals",
                    }:
                        errors.append(
                            "COLLECTION_GRID config.dataSource.preset must be 'best_sellers' or 'new_arrivals' when type='preset'."
                        )
                    elif ds_type == "collection" and (
                        not isinstance(ds.get("collectionSlug"), str)
                        or not ds["collectionSlug"].strip()
                    ):
                        errors.append(
                            "COLLECTION_GRID config.dataSource.collectionSlug must be a non-empty string when type='collection'."
                        )
                if cfg.get("layout") not in {"infinite_scroll", "pagination"}:
                    errors.append(
                        "COLLECTION_GRID config.layout must be 'infinite_scroll' or 'pagination' (with positive integer 'pageSize' when 'pagination')."
                    )
                elif cfg.get("layout") == "pagination" and (
                    not isinstance(cfg.get("pageSize"), int)
                    or cfg["pageSize"] < 1
                ):
                    errors.append(
                        "COLLECTION_GRID config.pageSize must be a positive integer when layout='pagination'."
                    )

            if comp_type == "PRODUCT_CARD":
                thumb = cfg.get("thumbnail")
                if (
                    not isinstance(thumb, dict)
                    or not isinstance(thumb.get("url"), str)
                    or not thumb["url"].strip()
                ):
                    errors.append(
                        "PRODUCT_CARD config.thumbnail must be an object with non-empty 'url' (e.g. '{{item.thumbnailUrl}}'), 'ratio' (e.g. '1:1'), and 'fit' ('cover')."
                    )
                else:
                    if thumb.get("ratio") not in {
                        "auto",
                        "1:1",
                        "4:3",
                        "16:9",
                        "21:9",
                        "9:16",
                        "4:5",
                        "3:2",
                    }:
                        errors.append(
                            "PRODUCT_CARD config.thumbnail.ratio is required and must be one of 'auto', '1:1', '4:3', '16:9', '21:9', '9:16', '4:5', '3:2'."
                        )
                    if "fit" in thumb and thumb["fit"] is not None and thumb["fit"] not in {
                        "cover",
                        "contain",
                        "fill",
                        "none",
                        "scale-down",
                    }:
                        errors.append(
                            "PRODUCT_CARD config.thumbnail.fit must be one of 'cover', 'contain', 'fill', 'none', 'scale-down'."
                        )
                body_cfg = cfg.get("content")
                if not isinstance(body_cfg, dict) or body_cfg.get("layout") != "simple":
                    errors.append(
                        "PRODUCT_CARD config.content must be an object with layout='simple', 'header', and 'body' (array)."
                    )
                else:
                    header = body_cfg.get("header")
                    if (
                        not isinstance(header, dict)
                        or not isinstance(header.get("title"), dict)
                        or not isinstance(header["title"].get("value"), str)
                    ):
                        errors.append(
                            "PRODUCT_CARD config.content.header.title must be an object with string 'value' (e.g. {'value': '{{item.title}}'})."
                        )
                    body_list = body_cfg.get("body")
                    if not isinstance(body_list, list):
                        errors.append(
                            "PRODUCT_CARD config.content.body must be an array (e.g. [{'type': 'priceTag', 'value': '{{item.unitPrice}}', 'currency': '{{item.currency}}', 'unit': '{{item.unit}}', 'format': {'showUnit': True, 'showCurrency': True, 'unitSeparator': '/'}}])."
                        )
                    else:
                        for idx, item in enumerate(body_list):
                            if not isinstance(item, dict) or item.get("type") not in {
                                "description",
                                "ratings",
                                "priceTag",
                            }:
                                errors.append(
                                    f"PRODUCT_CARD config.content.body[{idx}].type must be 'description', 'ratings', or 'priceTag'."
                                )
                                continue
                            itype = item["type"]
                            if itype == "priceTag":
                                missing = [
                                    k for k in ("value", "currency", "unit")
                                    if not isinstance(item.get(k), str)
                                ]
                                fmt = item.get("format")
                                if not isinstance(fmt, dict):
                                    missing.append("format")
                                elif (
                                    "unitSeparator" in fmt
                                    and fmt["unitSeparator"] not in {"/", "per", "."}
                                ):
                                    errors.append(
                                        f"PRODUCT_CARD config.content.body[{idx}].format.unitSeparator must be '/', 'per', or '.'."
                                    )
                                if missing:
                                    errors.append(
                                        f"PRODUCT_CARD config.content.body[{idx}] (priceTag) is missing required fields {missing}. Example: {{'type': 'priceTag', 'value': '{{{{item.unitPrice}}}}', 'currency': '{{{{item.currency}}}}', 'unit': '{{{{item.unit}}}}', 'format': {{'showUnit': True, 'showCurrency': True, 'unitSeparator': '/'}}}}."
                                    )
                            elif itype == "description":
                                if not isinstance(item.get("value"), str):
                                    errors.append(
                                        f"PRODUCT_CARD config.content.body[{idx}] (description) requires string 'value'."
                                    )
                            elif itype == "ratings":
                                if not isinstance(item.get("value"), str) or item.get(
                                    "ratingType"
                                ) not in {"numeral", "stars"}:
                                    errors.append(
                                        f"PRODUCT_CARD config.content.body[{idx}] (ratings) requires string 'value' and ratingType ('numeral' or 'stars')."
                                    )

        if isinstance(cfg, dict) and isinstance(cfg.get("surfaceTheme"), dict):
            st = cfg["surfaceTheme"]
            if "backgroundColor" in st and st["backgroundColor"] is not None:
                if not _is_valid_bg_color(st["backgroundColor"]):
                    errors.append(
                        f"Invalid surfaceTheme.backgroundColor: {st['backgroundColor']!r}. "
                        f"Use one of {sorted(VALID_BG_COLORS)} or a hex color (#RGB/#RRGGBB/#RRGGBBAA)."
                    )
            if "foregroundColor" in st and st["foregroundColor"] is not None:
                if not _is_valid_fg_color(st["foregroundColor"]):
                    errors.append(
                        f"Invalid surfaceTheme.foregroundColor: {st['foregroundColor']!r}. "
                        f"Use one of {sorted(VALID_FG_COLORS)} or a hex color (#RGB/#RRGGBB/#RRGGBBAA)."
                    )

        if parent.get("componentCategory") == "COMPOSITE":
            slots = parent.setdefault("slots", {})
            bp_slots = slots.setdefault(bp, {})
            parent_cfg = parent.get("config") or {}
            cols = _get_bp_int(parent_cfg, "cols", bp) or 1
            rows = _get_bp_int(parent_cfg, "rows", bp)

            if parent.get("componentType") == "GRID":
                occupied_cells = _compute_occupied_cells(bp_slots, components, cols, bp)
                new_cs = _get_span(cfg, "colSpan", bp)
                new_rs = _get_span(cfg, "rowSpan", bp)

                try:
                    slot_int = int(slot) if slot is not None else -1
                except (TypeError, ValueError):
                    slot_int = -1
                if slot_int < 1 or slot_int in occupied_cells:
                    free_slot = 1
                    while free_slot in occupied_cells:
                        free_slot += 1
                    errors.append(
                        f"Slot {slot} on breakpoint '{bp}' of '{parent.get('name') or parent_id}' "
                        f"is invalid or already occupied (slots are 1-indexed, starting at 1). "
                        f"Use free slot {free_slot} instead."
                    )
                elif cols > 0:
                    start_row = (slot_int - 1) // cols
                    start_col = (slot_int - 1) % cols
                    if start_col + new_cs > cols:
                        errors.append(
                            f"Component with colSpan={new_cs} at slot {slot_int} overflows "
                            f"'{parent.get('name') or parent_id}' ({cols} columns on '{bp}')."
                        )
                    elif new_cs > 1 or new_rs > 1:
                        needed_cells = {
                            r * cols + c + 1
                            for r in range(start_row, start_row + new_rs)
                            for c in range(start_col, start_col + new_cs)
                        }
                        overlap = sorted(needed_cells & occupied_cells)
                        if overlap:
                            errors.append(
                                f"Component (colSpan={new_cs}, rowSpan={new_rs}) at slot {slot_int} "
                                f"overlaps occupied slot(s) {overlap} on '{bp}'."
                            )

                if rows is not None and cols > 0:
                    max_occupied_row = (
                        max((cell - 1) // cols for cell in occupied_cells) + 1
                        if occupied_cells
                        else 0
                    )
                    target_end_row = (
                        ((slot_int - 1) // cols + new_rs) if slot_int >= 1 else 0
                    )
                    needed = max(max_occupied_row, target_end_row)
                    if needed > rows:
                        errors.append(
                            f"GRID '{parent.get('name') or parent_id}' only has {rows} rows on '{bp}' "
                            f"but needs {needed} rows to place a component at slot {slot}. "
                            f"Increase config.rows for '{bp}' to {needed} first."
                        )
            elif str(slot) in bp_slots:
                errors.append(
                    f"Slot {slot} on breakpoint '{bp}' of '{parent.get('name') or parent_id}' "
                    f"is already occupied. Choose an unoccupied slot index."
                )

        if errors:
            return False, errors

        new_id = str(uuid.uuid4())
        components[new_id] = {
            "id": new_id,
            "name": comp.get("name") or comp_type,
            "componentCategory": category,
            "componentType": comp_type,
            "config": cfg,
        }
        if parent.get("componentCategory") == "COMPOSITE":
            parent.setdefault("slots", {}).setdefault(bp, {})[str(slot)] = new_id
        return True, []

    if op == "update_component":
        target_id = patch.get("target_component_id") or patch.get("targetComponentId")
        pathname = patch.get("pathname") or ""
        value = patch.get("value")
        bp = patch.get("bp")

        target = components.get(target_id)
        if not isinstance(target, dict):
            return False, [f"Target component '{target_id}' does not exist."]
        if not pathname:
            return False, ["update_component.pathname is required."]

        # The editor applies the path to the component itself, so a path without the
        # `config.` prefix (e.g. "subtitle.value") would pass here and change nothing
        # on the page. Fix the prefix, and refuse paths outside the editable fields.
        root = pathname.split(".", 1)[0]
        if root == "props":
            pathname = "config" + pathname[len("props") :]
        elif root not in UPDATABLE_ROOTS:
            if root in FIXED_COMPONENT_FIELDS:
                return False, [
                    f"'{pathname}' cannot be changed with update_component. "
                    "Use a path under 'config.' (e.g. 'config.title.value')."
                ]
            pathname = f"config.{pathname}"
        if pathname == "config" or pathname.endswith("."):
            return False, [
                f"Invalid pathname '{pathname}': point at a field, e.g. 'config.title.value'."
            ]
        if pathname != patch.get("pathname"):
            logger.info(
                "[Verify] pathname '%s' rewritten to '%s'",
                patch.get("pathname"),
                pathname,
            )
            patch["pathname"] = pathname
        if bp and pathname in NON_RESPONSIVE_PATHS:
            return False, [
                f"Do not pass bp='{bp}' for non-responsive field '{pathname}'."
            ]
        if pathname in {"config.rows", "config.cols"}:
            if isinstance(value, str) and value.isdigit():
                value = int(value)
                patch["value"] = value
            if not isinstance(value, int) or value < 1:
                return False, [
                    f"{pathname} must be a positive integer (got {value!r})."
                ]
            if (
                pathname == "config.rows"
                and bp
                and target.get("componentType") == "GRID"
            ):
                bp_slots = (target.get("slots") or {}).get(bp) or {}
                cols = _get_bp_int(target.get("config"), "cols", bp) or 1
                occupied = _compute_occupied_cells(bp_slots, components, cols, bp)
                if occupied and cols > 0:
                    max_occupied_row = max((cell - 1) // cols for cell in occupied) + 1
                    if value < max_occupied_row:
                        return False, [
                            f"Cannot reduce config.rows to {value} on '{bp}': "
                            f"occupied cells reach row {max_occupied_row}. "
                            f"Set config.rows to at least {max_occupied_row}."
                        ]
        if pathname in {"config.contentPosition", "config.ctaPosition"}:
            if not bp:
                return False, [
                    f"'{pathname}' is a responsive 9-point placement prop. "
                    "Pass bp ('desktop', 'tablet', or 'mobile') and a string value "
                    f"from {sorted(VALID_BANNER_POSITIONS)} (e.g. 'middle-right' or 'bottom-right')."
                ]
            if value not in VALID_BANNER_POSITIONS:
                return False, [
                    f"Invalid {pathname} value: {value!r}. "
                    f"Use one of {sorted(VALID_BANNER_POSITIONS)}."
                ]
        if (
            pathname == "config.surfaceTheme.backgroundColor"
            and not _is_valid_bg_color(value)
        ):
            return False, [
                f"Invalid surfaceTheme.backgroundColor: {value!r}. "
                f"Use one of {sorted(VALID_BG_COLORS)} or a hex color (#RGB/#RRGGBB/#RRGGBBAA)."
            ]
        if (
            pathname == "config.surfaceTheme.foregroundColor"
            and not _is_valid_fg_color(value)
        ):
            return False, [
                f"Invalid surfaceTheme.foregroundColor: {value!r}. "
                f"Use one of {sorted(VALID_FG_COLORS)} or a hex color (#RGB/#RRGGBB/#RRGGBBAA)."
            ]

        if (
            pathname == "config.content"
            and isinstance(value, str)
            and (
                target.get("componentType") == "RICH_TEXT"
                or isinstance((target.get("config") or {}).get("content"), dict)
            )
        ):
            return False, [
                "'config.content' is an object; use 'config.content.body' instead when updating text."
            ]

        if (
            pathname in {"config.eyebrow", "config.title", "config.subtitle"}
            and isinstance(value, str)
            and (
                target.get("componentType") == "HERO_BANNER"
                or isinstance(
                    (target.get("config") or {}).get(pathname.split(".")[1]),
                    dict,
                )
            )
        ):
            return False, [
                f"'{pathname}' is an object; use '{pathname}.value' instead when updating text."
            ]

        if (
            pathname
            in {
                "config.desktopMediaUrl",
                "config.mobileMediaUrl",
                "config.posterMediaUrl",
            }
            and isinstance(value, str)
            and value.strip()
            and value.strip() not in _collect_defined_media_urls(layout)
        ):
            return False, [
                f"{pathname} must reuse an existing media URL already defined in the storefront context."
            ]

        _set_nested_path(target, pathname, value, bp)
        return True, []

    if op == "move_component":
        bp = patch.get("breakpoint") or "desktop"
        src_parent_id = patch.get("source_parent_id") or patch.get("sourceParentId")
        src_slot_raw = patch.get("source_slot", patch.get("sourceSlot", ""))
        dst_parent_id = patch.get("target_parent_id") or patch.get("targetParentId")
        dst_slot_raw = patch.get("target_slot", patch.get("targetSlot", ""))

        try:
            src_slot_int = int(src_slot_raw)
            dst_slot_int = int(dst_slot_raw)
        except (TypeError, ValueError):
            return False, ["source_slot and target_slot must be valid integers."]

        src_slot = str(src_slot_int)
        src_parent = components.get(src_parent_id)
        dst_parent = components.get(dst_parent_id)
        if not isinstance(src_parent, dict):
            return False, [f"Source parent '{src_parent_id}' does not exist."]
        if not isinstance(dst_parent, dict):
            return False, [f"Target parent '{dst_parent_id}' does not exist."]

        src_slots = src_parent.setdefault("slots", {}).setdefault(bp, {})
        dst_slots = dst_parent.setdefault("slots", {}).setdefault(bp, {})
        if src_slot not in src_slots:
            return False, [
                f"Source slot {src_slot} on '{src_parent.get('name') or src_parent_id}' ({bp}) is empty."
            ]

        moved_id = src_slots[src_slot]
        if _is_self_or_descendant(moved_id, dst_parent_id, components, bp):
            return False, [
                f"Cannot move '{moved_id}' into itself or one of its own descendants."
            ]

        is_src_grid = src_parent.get("componentType") == "GRID"
        is_bento_src = (
            is_src_grid
            and isinstance(src_parent.get("config"), dict)
            and src_parent["config"].get("layout") == "BENTO"
        )
        is_dst_grid = dst_parent.get("componentType") == "GRID"
        is_bento_dst = (
            is_dst_grid
            and isinstance(dst_parent.get("config"), dict)
            and dst_parent["config"].get("layout") == "BENTO"
        )

        src_cols = (_get_bp_int(src_parent.get("config"), "cols", bp) or 1) if is_src_grid else 1
        dst_cols = (_get_bp_int(dst_parent.get("config"), "cols", bp) or 1) if is_dst_grid else 1

        moved_comp = components.get(moved_id) if isinstance(components.get(moved_id), dict) else {}
        moved_cfg = moved_comp.get("config") if isinstance(moved_comp, dict) else None
        moved_cs = min(_get_span(moved_cfg, "colSpan", bp), dst_cols) if is_bento_dst else 1
        moved_rs = _get_span(moved_cfg, "rowSpan", bp) if is_bento_dst else 1

        effective_dst_slot = (
            _clamp_slot_to_cols(dst_slot_int, moved_cs, dst_cols)
            if is_bento_dst
            else max(1, dst_slot_int)
        )
        if src_parent_id == dst_parent_id and effective_dst_slot == src_slot_int:
            return True, []

        # Collect any existing children in dst_parent covered by moved_id's footprint
        covered: list[tuple[str, str, int, int]] = []
        if is_bento_dst:
            target_cells = set(
                _get_cells_for_item(effective_dst_slot, moved_cs, moved_rs, dst_cols)
            )
            for k, cid in list(dst_slots.items()):
                if cid == moved_id:
                    continue
                try:
                    c_start = int(k)
                except (TypeError, ValueError):
                    continue
                c_comp = components.get(cid)
                c_cfg = c_comp.get("config") if isinstance(c_comp, dict) else None
                c_cs = min(_get_span(c_cfg, "colSpan", bp), dst_cols)
                c_rs = _get_span(c_cfg, "rowSpan", bp)
                if any(
                    cell in target_cells
                    for cell in _get_cells_for_item(c_start, c_cs, c_rs, dst_cols)
                ):
                    covered.append((k, cid, c_cs, c_rs))
            covered.sort(key=lambda entry: int(entry[0]))
        else:
            eff_key = str(effective_dst_slot)
            if eff_key in dst_slots and dst_slots[eff_key] != moved_id:
                covered.append((eff_key, dst_slots[eff_key], 1, 1))

        if src_parent_id != dst_parent_id:
            for _, cid, _, _ in covered:
                if _is_self_or_descendant(cid, src_parent_id, components, bp):
                    return False, [
                        f"Cannot swap displaced component '{cid}' into '{src_parent_id}' (cycle)."
                    ]

        src_slots.pop(src_slot, None)
        for k, _, _, _ in covered:
            dst_slots.pop(k, None)
        dst_slots[str(effective_dst_slot)] = moved_id

        if src_parent_id == dst_parent_id:
            occupied = _compute_occupied_cells(
                dst_slots, components, dst_cols if is_bento_dst else 0, bp
            )
            for _, cid, c_cs, c_rs in covered:
                dest_slot = _find_free_slot(
                    occupied, c_cs, c_rs, dst_cols, is_bento_dst, src_slot_int
                )
                dst_slots[str(dest_slot)] = cid
                if is_bento_dst:
                    occupied.update(_get_cells_for_item(dest_slot, c_cs, c_rs, dst_cols))
                else:
                    occupied.add(dest_slot)
            if is_bento_dst:
                _ensure_grid_rows(dst_parent, dst_slots, components, bp)
        else:
            src_occupied = _compute_occupied_cells(
                src_slots, components, src_cols if is_src_grid else 0, bp
            )
            for _, cid, _, _ in covered:
                c_comp = components.get(cid)
                c_cfg = c_comp.get("config") if isinstance(c_comp, dict) else None
                c_cs = min(_get_span(c_cfg, "colSpan", bp), src_cols) if is_src_grid else 1
                c_rs = _get_span(c_cfg, "rowSpan", bp) if is_src_grid else 1
                dest_slot = _find_free_slot(
                    src_occupied, c_cs, c_rs, src_cols, is_src_grid, src_slot_int
                )
                src_slots[str(dest_slot)] = cid
                if is_src_grid:
                    src_occupied.update(_get_cells_for_item(dest_slot, c_cs, c_rs, src_cols))
                else:
                    src_occupied.add(dest_slot)
            if is_bento_dst:
                _ensure_grid_rows(dst_parent, dst_slots, components, bp)
            if is_bento_src:
                _ensure_grid_rows(src_parent, src_slots, components, bp)

        return True, []

    if op == "delete_components":
        delete_ids = patch.get("delete_ids") or patch.get("deleteIds") or []
        for cid in delete_ids:
            if cid not in components:
                errors.append(f"Component '{cid}' does not exist.")
        if errors:
            return False, errors

        for cid in delete_ids:
            components.pop(cid, None)
            for comp in components.values():
                if isinstance(comp, dict) and isinstance(comp.get("slots"), dict):
                    for bp_slots in comp["slots"].values():
                        if isinstance(bp_slots, dict):
                            for k in [k for k, v in bp_slots.items() if v == cid]:
                                bp_slots.pop(k, None)
        return True, []

    if op == "update_theme_settings":
        payload = patch.get("payload") or {}
        palette = payload.get("color_palette") or payload.get("colorPalette")
        if palette is not None:
            if not isinstance(palette, dict):
                return False, ["update_theme_settings.payload.color_palette must be an object."]
            for key, val in palette.items():
                if key not in VALID_COLOR_PALETTE_KEYS:
                    return False, [
                        f"Unknown colorPalette key {key!r}. Must be one of: {', '.join(sorted(VALID_COLOR_PALETTE_KEYS))}."
                    ]
                if not isinstance(val, str) or not HEX_COLOR_RE.match(val):
                    return False, [
                        f"Theme color '{key}' must be a valid hex color (#RGB, #RRGGBB, or #RRGGBBAA), got {val!r}."
                    ]
            ts = layout.setdefault("themeSettings", {})
            if isinstance(ts, dict):
                cp = ts.setdefault("colorPalette", {})
                if isinstance(cp, dict):
                    cp.update(palette)
        typography = payload.get("typography")
        if typography is not None:
            if not isinstance(typography, dict):
                return False, ["update_theme_settings.payload.typography must be an object."]
            for key in typography:
                if key not in VALID_TYPOGRAPHY_KEYS:
                    return False, [
                        f"Unknown typography key {key!r}. Must be one of: {', '.join(sorted(VALID_TYPOGRAPHY_KEYS))}."
                    ]
            for font_key in ("headingFont", "bodyFont"):
                if font_key in typography and typography[font_key] is not None:
                    fval = typography[font_key]
                    if not isinstance(fval, str) or fval not in VALID_FONT_FAMILIES:
                        return False, [
                            f"Invalid font family {fval!r} for '{font_key}'. Must be one of: {', '.join(sorted(VALID_FONT_FAMILIES))}."
                        ]
            for weight_key in ("headingWeight", "bodyWeight"):
                if weight_key in typography and typography[weight_key] is not None:
                    wval = typography[weight_key]
                    if isinstance(wval, bool) or not isinstance(wval, int) or wval < 100 or wval > 900:
                        return False, [
                            f"'{weight_key}' must be an integer between 100 and 900 (got {wval!r})."
                        ]
            line_height_bounds = {
                "headingLineHeight": (0.8, 2.5),
                "bodyLineHeight": (1.0, 2.5),
            }
            for lh_key, (lh_min, lh_max) in line_height_bounds.items():
                if lh_key in typography and typography[lh_key] is not None:
                    lh_val = typography[lh_key]
                    if isinstance(lh_val, bool) or not isinstance(lh_val, (int, float)) or lh_val < lh_min or lh_val > lh_max:
                        return False, [
                            f"'{lh_key}' must be a unitless number between {lh_min} and {lh_max} (got {lh_val!r})."
                        ]
            for ls_key in ("headingLetterSpacing", "bodyLetterSpacing"):
                if ls_key in typography and typography[ls_key] is not None:
                    ls_val = typography[ls_key]
                    if isinstance(ls_val, bool) or not isinstance(ls_val, (int, float)) or ls_val < -0.1 or ls_val > 0.5:
                        return False, [
                            f"'{ls_key}' must be a numeric value in em between -0.1 and 0.5 (got {ls_val!r})."
                        ]
            ts = layout.setdefault("themeSettings", {})
            if isinstance(ts, dict):
                ty = ts.setdefault("typography", {})
                if isinstance(ty, dict):
                    ty.update(typography)
        return True, []

    if op == "create_page":
        payload = patch.get("payload") or {}
        name = (payload.get("name") or "").strip()
        slug = (payload.get("slug") or "").strip()
        page_type = payload.get("type")
        if not name:
            errors.append("create_page.payload.name is required.")
        if not slug or not PAGE_SLUG_RE.match(slug):
            errors.append(
                f"Invalid page slug {slug!r}. Must match ^[a-z0-9]+(-[a-z0-9]+)*$."
            )
        if page_type not in VALID_PAGE_TYPES:
            errors.append(f"Invalid page type {page_type!r}.")
        pages = layout.setdefault("pages", [])
        if isinstance(pages, list) and any(
            isinstance(p, dict) and p.get("slug") == slug for p in pages
        ):
            errors.append(f"A page with slug {slug!r} already exists.")
        if (
            page_type != "CUSTOM"
            and isinstance(pages, list)
            and any(
                isinstance(p, dict) and p.get("type") == page_type for p in pages
            )
        ):
            errors.append(
                f"A page with type {page_type!r} already exists in this release; use 'CUSTOM' instead."
            )
        root_tree = payload.get("root")
        if root_tree is not None:
            if not isinstance(root_tree, dict):
                errors.append("create_page.payload.root must be an object.")
            else:
                if (
                    root_tree.get("componentCategory") != "COMPOSITE"
                    or root_tree.get("componentType") != "GRID"
                ):
                    errors.append(
                        "create_page.payload.root must be a COMPOSITE GRID component."
                    )
                children = root_tree.get("children")
                if children is not None and not isinstance(children, list):
                    errors.append("create_page.payload.root.children must be a list.")
                elif isinstance(children, list) and isinstance(
                    root_tree.get("slots"), dict
                ):
                    for bp, slot_map in root_tree["slots"].items():
                        if not isinstance(slot_map, dict):
                            continue
                        for order, idx in slot_map.items():
                            if (
                                not isinstance(idx, int)
                                or idx < 0
                                or idx >= len(children)
                            ):
                                errors.append(
                                    f"create_page.payload.root.slots.{bp}.{order} must be a 0-based integer index (< {len(children)})."
                                )
        if errors:
            return False, errors
        new_page_id = str(uuid.uuid4())
        new_root_id = str(uuid.uuid4())
        default_root = {
            "id": new_root_id,
            "name": "Root Grid",
            "description": None,
            "componentCategory": "COMPOSITE",
            "componentType": "GRID",
            "childrenIds": [],
            "slots": {"desktop": {}, "tablet": {}, "mobile": {}},
            "config": {
                "w": "full",
                "h": "auto",
                "alignSelfX": "left",
                "alignSelfY": "top",
                "padding": {
                    "top": "none",
                    "bottom": "none",
                    "left": "none",
                    "right": "none",
                },
                "surfaceTheme": {
                    "backgroundColor": "transparent",
                },
                "layout": "UNIFORM",
                "cols": {"desktop": 1, "tablet": 1, "mobile": 1},
                "rows": {"desktop": 1, "tablet": 1, "mobile": 1},
                "rowHeight": {
                    "desktop": {"mode": "auto", "minHeightPx": 120},
                    "tablet": {"mode": "auto", "minHeightPx": 120},
                    "mobile": {"mode": "auto", "minHeightPx": 120},
                },
                "densePacking": True,
                "gap": {"desktop": 16, "tablet": 16, "mobile": 12},
            },
        }
        if isinstance(pages, list):
            pages.append(
                {
                    "id": new_page_id,
                    "name": name,
                    "slug": slug,
                    "type": page_type,
                }
            )
        components = layout.setdefault("components", {})
        if isinstance(components, dict):
            components[new_root_id] = default_root
        layout["pageId"] = new_page_id
        layout["pageType"] = page_type
        layout["rootId"] = new_root_id
        virtual_pages = layout.setdefault("_virtual_pages", {})
        if isinstance(virtual_pages, dict):
            virtual_pages[slug] = new_root_id
        return True, []

    if op == "update_page_meta":
        target_page_id = patch.get("page_id") or patch.get("pageId")
        payload = patch.get("payload") or {}
        new_name = payload.get("name")
        new_slug = payload.get("slug")
        if new_name is None and new_slug is None:
            return False, ["update_page_meta requires at least one of name or slug."]
        if new_slug is not None and not PAGE_SLUG_RE.match(new_slug.strip()):
            return False, [
                f"Invalid page slug {new_slug!r}. Must match ^[a-z0-9]+(-[a-z0-9]+)*$."
            ]
        pages = layout.get("pages")
        if isinstance(pages, list):
            target_page = next(
                (
                    p
                    for p in pages
                    if isinstance(p, dict) and p.get("id") == target_page_id
                ),
                None,
            )
            if target_page is None:
                return False, [f"Page '{target_page_id}' does not exist."]
            if new_slug is not None and any(
                isinstance(p, dict)
                and p.get("id") != target_page_id
                and p.get("slug") == new_slug.strip()
                for p in pages
            ):
                return False, [f"Another page already uses slug {new_slug!r}."]
            if new_name is not None:
                target_page["name"] = new_name.strip()
            if new_slug is not None:
                target_page["slug"] = new_slug.strip()
        return True, []

    if op == "delete_page":
        target_page_id = patch.get("page_id") or patch.get("pageId")
        pages = layout.get("pages")
        if isinstance(pages, list):
            target_page = next(
                (
                    p
                    for p in pages
                    if isinstance(p, dict) and p.get("id") == target_page_id
                ),
                None,
            )
            if target_page is None:
                return False, [f"Page '{target_page_id}' does not exist."]
            if target_page.get("type") == "HOME":
                return False, ["Cannot delete the HOME page."]
            layout["pages"] = [
                p
                for p in pages
                if not (isinstance(p, dict) and p.get("id") == target_page_id)
            ]
        return True, []

    if op == "_compact_grid_error":
        return False, [patch.get("error") or "Invalid compact_grid request."]

    # Theme ops are validated by be/ Zod schema
    return True, []


def _expand_compact_grid_patches(
    layout: dict[str, Any],
    request: dict[str, Any],
) -> list[dict[str, Any]]:
    """Expand a `_compact_grid` macro into deterministic `move_component` and `update_component` patches."""
    grid_id = request.get("grid_id") or request.get("gridId") or ""
    page_id = request.get("page_id") or request.get("pageId") or ""
    bp = request.get("breakpoint") or "desktop"
    summary = (request.get("summary") or "Compact grid layout").strip()

    candidate = copy.deepcopy(layout)
    components = candidate.get("components") or {}
    grid = components.get(grid_id)
    if not isinstance(grid, dict) or grid.get("componentType") != "GRID":
        return [
            {
                "op": "_compact_grid_error",
                "error": f"Component '{grid_id}' is not a valid GRID component.",
            }
        ]

    grid_name = grid.get("name") or grid_id
    cfg = grid.get("config") if isinstance(grid.get("config"), dict) else {}
    cols = _get_bp_int(cfg, "cols", bp) or 1
    is_bento = cfg.get("layout") == "BENTO"
    slots_dict = (grid.get("slots") or {}).get(bp) or {}

    ordered_items: list[tuple[int, str]] = []
    for k, cid in slots_dict.items():
        try:
            ordered_items.append((int(k), cid))
        except (TypeError, ValueError):
            continue
    ordered_items.sort(key=lambda pair: pair[0])

    # Compute ideal top-left packed target slot for every child in order
    target_occupied: set[int] = set()
    target_slots: dict[str, int] = {}
    item_spans: dict[str, tuple[int, int]] = {}
    for _, cid in ordered_items:
        c_comp = components.get(cid) if isinstance(components.get(cid), dict) else {}
        c_cfg = c_comp.get("config") if isinstance(c_comp, dict) else None
        cs = min(_get_span(c_cfg, "colSpan", bp), cols) if is_bento else 1
        rs = _get_span(c_cfg, "rowSpan", bp) if is_bento else 1
        item_spans[cid] = (cs, rs)
        slot = _find_free_slot(target_occupied, cs, rs, cols, is_bento)
        target_slots[cid] = slot
        if is_bento:
            target_occupied.update(_get_cells_for_item(slot, cs, rs, cols))
        else:
            target_occupied.add(slot)

    patches: list[dict[str, Any]] = []
    max_iters = len(ordered_items) * 3 + 5
    for _ in range(max_iters):
        cur_slots = ((components.get(grid_id) or {}).get("slots") or {}).get(bp) or {}
        cur_pos: dict[str, int] = {}
        cur_cells: dict[str, set[int]] = {}
        for k, cid in cur_slots.items():
            try:
                s_int = int(k)
            except (TypeError, ValueError):
                continue
            cur_pos[cid] = s_int
            cs, rs = item_spans.get(cid, (1, 1))
            cur_cells[cid] = (
                set(_get_cells_for_item(s_int, cs, rs, cols)) if is_bento else {s_int}
            )

        mismatched = [cid for _, cid in ordered_items if cur_pos.get(cid) != target_slots[cid]]
        if not mismatched:
            break

        # Prefer moving an item whose target cells are currently free to avoid unnecessary swaps
        chosen_cid = mismatched[0]
        for cid in mismatched:
            cs, rs = item_spans.get(cid, (1, 1))
            dst_cells = (
                set(_get_cells_for_item(target_slots[cid], cs, rs, cols))
                if is_bento
                else {target_slots[cid]}
            )
            occupied_by_others = set().union(
                *(cells for other_id, cells in cur_cells.items() if other_id != cid)
            )
            if not (dst_cells & occupied_by_others):
                chosen_cid = cid
                break

        c_comp = components.get(chosen_cid) if isinstance(components.get(chosen_cid), dict) else {}
        c_name = c_comp.get("name") or chosen_cid
        move_patch = MoveComponentPatch(
            summary=f"Move '{c_name}' from slot {cur_pos[chosen_cid]} to slot {target_slots[chosen_cid]} in '{grid_name}' ({bp})",
            page_id=page_id,
            breakpoint=bp,
            source_parent_id=grid_id,
            source_slot=cur_pos[chosen_cid],
            target_parent_id=grid_id,
            target_slot=target_slots[chosen_cid],
        ).model_dump(exclude_none=True)

        ok, errs = validate_and_apply_patch(candidate, move_patch)
        if not ok:
            return [{"op": "_compact_grid_error", "error": "; ".join(errs)}]
        patches.append(move_patch)

    final_slots = ((components.get(grid_id) or {}).get("slots") or {}).get(bp) or {}
    final_occupied = _compute_occupied_cells(final_slots, components, cols, bp)
    needed_rows = (
        max((cell - 1) // cols for cell in final_occupied) + 1
        if final_occupied and cols > 0
        else 1
    )
    current_rows = _get_bp_int(
        (components.get(grid_id) or {}).get("config"), "rows", bp
    )
    if current_rows != needed_rows:
        row_patch = UpdateComponentPatch(
            summary=f"{summary} (set rows={needed_rows} on {bp})",
            page_id=page_id,
            target_component_id=grid_id,
            pathname="config.rows",
            value=needed_rows,
            bp=bp,
        ).model_dump(exclude_none=True)
        patches.append(row_patch)

    return patches


@lru_cache(maxsize=32)
def build_graph(api_key: str | None = None, vendor_id: str | None = None):
    llm = build_llm(api_key)
    planner_llm = build_planner_llm(api_key)
    embeddings = build_embeddings()
    tools = create_tools(embeddings, vendor_id=vendor_id, api_key=api_key)

    planner_agent = create_agent(
        model=planner_llm,
        tools=[],
        middleware=[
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
        ],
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

    def verify_node(state: AgentGraphState) -> dict[str, Any]:
        candidate = copy.deepcopy(state["working_layout"])
        all_errors: list[str] = []

        for patch in state["step_patches"]:
            ok, errs = validate_and_apply_patch(candidate, patch)
            if not ok:
                all_errors.extend(errs)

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
