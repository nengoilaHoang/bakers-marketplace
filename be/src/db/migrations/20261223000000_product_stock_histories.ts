import type { Knex } from 'knex';

export async function up(knex: Knex): Promise<void> {
  await knex.schema.createTable('product_stock_histories', (table) => {
    table.uuid('id').primary().defaultTo(knex.raw('gen_random_uuid()'));

    table
      .uuid('product_id')
      .notNullable()
      .references('id')
      .inTable('product_stocks')
      .onDelete('CASCADE');

    table.integer('stock').notNullable();
    table.integer('delta').notNullable();

    table
      .date('recorded_date')
      .notNullable()
      .defaultTo(knex.raw('CURRENT_DATE'));

    table
      .timestamp('recorded_at', { useTz: true })
      .notNullable()
      .defaultTo(knex.fn.now());

    table.unique(['product_id', 'recorded_date'], {
      indexName: 'uq_product_stock_histories_product_date',
    });

    table.index(
      ['product_id', 'recorded_date'],
      'idx_product_stock_histories_product_date',
    );
  });

  await knex.raw(`
    CREATE OR REPLACE FUNCTION record_product_stock_history()
    RETURNS trigger AS $$
    DECLARE
      v_delta integer;
    BEGIN
      IF TG_OP = 'INSERT' THEN
        v_delta := NEW.stock;
      ELSIF TG_OP = 'UPDATE' AND NEW.stock IS DISTINCT FROM OLD.stock THEN
        v_delta := NEW.stock - OLD.stock;
      ELSE
        RETURN NEW;
      END IF;

      INSERT INTO product_stock_histories (product_id, stock, delta, recorded_date, recorded_at)
      VALUES (NEW.id, NEW.stock, v_delta, CURRENT_DATE, NOW())
      ON CONFLICT (product_id, recorded_date)
      DO UPDATE SET
        stock = EXCLUDED.stock,
        delta = product_stock_histories.delta + EXCLUDED.delta,
        recorded_at = EXCLUDED.recorded_at;

      RETURN NEW;
    END;
    $$ LANGUAGE plpgsql;

    CREATE TRIGGER trg_product_stock_history
    AFTER INSERT OR UPDATE OF stock ON product_stocks
    FOR EACH ROW
    EXECUTE FUNCTION record_product_stock_history();
  `);
}

export async function down(knex: Knex): Promise<void> {
  await knex.raw(`
    DROP TRIGGER IF EXISTS trg_product_stock_history ON product_stocks;
    DROP FUNCTION IF EXISTS record_product_stock_history();
  `);

  await knex.schema.dropTableIfExists('product_stock_histories');
}
