from typing import Annotated, Any, Literal, Union

from pydantic import BaseModel, Field

GuideTopic = Literal[
    "LAYOUT_BUILDER",
    "THEME_BRANDING",
    "COMMERCE_BLOCKS",
    "PUBLISHING",
    "VENDOR_OPERATIONS",
]

MessageSender = Literal["USER", "ASSISTANT", "SYSTEM", "TOOL"]

PropType = Literal[
    "STRING",
    "NUMBER",
    "BOOLEAN",
    "ENUM",
    "OBJECT",
    "ARRAY",
    "JSON",
    "COLOR",
    "URL",
    "IMAGE",
]

ComponentCategory = Literal["COMPOSITE", "LEAF", "REPEATER", "COMMERCE"]

PageLayoutType = Literal["HOME", "COLLECTION", "PRODUCT", "CUSTOM"]

DeviceBreakpoint = Literal["desktop", "tablet", "mobile"]


# ---------------------------------------------------------------------------
# Proposed Patch Schemas (discriminated union by `op`)
# ---------------------------------------------------------------------------


class UpdateThemeSettingsPayload(BaseModel):
    color_palette: dict[str, str] | None = None
    typography: dict[str, str | int | float] | None = None


class UpdateThemeSettingsPatch(BaseModel):
    op: Literal["update_theme_settings"] = "update_theme_settings"
    summary: str = Field(min_length=1, max_length=500)
    payload: UpdateThemeSettingsPayload


class CreatePagePayload(BaseModel):
    name: str = Field(min_length=1, max_length=255)
    slug: str = Field(min_length=1, max_length=255)
    type: PageLayoutType
    root: dict[str, Any] | None = None


class CreatePagePatch(BaseModel):
    op: Literal["create_page"] = "create_page"
    summary: str = Field(min_length=1, max_length=500)
    payload: CreatePagePayload


class UpdatePageMetaPayload(BaseModel):
    name: str | None = Field(default=None, min_length=1, max_length=255)
    slug: str | None = Field(default=None, min_length=1, max_length=255)


class UpdatePageMetaPatch(BaseModel):
    op: Literal["update_page_meta"] = "update_page_meta"
    summary: str = Field(min_length=1, max_length=500)
    page_id: str
    payload: UpdatePageMetaPayload


class DeletePagePatch(BaseModel):
    op: Literal["delete_page"] = "delete_page"
    summary: str = Field(min_length=1, max_length=500)
    page_id: str


class InsertComponentPatch(BaseModel):
    op: Literal["insert_component"] = "insert_component"
    summary: str = Field(min_length=1, max_length=500)
    page_id: str
    target_parent_id: str
    breakpoint: DeviceBreakpoint
    slot: int = Field(ge=0)
    component: dict[str, Any]


class UpdateComponentPatch(BaseModel):
    op: Literal["update_component"] = "update_component"
    summary: str = Field(min_length=1, max_length=500)
    page_id: str
    target_component_id: str
    pathname: str = Field(min_length=1)
    value: Any
    bp: DeviceBreakpoint | None = None


class MoveComponentPatch(BaseModel):
    op: Literal["move_component"] = "move_component"
    summary: str = Field(min_length=1, max_length=500)
    page_id: str
    breakpoint: DeviceBreakpoint
    source_parent_id: str
    source_slot: int = Field(ge=0)
    target_parent_id: str
    target_slot: int = Field(ge=0)


class DeleteComponentsPatch(BaseModel):
    op: Literal["delete_components"] = "delete_components"
    summary: str = Field(min_length=1, max_length=500)
    page_id: str
    delete_ids: list[str] = Field(min_length=1)


StorefrontPatch = Annotated[
    Union[
        UpdateThemeSettingsPatch,
        CreatePagePatch,
        UpdatePageMetaPatch,
        DeletePagePatch,
        InsertComponentPatch,
        UpdateComponentPatch,
        MoveComponentPatch,
        DeleteComponentsPatch,
    ],
    Field(discriminator="op"),
]


# ---------------------------------------------------------------------------
# Wire Contract Schemas (be <-> ai)
# ---------------------------------------------------------------------------


class GeneratedMessage(BaseModel):
    sender: Literal["ASSISTANT", "TOOL"] = "ASSISTANT"
    content: str = ""
    is_internal: bool = False
    tool_calls: list[dict[str, Any]] | None = None
    tool_call_id: str | None = None
    tool_name: str | None = None
    tool_result: Any | None = None
    proposed_patch: StorefrontPatch | None = None


class HistoryMessage(BaseModel):
    sender: MessageSender
    content: str = ""
    tool_calls: Any | None = None
    tool_call_id: str | None = None
    tool_name: str | None = None
    tool_result: Any | None = None


class ChatRequest(BaseModel):
    session_id: str
    messages: list[HistoryMessage]
    context: dict[str, Any] = Field(default_factory=dict)


class VendorChatRequest(BaseModel):
    session_id: str
    vendor_id: str
    storefront_id: str
    messages: list[HistoryMessage]


class ChatResponse(BaseModel):
    messages: list[GeneratedMessage]


class EmbedRequest(BaseModel):
    texts: list[str]


class EmbedResponse(BaseModel):
    embeddings: list[list[float]]
