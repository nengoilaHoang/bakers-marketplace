import aiService from '#/services/ai/ai.service.js';
import type { Knex } from 'knex';

export function toVectorLiteral(vec: number[]): string {
  return `[${vec.join(',')}]`;
}

/**
 * Generates embeddings in batches via `aiService.embed`, returning `null` entries
 * if the AI/Ollama service is unavailable so database seeding never fails.
 */
export async function fetchSeedEmbeddings(
  texts: string[],
  batchSize = 50,
): Promise<Array<number[] | null>> {
  if (texts.length === 0) return [];

  const results: Array<number[] | null> = new Array(texts.length).fill(null);

  for (let start = 0; start < texts.length; start += batchSize) {
    const chunk = texts.slice(start, start + batchSize);
    try {
      const body = await aiService.embed({ texts: chunk });
      if (
        !Array.isArray(body.embeddings) ||
        body.embeddings.length !== chunk.length
      ) {
        console.warn('[seed] Unexpected /embed response shape.');
        continue;
      }
      for (let i = 0; i < chunk.length; i += 1) {
        results[start + i] = body.embeddings[i] ?? null;
      }
    } catch (err) {
      console.warn('[seed] Could not generate product embeddings:', err);
      break;
    }
  }

  return results;
}

export function productEmbeddingValue(
  trx: Knex.Transaction,
  embedding: number[] | null | undefined,
) {
  return embedding
    ? trx.raw('?::vector', [toVectorLiteral(embedding)])
    : null;
}
