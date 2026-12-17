import { z } from 'zod';
import { StorefrontReleaseSchema } from '#/models/storefronts/storefront-releases.model.js';
import { StorefrontSchema } from '#/models/storefronts/storefronts.model.js';
import { UserInfoSchema } from '#/models/users/users.model.js';
import { SessionMessageSchema } from './messages.model.js';

/**
 * Abstract base schema for AI sessions.
 * Uses UserInfoSchema (omitting hashedPassword) for the user reference.
 */
export const AiSessionBaseSchema = z.object({
  id: z.uuidv4().readonly(),
  title: z.string().min(1).max(255),
  user: UserInfoSchema,
  messages: z.array(SessionMessageSchema).default([]),
  createdAt: z.date().readonly(),
  updatedAt: z.date(),
});
export type AiSessionBase = z.infer<typeof AiSessionBaseSchema>;

export const ChatSessionSchema = AiSessionBaseSchema.extend({
  storefront: StorefrontSchema,
});
export type ChatSession = z.infer<typeof ChatSessionSchema>;

export const DesignSessionSchema = AiSessionBaseSchema.extend({
  release: StorefrontReleaseSchema,
});
export type DesignSession = z.infer<typeof DesignSessionSchema>;

export const AiSessionSchema = z.union([
  ChatSessionSchema,
  DesignSessionSchema,
]);
export type AiSession = z.infer<typeof AiSessionSchema>;

// Table schemas (camelCase via Knex postProcessResponse)
export const AiSessionTableSchema = z.object({
  id: z.uuidv4().readonly(),
  title: z.string().min(1).max(255),
  userId: z.uuidv4(),
  createdAt: z.date().readonly(),
  updatedAt: z.date(),
});
export type AiSessionRow = z.infer<typeof AiSessionTableSchema>;

export const ChatSessionTableSchema = z.object({
  id: z.uuidv4().readonly(),
  storefrontId: z.uuidv4(),
});
export type ChatSessionRow = z.infer<typeof ChatSessionTableSchema>;

export const DesignSessionTableSchema = z.object({
  id: z.uuidv4().readonly(),
  releaseId: z.uuidv4(),
});
export type DesignSessionRow = z.infer<typeof DesignSessionTableSchema>;
