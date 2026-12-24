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
    this.task?.stop();
    this.task = null;
  }

  public async runOnce(): Promise<void> {
    if (this.isRunning) return;
    this.isRunning = true;

    try {
      await db.instance.raw(`
        INSERT INTO product_stock_histories (product_id, stock, delta, recorded_date, recorded_at)
        SELECT id, stock, 0, CURRENT_DATE, NOW()
        FROM product_stocks
        ON CONFLICT (product_id, recorded_date) DO NOTHING;
      `);
    } catch (error) {
      console.error('Stock history scheduler failed:', error);
    } finally {
      this.isRunning = false;
    }
  }
}

export default new StockHistorySchedulerService();
