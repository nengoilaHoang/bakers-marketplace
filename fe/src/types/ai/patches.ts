import type { DeviceBreakpoint } from '../canvas';
import type { CreateLayoutComponent } from '../layout-component';
import type { PageLayoutType } from '../page-layout';
import type { ColorPalette, Typography } from '../theme-settings';
import type { JsonValue } from './enums';

export type UpdateThemeSettingsPatchPayload = {
  colorPalette?: Partial<Omit<ColorPalette, 'id'>>;
  typography?: Partial<Omit<Typography, 'id'>>;
};

export type UpdateThemeSettingsPatch = {
  op: 'update_theme_settings';
  summary: string;
  payload: UpdateThemeSettingsPatchPayload;
};

export type CreatePagePatchPayload = {
  name: string;
  slug: string;
  type: PageLayoutType;
  root?: CreateLayoutComponent | null;
};

export type CreatePagePatch = {
  op: 'create_page';
  summary: string;
  payload: CreatePagePatchPayload;
};

export type UpdatePageMetaPatchPayload = {
  name?: string;
  slug?: string;
};

export type UpdatePageMetaPatch = {
  op: 'update_page_meta';
  summary: string;
  pageId: string;
  payload: UpdatePageMetaPatchPayload;
};

export type DeletePagePatch = {
  op: 'delete_page';
  summary: string;
  pageId: string;
};

export type InsertComponentPatch = {
  op: 'insert_component';
  summary: string;
  pageId: string;
  targetParentId: string;
  componentId?: string;
  breakpoint: DeviceBreakpoint;
  slot: number;
  component: CreateLayoutComponent;
};

export type UpdateComponentPatch = {
  op: 'update_component';
  summary: string;
  pageId: string;
  targetComponentId: string;
  pathname: string;
  value: JsonValue;
  bp?: DeviceBreakpoint | null;
};

export type MoveComponentPatch = {
  op: 'move_component';
  summary: string;
  pageId: string;
  breakpoint: DeviceBreakpoint;
  sourceParentId: string;
  sourceSlot: number;
  targetParentId: string;
  targetSlot: number;
};

export type DeleteComponentsPatch = {
  op: 'delete_components';
  summary: string;
  pageId: string;
  deleteIds: string[];
};

export type StorefrontPatch =
  | UpdateThemeSettingsPatch
  | CreatePagePatch
  | UpdatePageMetaPatch
  | DeletePagePatch
  | InsertComponentPatch
  | UpdateComponentPatch
  | MoveComponentPatch
  | DeleteComponentsPatch;
