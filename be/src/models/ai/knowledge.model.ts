import { z } from 'zod';
import { GuideTopicSchema } from './enums.model.js';

export const KnowledgeArticleSchema = z.object({
  id: z.uuidv4().readonly(),
  title: z.string().min(1).max(255),
  topic: GuideTopicSchema,
  relatedComponentTypes: z.array(z.string()).default([]),
  contentMarkdown: z.string(),
  updatedAt: z.date(),
});
export type KnowledgeArticle = z.infer<typeof KnowledgeArticleSchema>;

export const KnowledgeChunkSchema = z.object({
  id: z.uuidv4().readonly(),
  article: KnowledgeArticleSchema,
  chunkIndex: z.number().int().min(0),
  content: z.string(),
  embedding: z.array(z.number()).length(768).nullable(),
  metadata: z.record(z.string(), z.string()),
});
export type KnowledgeChunk = z.infer<typeof KnowledgeChunkSchema>;

// Table schemas (camelCase via Knex postProcessResponse)
export const KnowledgeArticleTableSchema = KnowledgeArticleSchema;
export type KnowledgeArticleRow = z.infer<typeof KnowledgeArticleTableSchema>;

export const KnowledgeChunkTableSchema = KnowledgeChunkSchema.omit({
  article: true,
}).extend({
  articleId: z.uuidv4(),
});
export type KnowledgeChunkRow = z.infer<typeof KnowledgeChunkTableSchema>;
