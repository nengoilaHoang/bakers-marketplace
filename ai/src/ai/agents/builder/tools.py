from typing import Any

import httpx
from langchain.tools import tool
from langchain_core.embeddings import Embeddings

from ... import db
from ...config import settings
from ...schemas import (
    ComponentCategory,
    CreatePagePatch,
    CreatePagePayload,
    DeleteComponentsPatch,
    DeletePagePatch,
    DeviceBreakpoint,
    GuideTopic,
    InsertComponentPatch,
    MoveComponentPatch,
    PageLayoutType,
    UpdateComponentPatch,
    UpdatePageMetaPatch,
    UpdatePageMetaPayload,
    UpdateThemeSettingsPatch,
    UpdateThemeSettingsPayload,
)

PATCH_TOOL_NAMES = {
    "propose_theme_patch",
    "propose_create_page_patch",
    "propose_update_page_meta_patch",
    "propose_delete_page_patch",
    "propose_insert_component_patch",
    "propose_update_component_patch",
    "propose_move_component_patch",
    "propose_delete_components_patch",
    "propose_compact_grid_patches",
}


@tool
def propose_theme_patch(
    summary: str,
    color_palette: dict[str, str] | None = None,
    typography: dict[str, str | int | float] | None = None,
) -> dict:
    """Propose changes to the **global storefront** theme color palette and/or typography.
    ONLY use this when the user wants to change the entire store's theme/palette.
    Do NOT use this to recolor a single component/block/cell—use `propose_update_component_patch` on `config.surfaceTheme` with an existing token or a direct hex color instead.
    """
    patch = UpdateThemeSettingsPatch(
        summary=summary,
        payload=UpdateThemeSettingsPayload(
            color_palette=color_palette,
            typography=typography,
        ),
    )
    return patch.model_dump(exclude_none=True)


@tool
def propose_create_page_patch(
    summary: str,
    name: str,
    slug: str,
    type: PageLayoutType,
    root: dict[str, Any] | None = None,
) -> dict:
    """Propose creating a new page in the storefront release.

    If initial components are requested on the new page, pass a complete `GRID` root tree in `root`:
    - `root`: `{ "name": "Root Grid", "description": null, "componentCategory": "COMPOSITE", "componentType": "GRID", "config": { "w": "full", "h": "auto", "alignSelfX": "left", "alignSelfY": "top", "padding": {"top": "none", "bottom": "none", "left": "none", "right": "none"}, "surfaceTheme": {"backgroundColor": "transparent"}, "layout": "UNIFORM", "cols": {"desktop": 1, "tablet": 1, "mobile": 1}, "rows": {"desktop": N, "tablet": N, "mobile": N}, "rowHeight": {"desktop": {"mode": "auto", "minHeightPx": 120}, "tablet": {"mode": "auto", "minHeightPx": 120}, "mobile": {"mode": "auto", "minHeightPx": 120}}, "densePacking": true, "gap": {"desktop": 16, "tablet": 16, "mobile": 12} }, "children": [...], "slots": {"desktop": {"1": 0, ...}, "tablet": {"1": 0, ...}, "mobile": {"1": 0, ...}} }`
    - In `slots`, each breakpoint maps 1-indexed slot order strings (`"1"`, `"2"`, ...) to **0-based integer indices** into `children` (`0`, `1`, ...).
    """
    patch = CreatePagePatch(
        summary=summary,
        payload=CreatePagePayload(name=name, slug=slug, type=type, root=root),
    )
    return patch.model_dump(exclude_none=True)


@tool
def propose_update_page_meta_patch(
    summary: str,
    page_id: str,
    name: str | None = None,
    slug: str | None = None,
) -> dict:
    """Propose renaming a page or changing its URL slug.
    Slug must be lowercase alphanumeric words joined by single hyphens (e.g. "about-us").
    At least one of `name` or `slug` must be provided.
    """
    patch = UpdatePageMetaPatch(
        summary=summary,
        page_id=page_id,
        payload=UpdatePageMetaPayload(name=name, slug=slug),
    )
    return patch.model_dump(exclude_none=True)


