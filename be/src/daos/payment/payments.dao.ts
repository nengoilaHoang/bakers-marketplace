import database from '#/db/index.js';
import {
	type CreatePaymentInput,
	DomesticCardTableSchema,
	DomesticPaymentSourceSchema,
	InternationalCardPaymentSourceSchema,
	InternationalCardTableSchema,
	type Payment,
	PaymentSchema,
	type PaymentSource,
	PaymentSourceTableSchema,
	type PaymentStatus,
	PaymentTableSchema
} from '#/models/payments/payments.model.js';
import { withTransaction } from '#/utils/with-transaction.js';
import type { Knex } from 'knex';
import z from 'zod';

export type CreatePaymentRecordInput = CreatePaymentInput & {
  paymentStatus?: PaymentStatus;
  transactionRef?: string | null;
  paidAt?: Date | null;
};

export class PaymentDao {
  private readonly tableName = 'payments';
  private readonly paymentSourcesTable = 'payment_sources';
  private readonly internationalCardsTable = 'international_card_sources';
  private readonly domesticCardsTable = 'domestic_card_sources';

  constructor(private readonly knex: Knex) {}

  public create = async (
    payload: CreatePaymentRecordInput,
    trx?: Knex.Transaction,
  ): Promise<Payment> => {
    return await withTransaction(
      async (t) => {
        let paymentSource: PaymentSource | null = null;

        if (payload.paymentSource) {
          const [sourceRow] = await t(this.paymentSourcesTable)
            .insert({})
            .returning('*');

          const baseSource = PaymentSourceTableSchema.parse(sourceRow);

          if (payload.paymentSource.type === 'INTERNATIONAL_CARD') {
            const [cardRow] = await t(this.internationalCardsTable)
              .insert({
                id: baseSource.id,
                maskedNumber: payload.paymentSource.maskedNumber,
                cardHolderName: payload.paymentSource.cardHolderName,
                network: payload.paymentSource.network,
              })
              .returning('*');

            const card = InternationalCardTableSchema.parse(cardRow);
            paymentSource = InternationalCardPaymentSourceSchema.parse({
              id: baseSource.id,
              type: 'INTERNATIONAL_CARD',
              maskedNumber: card.maskedNumber,
              cardHolderName: card.cardHolderName,
              network: card.network,
            });
          } else {
            const [cardRow] = await t(this.domesticCardsTable)
              .insert({
                id: baseSource.id,
                bankCode: payload.paymentSource.bankCode,
                bankBin: payload.paymentSource.bankBin,
              })
              .returning('*');

            const card = DomesticCardTableSchema.parse(cardRow);
            paymentSource = DomesticPaymentSourceSchema.parse({
              id: baseSource.id,
              type: payload.paymentSource.type,
              bankCode: card.bankCode,
              bankBin: card.bankBin,
            });
          }
        }

        const [paymentRow] = await t(this.tableName)
          .insert({
            orderId: payload.orderId,
            paymentMethod: payload.paymentMethod,
            paymentStatus: payload.paymentStatus ?? 'PROCESSING',
            paymentSourceId: paymentSource?.id ?? null,
            transactionRef: payload.transactionRef ?? null,
            amount: payload.amount,
            currency: payload.currency ?? 'VND',
            paidAt: payload.paidAt ?? null,
          })
          .returning('*');

        const payment = PaymentTableSchema.parse(paymentRow);

        return PaymentSchema.parse({
          ...payment,
          paymentSource,
        });
      },
      trx,
      this.knex,
    );
  };

  public getByOrderId = async (
    orderId: string,
    status?: PaymentStatus,
    trx?: Knex.Transaction,
  ): Promise<Payment | null> => {
    return await withTransaction(
      async (t) => {
        // Without a status: the order's latest payment, whatever its state
        const query = t(this.tableName).select('*').where({ orderId });
        if (status) query.where({ paymentStatus: status });
        const paymentRow = await query.orderBy('createdAt', 'desc').first();
        if (!paymentRow) return null;
        const payment = PaymentTableSchema.parse(paymentRow);
        return PaymentSchema.parse(payment);
      },
      trx,
      this.knex,
    );
  };

  public getByTransactionRef = async (
    transactionRef: string,
    trx?: Knex.Transaction,
  ): Promise<Payment | null> => {
    return await withTransaction(
      async (t) => {
        const paymentRow = await t(this.tableName)
          .select('*')
          .where({ transactionRef })
          .orderBy('createdAt', 'desc')
          .first();
        if (!paymentRow) return null;
        const payment = PaymentTableSchema.parse(paymentRow);
        return PaymentSchema.parse(payment);
      },
      trx,
      this.knex,
    );
  };

  public updateStatus = async (
    id: string,
    updates: {
      paymentStatus: PaymentStatus;
      transactionRef?: string | null;
      paidAt?: Date | null;
    },
    trx?: Knex.Transaction,
  ): Promise<Payment> => {
    return await withTransaction(
      async (t) => {
        const [paymentRow] = await t(this.tableName)
          .where({ id })
          .update({
            paymentStatus: updates.paymentStatus,
            ...(updates.transactionRef !== undefined
              ? { transactionRef: updates.transactionRef }
              : {}),
            ...(updates.paidAt !== undefined ? { paidAt: updates.paidAt } : {}),
            updatedAt: t.fn.now(),
          })
          .returning('*');

        const payment = PaymentTableSchema.parse(paymentRow);
        return PaymentSchema.parse(payment);
      },
      trx,
      this.knex,
    );
  };

  public updateStatusByOrderId = async (
    orderId: string,
    updates: {
      paymentStatus: PaymentStatus;
      transactionRef?: string | null;
      paidAt?: Date | null;
    },
    trx?: Knex.Transaction,
  ): Promise<Payment[]> => {
    return await withTransaction(
      async (t) => {
        const paymentRows = await t(this.tableName)
          .where({ orderId })
          .update({
            paymentStatus: updates.paymentStatus,
            ...(updates.transactionRef !== undefined
              ? { transactionRef: updates.transactionRef }
              : {}),
            ...(updates.paidAt !== undefined ? { paidAt: updates.paidAt } : {}),
            updatedAt: t.fn.now(),
          })
          .returning('*');

        if (!paymentRows.length) return [];
        const payments = z.array(PaymentTableSchema).parse(paymentRows);
        return z.array(PaymentSchema).parse(payments);
      },
      trx,
      this.knex,
    );
  };
}

const paymentDao = new PaymentDao(database.instance);
export default paymentDao;
