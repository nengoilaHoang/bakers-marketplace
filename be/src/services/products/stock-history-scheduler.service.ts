import type { Knex } from 'knex';
import cron, { type ScheduledTask } from 'node-cron';

import db from '#/db/index.js';

/**
 * Ensures every product in `product_stocks` has a daily snapshot in
 * `product_stock_histories` at 00:00 (Asia/Ho_Chi_Minh), even on days with no
 * sales or manual stock edits.
 */
class StockHistorySchedulerService {
  private task: ScheduledTask | null = null;
  private isRunning = false;

  public start(): void {
    if (this.task) return;

    this.task = cron.schedule(
      '0 0 * * *',
      () => {
        void this.runOnce();
      },
      { timezone: 'Asia/Ho_Chi_Minh' },
    );

    void this.runOnce();
  }

  public stop(): void {
    void this.task?.stop();
    this.task = null;
  }

  public async runOnce(): Promise<void> {
    if (this.isRunning) return;
    this.isRunning = true;

    try {
      await this.syncTodaySnapshots(db.instance);
    } catch (error) {
      console.error('Stock history scheduler failed:', error);
    } finally {
      this.isRunning = false;
    }
  }

  /** Refresh today's reserved/available snapshot for all products in a pre-order request. */
  public async refreshForRequest(
    requestId: string,
    trx: Knex.Transaction,
  ): Promise<void> {
    await this.syncTodaySnapshots(trx, requestId);
  }

  private async syncTodaySnapshots(
    conn: Knex | Knex.Transaction,
    requestId?: string,
  ): Promise<void> {
    const scopeFilter = requestId
      ? `WHERE ps.id IN (
           SELECT DISTINCT product_id
           FROM pre_order_items
           WHERE pre_order_request_id = ? AND product_id IS NOT NULL
         )`
      : '';
    const bindings = requestId ? [requestId] : [];

    await conn.raw(
      `
      INSERT INTO product_stock_histories (
        product_id, stock, reserved_stock, available_stock, delta, recorded_date, recorded_at
      )
      SELECT
        ps.id,
        ps.stock,
        COALESCE(res.reserved_stock, 0),
        ps.stock - COALESCE(res.reserved_stock, 0),
        0,
        CURRENT_DATE,
        NOW()
      FROM product_stocks ps
      LEFT JOIN (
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
      ) res ON res.product_id = ps.id
      ${scopeFilter}
      ON CONFLICT (product_id, recorded_date)
      DO UPDATE SET
        reserved_stock = EXCLUDED.reserved_stock,
        available_stock = product_stock_histories.stock - EXCLUDED.reserved_stock;
      `,
      bindings,
    );
  }
}

export default new StockHistorySchedulerService();
