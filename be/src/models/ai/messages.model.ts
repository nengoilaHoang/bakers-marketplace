import { z } from 'zod';
import { MessageSenderSchema } from './enums.model.js';

export const SessionMessageSchema = z.object({
  id: z.uuidv4().readonly(),
  sessionId: z.uuidv4().readonly(),
  sender: MessageSenderSchema,
  content: z.string(),
  createdAt: z.date().readonly(),
});
export type SessionMessage = z.infer<typeof SessionMessageSchema>;

export const UserMessageSchema = SessionMessageSchema.extend({
  sender: z.literal('USER'),
  content: z.string().min(1),
});
export type UserMessage = z.infer<typeof UserMessageSchema>;

export const AiMessageSchema = SessionMessageSchema.extend({
  sender: z.enum(['ASSISTANT', 'TOOL']),
  content: z.string().default(''),
  isInternal: z.boolean().default(false),
  toolCalls: z.json().nullable().optional(),
  toolCallId: z.string().nullable().optional(),
  toolName: z.string().nullable().optional(),
  toolResult: z.json().nullable().optional(),
  proposedPatch: z.json().nullable().optional(),
  isAccepted: z.boolean().default(true),
});
export type AiMessage = z.infer<typeof AiMessageSchema>;

export const AnySessionMessageSchema = z.discriminatedUnion('sender', [
  UserMessageSchema,
  AiMessageSchema,
]);
export type AnySessionMessage = z.infer<typeof AnySessionMessageSchema>;

// Table schemas (camelCase via Knex postProcessResponse)
export const SessionMessageTableSchema = SessionMessageSchema;
export type SessionMessageRow = z.infer<typeof SessionMessageTableSchema>;

export const UserMessageTableSchema = z.object({
  id: z.uuidv4().readonly(),
});
export type UserMessageRow = z.infer<typeof UserMessageTableSchema>;

export const AiMessageTableSchema = z.object({
  id: z.uuidv4().readonly(),
  isInternal: z.boolean().default(false),
  toolCalls: z.json().nullable(),
  toolCallId: z.string().max(255).nullable(),
  toolName: z.string().max(255).nullable(),
  toolResult: z.json().nullable(),
  proposedPatch: z.json().nullable(),
  isAccepted: z.boolean().default(true),
});
export type AiMessageRow = z.infer<typeof AiMessageTableSchema>;
