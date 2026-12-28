import { z } from 'zod';
import { DeviceBreakpoint } from '#/models/layout-components/base-layout-components.model.js';
import { CreateLayoutComponentSchema } from '#/models/layout-components/layout-components.model.js';
import {
  CreatePageLayoutSchema,
  UpdatePageMetadataSchema,
} from '#/models/storefronts/page-layouts.model.js';
import { UpdateThemeSettingsSchema } from '#/models/storefronts/theme-settings.js';

export const UpdateThemeSettingsPatchSchema = z.object({
  op: z.literal('update_theme_settings'),
  summary: z.string().min(1).max(500),
  payload: UpdateThemeSettingsSchema,
});

export const CreatePagePatchSchema = z.object({
  op: z.literal('create_page'),
  summary: z.string().min(1).max(500),
  payload: CreatePageLayoutSchema,
});

export const UpdatePageMetaPatchSchema = z.object({
  op: z.literal('update_page_meta'),
  summary: z.string().min(1).max(500),
  pageId: z.uuidv4(),
  payload: UpdatePageMetadataSchema,
});

export const DeletePagePatchSchema = z.object({
  op: z.literal('delete_page'),
  summary: z.string().min(1).max(500),
  pageId: z.uuidv4(),
});

export const InsertComponentPatchSchema = z.object({
  op: z.literal('insert_component'),
  summary: z.string().min(1).max(500),
  pageId: z.uuidv4(),
  targetParentId: z.uuidv4(),
  componentId: z.uuidv4().optional(),
  breakpoint: DeviceBreakpoint,
  slot: z.number().int().nonnegative(),
  component: CreateLayoutComponentSchema,
});

export const UpdateComponentPatchSchema = z.object({
  op: z.literal('update_component'),
  summary: z.string().min(1).max(500),
  pageId: z.uuidv4(),
  targetComponentId: z.uuidv4(),
  pathname: z.string().min(1),
  value: z.json(),
  bp: DeviceBreakpoint.nullish(),
});

export const MoveComponentPatchSchema = z.object({
  op: z.literal('move_component'),
  summary: z.string().min(1).max(500),
  pageId: z.uuidv4(),
  breakpoint: DeviceBreakpoint,
  sourceParentId: z.uuidv4(),
  sourceSlot: z.number().int().nonnegative(),
  targetParentId: z.uuidv4(),
  targetSlot: z.number().int().nonnegative(),
});

export const DeleteComponentsPatchSchema = z.object({
  op: z.literal('delete_components'),
  summary: z.string().min(1).max(500),
  pageId: z.uuidv4(),
  deleteIds: z.array(z.uuidv4()).min(1),
});

export const StorefrontPatchSchema = z.discriminatedUnion('op', [
  UpdateThemeSettingsPatchSchema,
  CreatePagePatchSchema,
  UpdatePageMetaPatchSchema,
  DeletePagePatchSchema,
  InsertComponentPatchSchema,
  UpdateComponentPatchSchema,
  MoveComponentPatchSchema,
  DeleteComponentsPatchSchema,
]);

export type UpdateThemeSettingsPatch = z.infer<
  typeof UpdateThemeSettingsPatchSchema
>;
export type CreatePagePatch = z.infer<typeof CreatePagePatchSchema>;
export type UpdatePageMetaPatch = z.infer<typeof UpdatePageMetaPatchSchema>;
export type DeletePagePatch = z.infer<typeof DeletePagePatchSchema>;
export type InsertComponentPatch = z.infer<typeof InsertComponentPatchSchema>;
export type UpdateComponentPatch = z.infer<typeof UpdateComponentPatchSchema>;
export type MoveComponentPatch = z.infer<typeof MoveComponentPatchSchema>;
export type DeleteComponentsPatch = z.infer<typeof DeleteComponentsPatchSchema>;
export type StorefrontPatch = z.infer<typeof StorefrontPatchSchema>;
