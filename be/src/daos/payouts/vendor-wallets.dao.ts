import database from '#/db/index.js';
import {
	type VendorWallet,
	VendorWalletTableSchema,
} from '#/models/payouts/payouts.model.js';
import { ConflictError } from '#/utils/http-errors.js';
import type { Knex } from 'knex';

export class VendorWalletDao {
  private readonly tableName = 'vendor_wallets';

  constructor(private readonly knex: Knex) {}

  public withTransaction = async <T>(
    action: (trx: Knex.Transaction) => Promise<T>,
    trx?: Knex.Transaction,
  ): Promise<T> => {
    if (trx) {
      return action(trx);
    }
    return this.knex.transaction(action);
  };

  public getByVendorId = async (
    vendorId: string,
    trx?: Knex.Transaction,
  ): Promise<VendorWallet | null> => {
    const qb = trx ?? this.knex;
    const row = await qb(this.tableName).where({ vendorId }).first();
    return row ? VendorWalletTableSchema.parse(row) : null;
  };

  public ensureWallet = async (
    vendorId: string,
    trx?: Knex.Transaction,
  ): Promise<VendorWallet> => {
    return this.withTransaction(async (t) => {
      await t(this.tableName)
        .insert({ vendorId })
        .onConflict('vendor_id')
        .ignore();

      const wallet = await this.getByVendorId(vendorId, t);
      if (!wallet) {
        throw new Error(`Failed to initialize wallet for vendor ${vendorId}`);
      }
      return wallet;
    }, trx);
  };

  public addPendingBalance = async (
    vendorId: string,
    amount: number,
    trx?: Knex.Transaction,
  ): Promise<VendorWallet> => {
    return this.withTransaction(async (t) => {
      const [updated] = await t(this.tableName)
        .where({ vendorId })
        .increment('pendingBalance', amount)
        .update({ updatedAt: t.fn.now() })
        .returning('*');

      return VendorWalletTableSchema.parse(updated);
    }, trx);
  };

  public confirmPendingBalance = async (
    vendorId: string,
    amount: number,
    trx?: Knex.Transaction,
  ): Promise<VendorWallet> => {
    return this.withTransaction(async (t) => {
      const row = await t(this.tableName)
        .where({ vendorId })
        .forUpdate()
        .first();
      if (!row) {
        throw new Error(`Wallet not found for vendor ${vendorId}`);
      }

      const wallet = VendorWalletTableSchema.parse(row);
      if (wallet.pendingBalance < amount) {
        throw new ConflictError('Insufficient pending balance.');
      }

      const [updated] = await t(this.tableName)
        .where({ vendorId })
        .decrement('pendingBalance', amount)
        .increment('balance', amount)
        .update({ updatedAt: t.fn.now() })
        .returning('*');

      return VendorWalletTableSchema.parse(updated);
    }, trx);
  };
}

const vendorWalletDao = new VendorWalletDao(database.instance);
export default vendorWalletDao;
