import { z } from 'zod';
import {
	BaseLayoutComponentSchema,
	CreateBaseLayoutComponentSchema,
	UpdateBaseLayoutComponentSchema,
} from '../base-layout-components.model.js';
import { ComponentCategorySchema } from '../enums.model.js';

export const LeafComponentTypeSchema = z.enum([
  'CARD',
  'FORM',
  'BUTTON',
  'SEARCH_BAR',
  'FILTER',
  'RICH_TEXT',
  'IMAGE',
  'GALLERY',
  'VIDEO_PLAYER',
  'DIVIDER',
]);

// Table Definitions
export const LeafComponentTableSchema = z.object({
  id: z.uuidv4().readonly(),
  componentType: LeafComponentTypeSchema.readonly(),
});
export type LeafComponentRow = z.infer<typeof LeafComponentTableSchema>;

// Domain Definitions
export const BaseLeafComponentSchema = BaseLayoutComponentSchema.extend({
  componentCategory: z.literal(ComponentCategorySchema.enum.LEAF).readonly(),
  componentType: LeafComponentTypeSchema.readonly(),
});

export const UpdateBaseLeafComponentSchema =
  UpdateBaseLayoutComponentSchema.extend({
    componentCategory: z.literal(ComponentCategorySchema.enum.LEAF).readonly(),
    componentType: LeafComponentTypeSchema.readonly(),
  });

export const CreateBaseLeafComponentSchema =
  CreateBaseLayoutComponentSchema.extend({
    componentCategory: z.literal(ComponentCategorySchema.enum.LEAF).readonly(),
    componentType: LeafComponentTypeSchema.readonly(),
  });
