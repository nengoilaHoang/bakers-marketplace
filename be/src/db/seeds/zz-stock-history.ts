import type { Knex } from 'knex';

type StockRow = {
  id: string;
  stock: number;
};

type HistoryInsertRow = {
  product_id: string;
  stock: number;
  delta: number;
  recorded_date: string;
  recorded_at: Date;
};

function hashString(input: string): number {
  let hash = 2166136261;
  for (let i = 0; i < input.length; i += 1) {
    hash ^= input.charCodeAt(i);
    hash = Math.imul(hash, 16777619);
  }
  return hash >>> 0;
}

function createRng(seed: number): () => number {
  let state = seed || 1;
  return () => {
    state = (Math.imul(state, 1664525) + 1013904223) >>> 0;
    return state / 4294967296;
  };
}

/**
 * Generates a realistic 14-day stock timeline ending at `finalStock`.
 * Simulates daily sales dips and occasional restocks, never dropping below 0.
 */
function buildProductTimeline(
  productId: string,
  finalStock: number,
  nowMs: number,
): HistoryInsertRow[] {
  const rand = createRng(hashString(productId));
  const pointsCount = 10 + Math.floor(rand() * 5); // 10..14 daily points
  const dayMs = 24 * 60 * 60 * 1000;

  // Walk backwards from finalStock so the last point matches product_stocks.stock
  const stocks = new Array<number>(pointsCount);
  stocks[pointsCount - 1] = finalStock;

  const scale = Math.max(4, Math.round(Math.max(finalStock, 12) * 0.25));
  const restockIndexA = 2 + Math.floor(rand() * 3);
  const restockIndexB = 6 + Math.floor(rand() * 3);

  for (let i = pointsCount - 2; i >= 0; i -= 1) {
    const nextStock = stocks[i + 1];
    const wasRestockStep = i + 1 === restockIndexA || i + 1 === restockIndexB;

    if (wasRestockStep && nextStock > 5) {
      // Previous point was lower before a restock
      const restockAmount = Math.max(
        3,
        Math.round(nextStock * (0.3 + rand() * 0.35)),
      );
      stocks[i] = Math.max(0, nextStock - restockAmount);
    } else {
      // Previous point was higher before sales/usage
      const drop = 1 + Math.floor(rand() * Math.max(2, Math.round(scale * 0.6)));
      stocks[i] = nextStock + drop;
    }
  }

  const rows: HistoryInsertRow[] = [];
  for (let i = 0; i < pointsCount; i += 1) {
    const daysAgo = pointsCount - 1 - i;
    const recordedAt = new Date(nowMs - daysAgo * dayMs);
    const recordedDate = recordedAt.toISOString().slice(0, 10);
    const stock = stocks[i];
    const delta = i === 0 ? stock : stock - stocks[i - 1];

    rows.push({
      product_id: productId,
      stock,
      delta,
      recorded_date: recordedDate,
      recorded_at: recordedAt,
    });
  }

  return rows;
}

export async function seed(knex: Knex): Promise<void> {
  const hasTable = await knex.schema.hasTable('product_stock_histories');
  if (!hasTable) return;

  const productStocks = await knex<StockRow>('product_stocks').select('id', 'stock');
  if (productStocks.length === 0) return;

  const nowMs = Date.now();
  const allRows: HistoryInsertRow[] = productStocks.flatMap((row) =>
    buildProductTimeline(row.id, Number(row.stock ?? 0), nowMs),
  );

  await knex.transaction(async (trx) => {
    await trx('product_stock_histories').del();

    const chunkSize = 200;
    for (let i = 0; i < allRows.length; i += chunkSize) {
      await trx('product_stock_histories').insert(allRows.slice(i, i + chunkSize));
    }
  });
}
