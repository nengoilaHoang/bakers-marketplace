import database from '#/db/index.js';
import {
	type PersistSavedPaymentMethodInput,
	SavedInternationalCardSchema,
	SavedInternationalCardTableSchema,
	type SavedPaymentMethod,
	SavedPaymentMethodSchema,
	SavedPaymentMethodTableSchema,
} from '#/models/payments/payment-profiles.model.js';
import { withTransaction } from '#/utils/with-transaction.js';
import type { Knex } from 'knex';
import z from 'zod';

export class SavedPaymentMethodDao {
  private readonly tableName = 'saved_payment_methods';
  private readonly internationalCardsTable = 'saved_international_cards';

  constructor(private readonly knex: Knex) {}

  public getById = async (id: string): Promise<SavedPaymentMethod | null> => {
    return await withTransaction(
      async (t) => {
        const rawData = await t(`${this.tableName} as pm`)
          .leftJoin(`${this.internationalCardsTable} as ic`, 'pm.id', 'ic.id')
          .where('pm.id', id)
          .select('ic.*', 'pm.*')
          .first();
        return rawData ? SavedPaymentMethodSchema.parse(rawData) : null;
      },
      undefined,
      this.knex,
    );
  };

  public getByCustomerId = async (
    customerId: string,
  ): Promise<SavedPaymentMethod[]> => {
    return await withTransaction(
      async (t) => {
        const rawData = await t(`${this.tableName} as pm`)
          .leftJoin(`${this.internationalCardsTable} as ic`, 'pm.id', 'ic.id')
          .join('payment_profiles as pp', 'pp.id', 'pm.paymentProfileId')
          .where('pp.customerId', customerId)
          .select('ic.*', 'pm.*');
        return rawData.length
          ? z.array(SavedPaymentMethodSchema).parse(rawData)
          : [];
      },
      undefined,
      this.knex,
    );
  };

  public createSavedPaymentMethod = async (
    paymentProfileId: string,
    payload: PersistSavedPaymentMethodInput,
    trx?: Knex.Transaction,
  ): Promise<SavedPaymentMethod> => {
    return await withTransaction(async (t) => {
      if (payload.isDefault) {
        await t(this.tableName)
          .where({ paymentProfileId, isDefault: true })
          .update({ isDefault: false });
      }

      const [baseRow] = await t(this.tableName)
        .insert({
          paymentProfileId,
          providerMethodId: payload.providerMethodId,
          methodType: payload.methodType,
          maskedNumber: payload.maskedNumber,
          cardHolderName: payload.cardHolderName,
          isDefault: payload.isDefault ?? false,
        })
        .returning('*');

      const base = SavedPaymentMethodTableSchema.parse(baseRow);

      const [cardRow] = await t(this.internationalCardsTable)
        .insert({
          id: base.id,
          network: payload.network,
          expiryMonth: payload.expiryMonth,
          expiryYear: payload.expiryYear,
        })
        .returning('*');

      const card = SavedInternationalCardTableSchema.parse(cardRow);
      return SavedInternationalCardSchema.parse({
        ...base,
        methodType: 'INTERNATIONAL_CARD',
        network: card.network,
        expiryMonth: card.expiryMonth,
        expiryYear: card.expiryYear,
      });
    }, trx, this.knex);
  };

  /** The card if it belongs to this customer (through their payment profile), else null. */
  public getOwned = async (
    id: string,
    customerId: string,
    trx: Knex.Transaction,
  ): Promise<SavedPaymentMethod | null> => {
    const rawData = await trx(`${this.tableName} as pm`)
      .leftJoin(`${this.internationalCardsTable} as ic`, 'pm.id', 'ic.id')
      .join('payment_profiles as pp', 'pp.id', 'pm.paymentProfileId')
      .where({ 'pm.id': id, 'pp.customerId': customerId })
      .select('ic.*', 'pm.*')
      .forUpdate('pm')
      .first();
    return rawData ? SavedPaymentMethodSchema.parse(rawData) : null;
  };

  /**
   * Pre-order requests still to be charged (PENDING, APPROVED or ACTIVE) whose cycles are paid
   * with this card.
   */
  public listActivePreOrdersUsing = async (
    id: string,
    trx: Knex.Transaction,
  ): Promise<{ id: string; currentStatus: string; startDate: Date }[]> => {
    return trx('pre_order_requests')
      .where('defaultPaymentMethod', id)
      .whereIn('currentStatus', ACTIVE_PRE_ORDER_STATUSES)
      .select('id', 'currentStatus', 'startDate')
      .orderBy('startDate');
  };

  public movePreOrders = async (
    preOrderIds: string[],
    toMethodId: string,
    trx: Knex.Transaction,
  ): Promise<void> => {
    if (preOrderIds.length === 0) return;
    await trx('pre_order_requests')
      .whereIn('id', preOrderIds)
      .update({ defaultPaymentMethod: toMethodId, updatedAt: trx.fn.now() });
  };

  public setDefault = async (
    id: string,
    trx: Knex.Transaction,
  ): Promise<void> => {
    await trx(this.tableName).where('id', id).update({ isDefault: true, updatedAt: trx.fn.now() });
  };

  /** saved_international_cards goes with it (ON DELETE CASCADE). */
  public deleteById = async (id: string, trx: Knex.Transaction): Promise<void> => {
    await trx(this.tableName).where('id', id).del();
  };
}

// Pre-orders that still have cycles to charge
const ACTIVE_PRE_ORDER_STATUSES = ['PENDING', 'APPROVED', 'ACTIVE'];

const savedPaymentMethodDao = new SavedPaymentMethodDao(database.instance);
export default savedPaymentMethodDao;
