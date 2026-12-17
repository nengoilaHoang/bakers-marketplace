import { z } from 'zod';
import { MessageSenderSchema } from './enums.model.js';
import { StorefrontPatchSchema } from './patches.model.js';

export const AiHistoryMessageSchema = z.object({
  sender: MessageSenderSchema,
  content: z.string().default(''),
  toolCalls: z.json().nullable().optional(),
  toolCallId: z.string().nullable().optional(),
  toolName: z.string().nullable().optional(),
  toolResult: z.json().nullable().optional(),
});

export const AiChatRequestSchema = z.union([
  z.object({
    releaseId: z.uuidv4(),
    messages: z.array(AiHistoryMessageSchema).min(1),
    context: z.record(z.string(), z.json()).default({}),
  }),
  z.object({
    sessionId: z.uuidv4(),
    messages: z.array(AiHistoryMessageSchema).min(1),
    context: z.record(z.string(), z.json()).default({}),
  }),
]);

export const VendorChatRequestSchema = z.object({
  storefrontId: z.uuidv4().optional(),
  sessionId: z.uuidv4().optional(),
  messages: z.array(AiHistoryMessageSchema).min(1),
});

export const GeneratedMessageSchema = z.object({
  sender: z.enum(['TOOL', 'ASSISTANT']),
  content: z.string().default(''),
  isInternal: z.boolean().default(false),
  toolCalls: z.json().nullable().optional(),
  toolCallId: z.string().nullable().optional(),
  toolName: z.string().nullable().optional(),
  toolResult: z.json().nullable().optional(),
  proposedPatch: StorefrontPatchSchema.nullable().optional(),
});

export const AiChatResponseSchema = z.object({
  messages: z.array(GeneratedMessageSchema),
});

export const UpdateAiSessionTitleSchema = z.object({
  title: z.string().trim().min(1).max(255),
});

export const AiEmbedRequestSchema = z.object({
  texts: z.array(z.string().min(1)).min(1),
});

export const AiEmbedResponseSchema = z.object({
  embeddings: z.array(z.array(z.number())),
});

export type UpdateAiSessionTitle = z.infer<typeof UpdateAiSessionTitleSchema>;
export type AiChatRequest = z.infer<typeof AiChatRequestSchema>;
export type VendorChatRequest = z.infer<typeof VendorChatRequestSchema>;
export type AiChatResponse = z.infer<typeof AiChatResponseSchema>;
export type AiEmbedRequest = z.infer<typeof AiEmbedRequestSchema>;
export type AiEmbedResponse = z.infer<typeof AiEmbedResponseSchema>;
