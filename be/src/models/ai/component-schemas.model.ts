import { z } from 'zod';
import { ComponentCategorySchema } from '../layout-components/enums.model.js';
import { PropTypeSchema } from './enums.model.js';

export const PropDefinitionSchema = z.object({
  id: z.uuidv4().readonly(),
  key: z.string().min(1).max(255),
  dataType: PropTypeSchema,
  isRequired: z.boolean().default(false),
  defaultValue: z.string().nullable().optional(),
  enumOptions: z.array(z.string()).default([]),
  description: z.string(),
});
export type PropDefinition = z.infer<typeof PropDefinitionSchema>;

export const ComponentSchemaSchema = z.object({
  id: z.uuidv4().readonly(),
  componentCategory: ComponentCategorySchema.readonly(),
  componentType: z.string().min(1).max(100),
  displayName: z.string().min(1).max(255),
  description: z.string(),
  usageGuidelines: z.string(),
  allowedChildren: z.array(z.string()).default([]),
  props: z.array(PropDefinitionSchema).default([]),
  exampleConfigJson: z.string(),
});
export type ComponentSchema = z.infer<typeof ComponentSchemaSchema>;

// Table schemas (camelCase via Knex postProcessResponse)
export const ComponentSchemaTableSchema = ComponentSchemaSchema.omit({
  props: true,
});
export type ComponentSchemaRow = z.infer<typeof ComponentSchemaTableSchema>;

export const PropDefinitionTableSchema = PropDefinitionSchema.extend({
  componentSchemaId: z.uuidv4(),
});
export type PropDefinitionRow = z.infer<typeof PropDefinitionTableSchema>;
