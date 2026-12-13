import copy
import json
import logging
import math
import re
import uuid
from functools import lru_cache
from typing import Any, TypedDict

from langchain.agents import create_agent
from langchain.agents.middleware import ToolRetryMiddleware
from langchain_core.messages import (
    AIMessage,
    BaseMessage,
    HumanMessage,
    SystemMessage,
)
from langgraph.graph import END, StateGraph
from pydantic import BaseModel, Field

from .agent import SYSTEM_PROMPT, build_embeddings, build_llm
from .tools import PATCH_TOOL_NAMES, create_tools

logger = logging.getLogger(__name__)

MAX_PLAN_STEPS = 6
MAX_STEP_RETRIES = 2

NON_RESPONSIVE_PATHS = {
    "config.content.body",
    "config.label",
    "config.url",
    "config.altText",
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


def _is_valid_bg_color(val: Any) -> bool:
    return isinstance(val, str) and (val in VALID_BG_COLORS or bool(HEX_COLOR_RE.match(val)))


def _is_valid_fg_color(val: Any) -> bool:
    return isinstance(val, str) and (val in VALID_FG_COLORS or bool(HEX_COLOR_RE.match(val)))


class PlanOutput(BaseModel):
    needs_changes: bool = Field(
        description="True if the user asks to modify the storefront layout, theme, or pages; False for Q&A or greetings."
    )
    steps: list[str] = Field(
        default_factory=list,
        description="Ordered list of small, atomic editing steps (1 to 6 items). Empty if needs_changes is False.",
    )


class AgentGraphState(TypedDict):
    history: list[BaseMessage]
    working_layout: dict[str, Any]
    plan: list[str]
    step_index: int
    step_patches: list[dict[str, Any]]
    verified_patches: list[dict[str, Any]]
    generated_messages: list[dict[str, Any]]
    errors: list[str]
    retries: int
    final_reply: str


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
    for key in ("label", "url", "layout", "cols", "rows", "dataSource", "altText"):
        if key in config and config[key] is not None:
            summary[key] = config[key]
    for cta_key in ("primaryCta", "secondaryCta"):
        cta = config.get(cta_key)
        if isinstance(cta, dict) and cta.get("label"):
            summary[cta_key] = {"label": cta["label"], "url": cta.get("url")}
    return summary


def compact_context(context: dict) -> dict:
    selected_id = context.get("selectedComponentId")
    raw_components = context.get("components")
    components: list[dict] = []

    if isinstance(raw_components, dict):
        for cid, comp in raw_components.items():
            if not isinstance(comp, dict):
                continue
            if cid == selected_id:
                components.append(
                    {
                        "id": cid,
                        "selected": True,
                        "name": comp.get("name"),
                        "category": comp.get("componentCategory"),
                        "type": comp.get("componentType"),
                        "slots": comp.get("slots"),
                        "config": comp.get("config"),
                    }
                )
                continue
            entry: dict = {
                "id": cid,
                "name": comp.get("name"),
                "category": comp.get("componentCategory"),
                "type": comp.get("componentType"),
            }
            if isinstance(comp.get("slots"), dict):
                entry["slots"] = comp["slots"]
            if isinstance(comp.get("config"), dict):
                entry.update(_extract_summary_text(comp["config"]))
            components.append(entry)

    result: dict = {
        k: context[k]
        for k in ("pageId", "pageType", "breakpoint", "selectedComponentId", "rootId")
        if k in context and context[k] is not None
    }
    theme_settings = context.get("themeSettings")
    if isinstance(theme_settings, dict) and isinstance(
        theme_settings.get("colorPalette"), dict
    ):
        result["colorPalette"] = theme_settings["colorPalette"]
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
        cfg = comp.get("config")
        if not isinstance(cfg, dict):
            errors.append("component.config must be an object.")
        elif comp_type == "RICH_TEXT" and not (
            isinstance(cfg.get("content"), dict) and "body" in cfg["content"]
        ):
            errors.append(
                'RICH_TEXT config.content must be {"body": "...", "format": "html"}.'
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

                # Pick the real 1-indexed slot check including cells covered by spanning siblings
                try:
                    slot_int = int(slot)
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
        if pathname == "config.surfaceTheme.backgroundColor" and not _is_valid_bg_color(
            value
        ):
            return False, [
                f"Invalid surfaceTheme.backgroundColor: {value!r}. "
                f"Use one of {sorted(VALID_BG_COLORS)} or a hex color (#RGB/#RRGGBB/#RRGGBBAA)."
            ]
        if pathname == "config.surfaceTheme.foregroundColor" and not _is_valid_fg_color(
            value
        ):
            return False, [
                f"Invalid surfaceTheme.foregroundColor: {value!r}. "
                f"Use one of {sorted(VALID_FG_COLORS)} or a hex color (#RGB/#RRGGBB/#RRGGBBAA)."
            ]

        _set_nested_path(target, pathname, value, bp)
        return True, []

    if op == "move_component":
        bp = patch.get("breakpoint") or "desktop"
        src_parent_id = patch.get("source_parent_id") or patch.get("sourceParentId")
        src_slot = str(patch.get("source_slot", patch.get("sourceSlot", "")))
        dst_parent_id = patch.get("target_parent_id") or patch.get("targetParentId")
        dst_slot = str(patch.get("target_slot", patch.get("targetSlot", "")))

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
        if (src_parent_id != dst_parent_id or src_slot != dst_slot) and (
            dst_slot in dst_slots
        ):
            return False, [
                f"Target slot {dst_slot} on '{dst_parent.get('name') or dst_parent_id}' ({bp}) is already occupied."
            ]

        moved_id = src_slots.pop(src_slot)
        dst_slots[dst_slot] = moved_id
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
        if errors:
            return False, errors
        if isinstance(pages, list):
            pages.append(
                {
                    "id": str(uuid.uuid4()),
                    "name": name,
                    "slug": slug,
                    "type": page_type,
                }
            )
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
                (p for p in pages if isinstance(p, dict) and p.get("id") == target_page_id),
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
                (p for p in pages if isinstance(p, dict) and p.get("id") == target_page_id),
                None,
            )
            if target_page is None:
                return False, [f"Page '{target_page_id}' does not exist."]
            if target_page.get("type") == "HOME":
                return False, ["Cannot delete the HOME page."]
            layout["pages"] = [
                p for p in pages if not (isinstance(p, dict) and p.get("id") == target_page_id)
            ]
        return True, []

    # Theme ops are validated by be/ Zod schema
    return True, []


@lru_cache(maxsize=32)
def build_graph(api_key: str | None = None):
    llm = build_llm(api_key)
    embeddings = build_embeddings()
    tools = create_tools(embeddings)
    planner = llm.with_structured_output(PlanOutput)

    step_agent = create_agent(
        model=llm,
        tools=tools,
        system_prompt=SYSTEM_PROMPT,
        middleware=[ToolRetryMiddleware(max_retries=2, tools=tools)],
    )

    async def plan_node(state: AgentGraphState) -> dict[str, Any]:
        ctx_json = json.dumps(
            compact_context(state["working_layout"]),
            ensure_ascii=False,
            separators=(",", ":"),
        )
        prompt = [
            SystemMessage(
                content=(
                    "You are a planner for a storefront builder AI agent. "
                    "Supported capabilities: editing theme settings, inserting/updating/moving/deleting layout components, "
                    "creating pages (`create_page`), updating page metadata like name/slug (`update_page_meta`), and deleting non-HOME pages (`delete_page`). "
                    "Decide if the user's latest message requires modifying the storefront. "
                    "If yes, break the request into the smallest ordered atomic steps (max 6). "
                    "If the user asks to delete all pages, plan `delete_page` steps for all pages where `type != 'HOME'` and leave the HOME page untouched (never refuse the entire request just because HOME cannot be deleted). "
                    "Examples: if adding into a full grid, make step 1 increase config.rows and step 2 insert the component. "
                    "If removing an empty trailing slot (shown as a dashed dropzone in edit mode, which becomes blank space in active/public view), compact any gap by moving remaining children if needed and reduce `config.cols` (for an extra column, e.g. 2 cards in a 1×3 grid -> cols: 2) or `config.rows` (for an entire empty row). "
                    "If it is just a question, greeting, or explanation, set needs_changes=False and steps=[].\n"
                    f"Current storefront context JSON: {ctx_json}"
                )
            ),
            *state["history"],
        ]
        plan_result = PlanOutput.model_validate(await planner.ainvoke(prompt))
        steps = plan_result.steps[:MAX_PLAN_STEPS] if plan_result.needs_changes else []
        logger.info(
            "[Planner] needs_changes=%s | steps=%s", plan_result.needs_changes, steps
        )
        return {
            "plan": steps,
            "step_index": 0,
            "errors": [],
            "retries": 0,
        }

    async def execute_node(state: AgentGraphState) -> dict[str, Any]:
        current_step = state["plan"][state["step_index"]]
        ctx_json = json.dumps(
            compact_context(state["working_layout"]),
            ensure_ascii=False,
            separators=(",", ":"),
        )
        done_block = ""
        if state["verified_patches"]:
            done_lines = [
                f"- {p.get('op')}: {p.get('summary')}"
                for p in state["verified_patches"]
            ]
            done_block = (
                "\nAlready completed patches (DO NOT repeat these):\n"
                + "\n".join(done_lines)
                + "\n"
            )

        error_block = ""
        if state["errors"]:
            error_block = (
                "\nPrevious attempt FAILED verification with these errors. Fix them:\n- "
                + "\n- ".join(state["errors"])
            )

        step_prompt = [
            SystemMessage(
                content=(
                    f"Current storefront context JSON: {ctx_json}\n\n"
                    f"Overall plan: {json.dumps(state['plan'], ensure_ascii=False)}\n"
                    f"{done_block}"
                    f"Execute ONLY step {state['step_index'] + 1}/{len(state['plan'])}: {current_step}\n"
                    "Do NOT repeat patches from earlier steps. If this step is already satisfied by a completed patch, do NOT call any tool. "
                    "Grid slots are 1-indexed (start at 1, never 0).\n"
                    "Call the matching propose_*_patch tool(s) to complete this step."
                    f"{error_block}"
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
                if has_tool_calls:
                    raw_trace.append(
                        {
                            "sender": "ASSISTANT",
                            "content": extract_text_content(msg.content),
                            "is_internal": True,
                            "tool_calls": msg.tool_calls,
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
            len(state["plan"]),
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

        if all_errors:
            logger.error(
                "[Verify] step=%d skipped after %d retries: %s",
                state["step_index"] + 1,
                MAX_STEP_RETRIES,
                all_errors,
            )
            return {
                "step_index": state["step_index"] + 1,
                "errors": [],
                "retries": 0,
                "step_patches": [],
            }

        logger.info(
            "[Verify] step=%d passed (%d patches committed)",
            state["step_index"] + 1,
            len(state["step_patches"]),
        )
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
            "verified_patches": [*state["verified_patches"], *state["step_patches"]],
            "generated_messages": [*state["generated_messages"], *verified_trace],
            "step_index": state["step_index"] + 1,
            "errors": [],
            "retries": 0,
            "step_patches": [],
        }

    async def respond_node(state: AgentGraphState) -> dict[str, Any]:
        ctx_json = json.dumps(
            compact_context(state["working_layout"]),
            ensure_ascii=False,
            separators=(",", ":"),
        )
        if state["verified_patches"]:
            patch_summaries = "\n".join(
                f"- {p.get('summary')}" for p in state["verified_patches"]
            )
            system_text = (
                "You are writing the final user-facing reply for a storefront editor. "
                "The changes listed below have ALREADY been executed and verified. "
                "Reply with 1-2 short, friendly sentences in the same language as the user summarizing what changed. "
                "NEVER write tool calls, function syntax (like propose_...), JSON, UUIDs, or code blocks.\n\n"
                f"Applied changes:\n{patch_summaries}"
            )
        else:
            system_text = (
                "You are a helpful storefront design assistant. "
                "Answer the user's question concisely in plain natural language in the same language as the user "
                "using the current storefront context. "
                "Supported actions include editing theme settings, layout components, creating pages, updating page name/slug, and deleting non-HOME pages (only HOME cannot be deleted). "
                "NEVER write tool calls, JSON, UUIDs, or code blocks.\n\n"
                f"Current storefront context JSON: {ctx_json}"
            )

        reply = await llm.ainvoke(
            [
                SystemMessage(content=system_text),
                *state["history"],
            ]
        )
        text = extract_text_content(reply.content).strip()
        if "propose_" in text or not text:
            text = (
                " ".join(
                    str(p.get("summary", "")).strip()
                    for p in state["verified_patches"]
                    if p.get("summary")
                )
                or "Done."
            )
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

    def route_after_plan(state: AgentGraphState) -> str:
        return "execute" if state["plan"] else "respond"

    def route_after_verify(state: AgentGraphState) -> str:
        if state["errors"]:
            return "execute"
        if state["step_index"] < len(state["plan"]):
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
