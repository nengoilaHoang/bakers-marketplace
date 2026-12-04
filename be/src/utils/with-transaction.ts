import database from '#/db/index.js';
import type { Knex } from 'knex';

/**
 * Run `action` inside `trx` if provided, or start a managed transaction on `knex`.
 */
export async function withTransaction<T>(
  action: (trx: Knex.Transaction) => Promise<T>,
  trx?: Knex.Transaction,
  knex: Knex = database.instance,
): Promise<T> {
  if (trx) {
    return action(trx);
  }
  return knex.transaction(action);
}
