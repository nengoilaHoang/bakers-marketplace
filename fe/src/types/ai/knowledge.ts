import type { GuideTopic } from './enums';

export type KnowledgeArticle = {
  readonly id: string;
  title: string;
  topic: GuideTopic;
  relatedComponentTypes: string[];
  contentMarkdown: string;
  updatedAt: Date;
};

export type KnowledgeChunk = {
  readonly id: string;
  article: KnowledgeArticle;
  chunkIndex: number;
  content: string;
  embedding: number[];
  metadata: Record<string, string>;
};
