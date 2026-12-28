import copy
import logging
import re
import uuid
from typing import Any

import httpx

from ...config import settings
from ...schemas import MoveComponentPatch, UpdateComponentPatch

logger = logging.getLogger(__name__)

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
COMPONENT_CATEGORY_MAP = {
    "GRID": "COMPOSITE",
    "RICH_TEXT": "LEAF",
    "BUTTON": "LEAF",
    "COLLECTION_GRID": "REPEATER",
    "HERO_BANNER": "COMMERCE",
    "PRODUCT_CARD": "COMMERCE",
    "PRODUCT_DETAILS": "COMMERCE",
}


def _get_span(cfg: Any, key: str, bp: str) -> int:
    if not isinstance(cfg, dict):
        return 1
    raw = cfg.get(key)
    if isinstance(raw, int):
        return max(1, raw)
    if isinstance(raw, dict):
        val = raw.get(bp)
        if isinstance(val, int):
            return max(1, val)
    return 1


def _collect_defined_media_urls(layout: dict[str, Any]) -> set[str]:
    urls: set[str] = set()
    brand = layout.get("brand")
    if isinstance(brand, dict):
        logo_url = brand.get("logoUrl")
        if isinstance(logo_url, str) and logo_url.strip():
            urls.add(logo_url.strip())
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
        if not comp_type:
            errors.append("Missing component_type.")
        elif comp_type in COMPONENT_CATEGORY_MAP:
            expected_cat = COMPONENT_CATEGORY_MAP[comp_type]
            if category != expected_cat:
                category = expected_cat
                comp["component_category"] = expected_cat
                if "componentCategory" in comp:
                    comp["componentCategory"] = expected_cat
        elif category not in {"COMPOSITE", "LEAF", "REPEATER", "COMMERCE"}:
            errors.append(f"Invalid component_category: {category!r}.")
        cfg = comp.get("config")
        if not isinstance(cfg, dict):
            errors.append("component.config must be an object.")
        elif comp_type == "RICH_TEXT":
            if isinstance(cfg.get("content"), str):
                fmt = cfg.pop("format", "html")
                cfg["content"] = {
                    "body": cfg["content"],
                    "format": fmt if fmt in {"html", "markdown"} else "html",
                }
            elif not (
                isinstance(cfg.get("content"), dict) and "body" in cfg["content"]
            ):
                errors.append(
                    'RICH_TEXT config.content must be {"body": "...", "format": "html"}.'
                )
            if isinstance(cfg.get("content"), dict) and isinstance(
                cfg["content"].get("body"), str
            ):
                if re.search(
                    r"<\s*button\b|<\s*a\b[^>]*style\s*=[^>]*(?:background|padding|border-radius|display\s*:\s*inline-block)",
                    cfg["content"]["body"],
                    re.I,
                ):
                    errors.append(
                        "Do not embed buttons or button-styled <a> links inside RICH_TEXT HTML — insert a dedicated BUTTON (LEAF) component instead."
                    )

        if isinstance(cfg, dict):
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

            if comp_type == "HERO_BANNER":
                if cfg.get("mediaType") is None:
                    cfg["mediaType"] = "image"
                for text_key in ("eyebrow", "title", "subtitle"):
                    tv = cfg.get(text_key)
                    if isinstance(tv, dict) and "color" in tv and "textColor" not in tv:
                        tv["textColor"] = tv.pop("color")
                for cta_key in ("primaryCta", "secondaryCta"):
                    cta = cfg.get(cta_key)
                    if isinstance(cta, dict) and isinstance(cta.get("action"), dict):
                        action = cta.pop("action")
                        if "url" not in cta and isinstance(action.get("url"), str):
                            cta["url"] = action["url"]

            if comp_type == "PRODUCT_CARD":
                def _fix_interp(s: str) -> str:
                    s = re.sub(
                        r"(?<!\{)\{((?:product|item)\.[a-zA-Z0-9_.]+)\}(?!\})",
                        r"{{\1}}",
                        s,
                    )
                    return re.sub(r"\{\{\s*item\.([a-zA-Z0-9_.]+)\s*\}\}", r"{{product.\1}}", s)

                thumb = cfg.get("thumbnail")
                if isinstance(thumb, dict) and isinstance(thumb.get("url"), str):
                    thumb["url"] = _fix_interp(thumb["url"])
                body_cfg = cfg.get("content")
                if isinstance(body_cfg, dict):
                    if body_cfg.get("layout") is None:
                        body_cfg["layout"] = "simple"
                    header = body_cfg.get("header")
                    if (
                        isinstance(header, dict)
                        and isinstance(header.get("title"), dict)
                        and isinstance(header["title"].get("value"), str)
                    ):
                        header["title"]["value"] = _fix_interp(header["title"]["value"])
                    body_list = body_cfg.get("body")
                    if isinstance(body_list, list):
                        for item in body_list:
                            if isinstance(item, dict):
                                for k in ("value", "currency", "unit"):
                                    if isinstance(item.get(k), str):
                                        item[k] = _fix_interp(item[k])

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

        new_id = patch.get("component_id") or patch.get("componentId") or str(uuid.uuid4())
        patch["component_id"] = new_id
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
        if pathname in {"config.contentPosition", "config.ctaPosition"} and not bp:
            return False, [
                f"'{pathname}' is a responsive 9-point placement prop. "
                "Pass bp ('desktop', 'tablet', or 'mobile')."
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
        if isinstance(palette, dict):
            ts = layout.setdefault("themeSettings", {})
            if isinstance(ts, dict):
                cp = ts.setdefault("colorPalette", {})
                if isinstance(cp, dict):
                    cp.update(palette)
        typography = payload.get("typography")
        if isinstance(typography, dict):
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


async def validate_patch_with_backend(
    patch: dict[str, Any],
    api_key: str | None = None,
) -> list[str]:
    """Validate a single patch against the backend's authoritative Zod `StorefrontPatchSchema`."""
    op = patch.get("op")
    if not op or str(op).startswith("_"):
        return []

    base_url = settings.backend_url.rstrip("/")
    secret = settings.ai_service_secret or api_key or settings.google_api_key or ""
    headers = {"x-ai-service-secret": secret} if secret else {}

    try:
        async with httpx.AsyncClient(timeout=5.0) as client:
            resp = await client.post(
                f"{base_url}/ai/internal/vendor/validate-patch",
                json={"patch": patch},
                headers=headers,
            )
        if resp.status_code >= 400:
            logger.warning(
                "[BackendValidate] HTTP %s: %s", resp.status_code, resp.text[:300]
            )
            return []
        data = resp.json()
        if isinstance(data, dict) and data.get("valid") is False:
            errs = data.get("errors")
            if isinstance(errs, list) and errs:
                return [f"[Zod] {e}" for e in errs]
            return ["[Zod] Patch failed backend schema validation."]
    except Exception as exc:
        logger.debug("[BackendValidate] Skipped due to error: %s", exc)
    return []