@tool
def propose_delete_page_patch(
    summary: str,
    page_id: str,
) -> dict:
    """Propose deleting a page from the storefront release.
    NEVER delete a page with type "HOME".
    """
    patch = DeletePagePatch(summary=summary, page_id=page_id)
    return patch.model_dump(exclude_none=True)


@tool
def propose_insert_component_patch(
    summary: str,
    page_id: str,
    target_parent_id: str,
    breakpoint: DeviceBreakpoint,
    slot: int,
    component: dict[str, Any],
) -> dict:
    """Propose inserting a new layout component into a parent container at a given breakpoint slot index.
    `component` MUST include:
    - `component_category`: one of "COMPOSITE" | "LEAF" | "REPEATER" | "COMMERCE"
    - `component_type`: e.g. "GRID", "COLLECTION_GRID", "RICH_TEXT", "BUTTON", "HERO_BANNER", "PRODUCT_CARD", "PRODUCT_DETAILS"
    - `name`: human-readable display name
    - `config`: valid config object matching the schema returned by `search_component_schemas`.
    """
    valid_categories = {"COMPOSITE", "LEAF", "REPEATER", "COMMERCE"}
    category = component.get("component_category") or component.get("componentCategory")
    if category not in valid_categories:
        raise ValueError(
            "component.component_category is required and must be one of "
            "'COMPOSITE', 'LEAF', 'REPEATER', 'COMMERCE'."
        )
    component_type = component.get("component_type") or component.get("componentType")
    if not component_type:
        raise ValueError("component.component_type is required.")
    config = component.get("config")
    if not isinstance(config, dict):
        raise ValueError("component.config must be an object.")
    if component_type == "RICH_TEXT" and not (
        isinstance(config.get("content"), dict) and "body" in config["content"]
    ):
        raise ValueError(
            "For RICH_TEXT, component.config.content must be an object: "
            '{"body": "<p>...</p>", "format": "html"}.'
        )
    for forbidden_file_key in ("desktopMedia", "mobileMedia", "poster"):
        if forbidden_file_key in config:
            raise ValueError(
                f"Do not include file upload field '{forbidden_file_key}' in component.config; omit media file fields."
            )
    if component_type == "GRID":
        if config.get("layout") not in {"UNIFORM", "BENTO"}:
            raise ValueError(
                'For GRID, component.config.layout must be "UNIFORM" or "BENTO".'
            )
        if not isinstance(config.get("cols"), dict) and not isinstance(
            config.get("cols"), int
        ):
            raise ValueError("For GRID, component.config.cols is required.")
        if not isinstance(config.get("gap"), dict) and not isinstance(
            config.get("gap"), int
        ):
            raise ValueError("For GRID, component.config.gap is required.")

    patch = InsertComponentPatch(
        summary=summary,
        page_id=page_id,
        target_parent_id=target_parent_id,
        breakpoint=breakpoint,
        slot=slot,
        component=component,
    )
    return patch.model_dump(exclude_none=True)


@tool
def propose_update_component_patch(
    summary: str,
    page_id: str,
    target_component_id: str,
    pathname: str,
    value: Any,
    bp: DeviceBreakpoint | None = None,
) -> dict:
    """Propose updating a single property path on an existing layout component.
    Only pass `bp` for responsive props (e.g. cols, gap, rowHeight, textAlign, aspect, colSpan, rowSpan, contentPosition, ctaPosition).
    Leave `bp` unset (None) for non-responsive fields like config.content.body, config.label, config.url, or config.altText.
    """
    patch = UpdateComponentPatch(
        summary=summary,
        page_id=page_id,
        target_component_id=target_component_id,
        pathname=pathname,
        value=value,
        bp=bp,
    )
    return patch.model_dump(exclude_none=True)


