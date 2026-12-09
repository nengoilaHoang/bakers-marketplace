import { z } from 'zod';
import {
	BoxStyleConfigSchema,
	InterpolatedStringSchema,
	ResponsiveProp
} from '../base-layout-components.model.js';
import {
	BaseLeafComponentSchema,
	CreateBaseLeafComponentSchema,
	LeafComponentTypeSchema,
	UpdateBaseLeafComponentSchema,
} from './base-leaf-components.model.js';

export const ButtonStyleTypeSchema = z.enum(['solid', 'outline', 'ghost']);
export type ButtonStyleType = z.infer<typeof ButtonStyleTypeSchema>;

export const ButtonSizeTypeSchema = z.enum(['sm', 'md', 'lg']);
export type ButtonSizeType = z.infer<typeof ButtonSizeTypeSchema>;

export const ButtonTargetTypeSchema = z.enum(['_self', '_blank']);
export type ButtonTargetType = z.infer<typeof ButtonTargetTypeSchema>;

export const ButtonBaseConfigSchema = z.object({
  ...BoxStyleConfigSchema.shape,
  label: z.union([z.string().trim().min(1), InterpolatedStringSchema]),
  url: z.union([
    z.url(),
    z.string().regex(/^(\/|#)[^\s]*$/, 'Invalid URL'),
    InterpolatedStringSchema,
  ]),
  style: ButtonStyleTypeSchema.default('solid'),
  size: ResponsiveProp(ButtonSizeTypeSchema.default('md')),
  target: ButtonTargetTypeSchema.default('_self'),
});

export const ButtonConfigSchema = ButtonBaseConfigSchema;
export type ButtonConfig = z.infer<typeof ButtonConfigSchema>;

export const ButtonLeafComponentSchema = BaseLeafComponentSchema.extend({
  componentType: z.literal(LeafComponentTypeSchema.enum.BUTTON),
  config: ButtonConfigSchema,
});
export type ButtonLeafComponent = z.infer<typeof ButtonLeafComponentSchema>;

// Update Schemas

export const UpdateButtonLeafComponentSchema =
  UpdateBaseLeafComponentSchema.extend({
    componentType: z.literal(LeafComponentTypeSchema.enum.BUTTON),
    config: ButtonConfigSchema.optional(),
  });
export type UpdateButtonLeafComponent = z.infer<
  typeof UpdateButtonLeafComponentSchema
>;

// Create Schemas

export const CreateButtonLeafComponentSchema =
  CreateBaseLeafComponentSchema.extend({
    componentType: z.literal(LeafComponentTypeSchema.enum.BUTTON),
    config: ButtonConfigSchema,
  });
export type CreateButtonLeafComponent = z.infer<
  typeof CreateButtonLeafComponentSchema
>;
