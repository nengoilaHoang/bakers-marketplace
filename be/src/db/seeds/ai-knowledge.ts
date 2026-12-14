import aiService from '#/services/ai/ai.service.js';
import type { Knex } from 'knex';
import {
	COMPONENT_SCHEMAS,
	KNOWLEDGE_ARTICLES,
} from '../seed-data/ai-knowledge.js';
import { loadVendorKnowledgeArticles } from '../seed-data/vendor-knowledge.js';

function toVectorLiteral(vec: number[]): string {
  return `[${vec.join(',')}]`;
}

async function fetchEmbeddings(texts: string[]): Promise<number[][] | null> {
  try {
    const body = await aiService.embed({ texts });
    if (
      !Array.isArray(body.embeddings) ||
      body.embeddings.length !== texts.length
    ) {
      console.warn('[ai-knowledge seed] Unexpected /embed response shape.');
      return null;
    }

    return body.embeddings;
  } catch (err) {
    console.warn('[ai-knowledge seed] Could not generate embeddings:', err);
    return null;
  }
}

export async function seed(knex: Knex): Promise<void> {
  const schemaTexts = COMPONENT_SCHEMAS.map(
    (s) =>
      `${s.componentCategory} ${s.typeKey} ${s.displayName}\n${s.description}\n${s.usageGuidelines}\nProps: ${s.props.map((p) => `${p.key} (${p.dataType}): ${p.description}`).join('; ')}`,
  );

  const combinedArticles = [
    ...KNOWLEDGE_ARTICLES,
    ...loadVendorKnowledgeArticles(),
  ];

  const allChunks = combinedArticles.flatMap((article) =>
    article.chunks.map((chunk, chunkIndex) => ({
      articleTitle: article.title,
      topic: article.topic,
      relatedComponentTypes: article.relatedComponentTypes,
      chunkIndex,
      ...chunk,
    })),
  );

  const chunkTexts = allChunks.map(
    (c) => `${c.topic} | ${c.articleTitle}\n${c.content}`,
  );

  const [schemaEmbeddings, chunkEmbeddings] = await Promise.all([
    fetchEmbeddings(schemaTexts),
    fetchEmbeddings(chunkTexts),
  ]);

  if (!schemaEmbeddings || !chunkEmbeddings) {
    console.warn(
      '[ai-knowledge seed] Embeddings were not generated. Check AI_SERVICE_URL and GOOGLE_API_KEY/AI_SERVICE_SECRET, then re-run this seed.',
    );
  }

  await knex.transaction(async (trx) => {
    // 1. Component schemas & prop definitions
    for (let i = 0; i < COMPONENT_SCHEMAS.length; i++) {
      const schema = COMPONENT_SCHEMAS[i];
      const embeddingVec = schemaEmbeddings?.[i];

      const existing = await trx('component_schemas')
        .where({ componentType: schema.typeKey })
        .first('id');

      const record: Record<string, unknown> = {
        componentCategory: schema.componentCategory,
        componentType: schema.typeKey,
        displayName: schema.displayName,
        description: schema.description,
        usageGuidelines: schema.usageGuidelines,
        allowedChildren: schema.allowedChildren,
        exampleConfigJson: schema.exampleConfigJson,
      };

      if (embeddingVec) {
        record.embedding = trx.raw('?::vector', [
          toVectorLiteral(embeddingVec),
        ]);
      }

      let schemaId: string;
      if (existing) {
        schemaId = existing.id;
        await trx('component_schemas').where({ id: schemaId }).update(record);
        await trx('prop_definitions')
          .where({ componentSchemaId: schemaId })
          .del();
      } else {
        const [inserted] = await trx('component_schemas')
          .insert(record)
          .returning('id');
        schemaId = inserted.id;
      }

      if (schema.props.length > 0) {
        await trx('prop_definitions').insert(
          schema.props.map((prop) => ({
            componentSchemaId: schemaId,
            key: prop.key,
            dataType: prop.dataType,
            isRequired: prop.isRequired,
            defaultValue: prop.defaultValue,
            enumOptions: prop.enumOptions,
            description: prop.description,
          })),
        );
      }
    }

    // 2. Knowledge articles & chunks
    let chunkCursor = 0;
    for (const article of combinedArticles) {
      const existing = await trx('knowledge_articles')
        .where({ title: article.title })
        .first('id');

      let articleId: string;
      if (existing) {
        articleId = existing.id;
        await trx('knowledge_articles').where({ id: articleId }).update({
          topic: article.topic,
          relatedComponentTypes: article.relatedComponentTypes,
          contentMarkdown: article.contentMarkdown,
          updatedAt: trx.fn.now(),
        });
        await trx('knowledge_chunks').where({ articleId }).del();
      } else {
        const [inserted] = await trx('knowledge_articles')
          .insert({
            title: article.title,
            topic: article.topic,
            relatedComponentTypes: article.relatedComponentTypes,
            contentMarkdown: article.contentMarkdown,
          })
          .returning('id');
        articleId = inserted.id;
      }

      for (let j = 0; j < article.chunks.length; j++) {
        const chunk = article.chunks[j];
        const embeddingVec = chunkEmbeddings?.[chunkCursor++];

        const chunkRecord: Record<string, unknown> = {
          articleId,
          chunkIndex: j,
          content: chunk.content,
          metadata: JSON.stringify(chunk.metadata),
        };

        if (embeddingVec) {
          chunkRecord.embedding = trx.raw('?::vector', [
            toVectorLiteral(embeddingVec),
          ]);
        }

        await trx('knowledge_chunks').insert(chunkRecord);
      }
    }
  });

  console.log(
    `[ai-knowledge seed] Seeded ${COMPONENT_SCHEMAS.length} component schemas and ${combinedArticles.length} knowledge articles (${allChunks.length} chunks).`,
  );
}