@tool
def propose_move_component_patch(
    summary: str,
    page_id: str,
    breakpoint: DeviceBreakpoint,
    source_parent_id: str,
    source_slot: int,
    target_parent_id: str,
    target_slot: int,
) -> dict:
    """Propose moving a layout component between parent containers or slot indices for a breakpoint."""
    patch = MoveComponentPatch(
        summary=summary,
        page_id=page_id,
        breakpoint=breakpoint,
        source_parent_id=source_parent_id,
        source_slot=source_slot,
        target_parent_id=target_parent_id,
        target_slot=target_slot,
    )
    return patch.model_dump(exclude_none=True)


@tool
def propose_delete_components_patch(
    summary: str,
    page_id: str,
    delete_ids: list[str],
) -> dict:
    """Propose deleting one or more layout components by ID from a page."""
    patch = DeleteComponentsPatch(
        summary=summary,
        page_id=page_id,
        delete_ids=delete_ids,
    )
    return patch.model_dump(exclude_none=True)


@tool
def propose_compact_grid_patches(
    summary: str,
    page_id: str,
    grid_id: str,
    breakpoint: DeviceBreakpoint,
) -> dict:
    """Deterministically pack all children in a GRID component to eliminate empty gaps between slots and trim trailing empty rows for the given breakpoint."""
    return {
        "op": "_compact_grid",
        "summary": summary,
        "page_id": page_id,
        "grid_id": grid_id,
        "breakpoint": breakpoint,
    }


def create_tools(
    embeddings: Embeddings,
    vendor_id: str | None = None,
    api_key: str | None = None,
) -> list:
    @tool
    async def test_data_source(data_source: dict[str, Any]) -> dict[str, Any]:
        """Test a COLLECTION_GRID dataSource against the vendor's actual store data before proposing it.
        Use this whenever configuring `type: "collection"` (`collectionSlug`) or `type: "query"` (`tags`, `minPrice`, `maxPrice`, `inStockOnly`) to verify matching products/collections exist.
        Returns `valid`, `matchCount` (and `exists` / `availableCollections` or `availableTags`).
        """
        if not vendor_id:
            return {"valid": False, "error": "Vendor context unavailable."}
        base_url = settings.backend_url.rstrip("/")
        secret = settings.ai_service_secret or api_key or settings.google_api_key or ""
        headers = {"x-ai-service-secret": secret} if secret else {}
        async with httpx.AsyncClient(timeout=10.0) as client:
            resp = await client.post(
                f"{base_url}/ai/internal/vendor/data-source/{vendor_id}/test",
                json=data_source,
                headers=headers,
            )
            if resp.status_code >= 400:
                return {"valid": False, "status": resp.status_code, "message": resp.text}
            body = resp.json()
            return body.get("data", body)

    @tool
    def search_knowledge_chunks(
        query: str,
        topic: GuideTopic | None = None,
        top_k: int = 2,
    ) -> list[dict]:
        """Search storefront builder guides and knowledge base chunks by semantic similarity."""
        clamped_k = max(1, min(top_k, 3))
        vector = embeddings.embed_query(query)
        return db.search_knowledge_chunks(vector, topic=topic, top_k=clamped_k)

    @tool
    def search_component_schemas(
        query: str,
        category: ComponentCategory | None = None,
        top_k: int = 2,
    ) -> list[dict]:
        """Search available storefront layout component schemas and their prop definitions."""
        clamped_k = max(1, min(top_k, 3))
        vector = embeddings.embed_query(query)
        return db.search_component_schemas(vector, category=category, top_k=clamped_k)

    return [
        search_knowledge_chunks,
        search_component_schemas,
        test_data_source,
        propose_theme_patch,
        propose_create_page_patch,
        propose_update_page_meta_patch,
        propose_delete_page_patch,
        propose_insert_component_patch,
        propose_update_component_patch,
        propose_move_component_patch,
        propose_delete_components_patch,
        propose_compact_grid_patches,
    ]
