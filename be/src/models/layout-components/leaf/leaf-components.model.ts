import { z } from 'zod';
import {
	ButtonLeafComponentSchema,
	CreateButtonLeafComponentSchema,
	UpdateButtonLeafComponentSchema,
} from './button-leaf-components.model.js';
import {
	CreateRichTextLeafComponentSchema,
	RichTextLeafComponentSchema,
	UpdateRichTextLeafComponentSchema,
} from './rich-text-leaf-components.model.js';

export const LeafComponentSchema = z.discriminatedUnion('componentType', [
	RichTextLeafComponentSchema,
	ButtonLeafComponentSchema,
]);

export const UpdateLeafComponentSchema = z.discriminatedUnion('componentType', [
	UpdateRichTextLeafComponentSchema,
	UpdateButtonLeafComponentSchema,
]);
export type UpdateLeafComponent = z.infer<typeof UpdateLeafComponentSchema>;

export const CreateLeafComponentSchema = z.discriminatedUnion('componentType', [
	CreateRichTextLeafComponentSchema,
	CreateButtonLeafComponentSchema,
]);
export type CreateLeafComponent = z.infer<typeof CreateLeafComponentSchema>;
