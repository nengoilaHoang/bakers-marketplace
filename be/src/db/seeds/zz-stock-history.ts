import type { Knex } from 'knex';

type StockRow = {
  id: string;
  stock: number;
};

type HistoryInsertRow = {
  product_id: string;
  stock: number;
  reserved_stock: number;
  available_stock: number;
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
  currentReserved: number,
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
    const reservedStock = daysAgo === 0 ? currentReserved : 0;

    rows.push({
      product_id: productId,
      stock,
      reserved_stock: reservedStock,
      available_stock: stock - reservedStock,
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

  const reservedRows = await knex
    .raw<{ rows: Array<{ productId: string; reservedStock: number }> }>(`
      SELECT
        i.product_id,
        COALESCE(SUM(i.quantity * c.remaining_cycles), 0)::int AS reserved_stock
      FROM pre_order_items i
      JOIN pre_order_requests r ON r.id = i.pre_order_request_id
      JOIN (
        SELECT pre_order_request_id, COUNT(*)::int AS remaining_cycles
        FROM pre_order_cycles
        WHERE current_status = 'SCHEDULED'
        GROUP BY pre_order_request_id
      ) c ON c.pre_order_request_id = r.id
      WHERE i.status = 'APPROVED'
        AND r.current_status IN ('APPROVED', 'ACTIVE')
      GROUP BY i.product_id
    `)
    .then((res) => res.rows);
  const reservedById = new Map(
    reservedRows.map((r) => [r.productId, Number(r.reservedStock ?? 0)]),
  );

  const nowMs = Date.now();
  const allRows: HistoryInsertRow[] = productStocks.flatMap((row) =>
    buildProductTimeline(
      row.id,
      Number(row.stock ?? 0),
      reservedById.get(row.id) ?? 0,
      nowMs,
    ),
  );

  await knex.transaction(async (trx) => {
    await trx('product_stock_histories').del();

    const chunkSize = 200;
    for (let i = 0; i < allRows.length; i += chunkSize) {
      await trx('product_stock_histories').insert(allRows.slice(i, i + chunkSize));
    }
  });
}
