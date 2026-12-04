import type { Knex } from 'knex';

/**
 * Keeps `vendor_wallets` in step with the orders, by a trigger on `orders.current_status`.
 *
 * A vendor's money for an order is the `vendor_net_amount` (gross minus the platform commission) of
 * its APPROVED items. It counts in:
 *   - `pending_balance` while the order is APPROVED (being delivered),
 *   - `balance` once the order is COMPLETED,
 * and nowhere for any other status (pending, declined, expired, cancelled, refunded). Cash on
 * delivery orders count like the others.
 *
 * Each status change adds the difference between the new and the old status's share, so money
 * already counted stays in the wallet even if a product is deleted later. The trigger is deferred to
 * the end of the transaction, when the items carry their final status and amounts.
 * `total_withdrawn` is left for payouts (not built yet).
 */
export async function up(knex: Knex): Promise<void> {
  await knex.raw(`
    CREATE FUNCTION vendor_wallet_sync() RETURNS trigger LANGUAGE plpgsql AS $$
    DECLARE
      old_status text := CASE WHEN TG_OP = 'UPDATE' THEN OLD.current_status::text ELSE '' END;
      new_status text := NEW.current_status::text;
      pending_share int := (new_status = 'APPROVED')::int - (old_status = 'APPROVED')::int;
      balance_share int := (new_status = 'COMPLETED')::int - (old_status = 'COMPLETED')::int;
      share record;
    BEGIN
      IF pending_share = 0 AND balance_share = 0 THEN
        RETURN NULL;
      END IF;

      FOR share IN
        SELECT p.vendor_id, sum(oi.vendor_net_amount) AS amount
        FROM order_items oi
        JOIN products p ON p.id = oi.product_id
        WHERE oi.order_id = NEW.id AND oi.status = 'APPROVED'
        GROUP BY p.vendor_id
      LOOP
        INSERT INTO vendor_wallets (vendor_id) VALUES (share.vendor_id)
        ON CONFLICT (vendor_id) DO NOTHING;

        UPDATE vendor_wallets SET
          pending_balance = GREATEST(pending_balance + share.amount * pending_share, 0),
          balance = GREATEST(balance + share.amount * balance_share, 0),
          updated_at = now()
        WHERE vendor_id = share.vendor_id;
      END LOOP;

      RETURN NULL;
    END $$;
  `);

  await knex.raw(`
    CREATE CONSTRAINT TRIGGER vendor_wallet_sync
    AFTER INSERT OR UPDATE OF current_status ON orders
    DEFERRABLE INITIALLY DEFERRED
    FOR EACH ROW EXECUTE FUNCTION vendor_wallet_sync();
  `);

  // Bring every vendor's wallet up to date with the orders placed so far
  await knex.raw(`
    INSERT INTO vendor_wallets AS w (vendor_id, pending_balance, balance)
    SELECT v.id,
           coalesce(sum(oi.vendor_net_amount) FILTER (WHERE o.current_status = 'APPROVED'), 0),
           coalesce(sum(oi.vendor_net_amount) FILTER (WHERE o.current_status = 'COMPLETED'), 0)
    FROM vendors v
    LEFT JOIN products p ON p.vendor_id = v.id
    LEFT JOIN order_items oi ON oi.product_id = p.id AND oi.status = 'APPROVED'
    LEFT JOIN orders o ON o.id = oi.order_id
    GROUP BY v.id
    ON CONFLICT (vendor_id) DO UPDATE SET
      pending_balance = EXCLUDED.pending_balance,
      balance = GREATEST(EXCLUDED.balance - w.total_withdrawn, 0),
      updated_at = now();
  `);
}

export async function down(knex: Knex): Promise<void> {
  await knex.raw('DROP TRIGGER IF EXISTS vendor_wallet_sync ON orders');
  await knex.raw('DROP FUNCTION IF EXISTS vendor_wallet_sync()');
}
