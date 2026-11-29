import database from '#/db/index.js';
import {
	CreatePaymentProfileInput,
	type PaymentProfileRow,
	PaymentProfileTableSchema,
	type PaymentProvider,
} from '#/models/payments/payment-profiles.model.js';
import type { Knex } from 'knex';
import z from 'zod';

export class PaymentProfileDao {
  private readonly tableName = 'payment_profiles';

  constructor(private readonly knex: Knex) {}

  public withTransaction = async <T>(
    action: (trx: Knex.Transaction) => Promise<T>,
    trx?: Knex.Transaction,
  ): Promise<T> => {
    // If an external transaction exists, participate in it without closing it
    if (trx) {
      return action(trx);
    }
    // Otherwise, create a managed transaction that auto-commits and auto-rollbacks
    return this.knex.transaction(action);
  };

  public createPaymentProfile = async (
    payload: CreatePaymentProfileInput & { customerId: string },
    trx?: Knex.Transaction,
  ) => {
    return await this.withTransaction(async (t) => {
      const [rawData] = await t(this.tableName)
        .insert({ ...payload })
        .returning('*');
      return PaymentProfileTableSchema.parse(rawData);
    }, trx);
  };

  public getByCustomerId = async (
    customerId: string,
    paymentProvider?: PaymentProvider,
    trx?: Knex.Transaction,
  ): Promise<PaymentProfileRow[]> => {
    return await this.withTransaction(async (t) => {
      const rawData = await t(this.tableName)
        .select('*')
        .where({ customerId })
        .modify((qb) => {
          if (paymentProvider) {
            qb.where({ paymentProvider });
          }
        });

      return rawData.length > 0
        ? z.array(PaymentProfileTableSchema).parse(rawData)
        : [];
    }, trx);
  };
}

const paymentProfileDao = new PaymentProfileDao(database.instance);
export default paymentProfileDao;
