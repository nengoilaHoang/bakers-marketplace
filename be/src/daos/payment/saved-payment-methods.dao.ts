import database from '#/db/index.js';
import {
	type PersistSavedPaymentMethodInput,
	SavedDomesticCardSchema,
	SavedDomesticCardTableSchema,
	SavedInternationalCardSchema,
	SavedInternationalCardTableSchema,
	type SavedPaymentMethod,
	SavedPaymentMethodSchema,
	SavedPaymentMethodTableSchema,
} from '#/models/payments/payment-profiles.model.js';
import type { Knex } from 'knex';
import z from 'zod';

export class SavedPaymentMethodDao {
  private readonly tableName = 'saved_payment_methods';
  private readonly internationalCardsTable = 'saved_international_cards';
  private readonly domesticCardsTable = 'saved_domestic_cards';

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

  public getById = async (id: string): Promise<SavedPaymentMethod | null> => {
    return await this.withTransaction(async (t) => {
      const rawData = await t(`${this.tableName} as pm`)
        .leftJoin(`${this.domesticCardsTable} as dc`, 'pm.id', 'dc.id')
        .leftJoin(`${this.internationalCardsTable} as ic`, 'pm.id', 'ic.id')
        .where('pm.id', id)
        .select('ic.*', 'dc.*', 'pm.*')
        .first();
      return rawData ? SavedPaymentMethodSchema.parse(rawData) : null;
    });
  };

  public getByCustomerId = async (
    customerId: string,
  ): Promise<SavedPaymentMethod[]> => {
    return await this.withTransaction(async (t) => {
      const rawData = await t(`${this.tableName} as pm`)
        .leftJoin(`${this.domesticCardsTable} as dc`, 'pm.id', 'dc.id')
        .leftJoin(`${this.internationalCardsTable} as ic`, 'pm.id', 'ic.id')
        .join('payment_profiles as pp', 'pp.id', 'pm.paymentProfileId')
        .where('pp.customerId', customerId)
        .select('ic.*', 'dc.*', 'pm.*');
      return rawData.length
        ? z.array(SavedPaymentMethodSchema).parse(rawData)
        : [];
    });
  };

  public createSavedPaymentMethod = async (
    paymentProfileId: string,
    payload: PersistSavedPaymentMethodInput,
    trx?: Knex.Transaction,
  ): Promise<SavedPaymentMethod> => {
    return await this.withTransaction(async (t) => {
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

      if (payload.methodType === 'INTERNATIONAL_CARD') {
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
          type: 'INTERNATIONAL_CARD',
          network: card.network,
          expiryMonth: card.expiryMonth,
          expiryYear: card.expiryYear,
        });
      }

      const [cardRow] = await t(this.domesticCardsTable)
        .insert({
          id: base.id,
          bankCode: payload.bankCode,
          bankBin: payload.bankBin,
        })
        .returning('*');

      const card = SavedDomesticCardTableSchema.parse(cardRow);
      return SavedDomesticCardSchema.parse({
        ...base,
        type: 'DOMESTIC_CARD',
        bankCode: card.bankCode,
        bankBin: card.bankBin,
      });
    }, trx);
  };
}

const savedPaymentMethodDao = new SavedPaymentMethodDao(database.instance);
export default savedPaymentMethodDao;
