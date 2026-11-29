import { z } from 'zod';

import {
	CreditCardNetworkSchema
} from '#/models/payments/payments.model.js';

export const PaymentProviderSchema = z.enum(['STRIPE', 'VNPAY']);
export const SavedPaymentMethodTypeSchema = z.enum([
  'INTERNATIONAL_CARD',
  'DOMESTIC_CARD',
]);

export const SavedPaymentMethodTableSchema = z.object({
  id: z.uuidv4().readonly(),
  paymentProfileId: z.uuidv4().readonly(),
  providerMethodId: z.string().trim().min(1).max(255),
  methodType: SavedPaymentMethodTypeSchema,
  maskedNumber: z.string().trim().min(1).max(50),
  cardHolderName: z.string().trim().min(1).max(255),
  isDefault: z.boolean(),
  createdAt: z.coerce.date().readonly(),
  updatedAt: z.coerce.date(),
});

export const SavedInternationalCardTableSchema = z.object({
  id: z.uuidv4().readonly(),
  network: CreditCardNetworkSchema,
  expiryMonth: z.number().int().min(1).max(12),
  expiryYear: z.number().int().min(2000).max(2100),
});

export const SavedDomesticCardTableSchema = z.object({
  id: z.uuidv4().readonly(),
  bankCode: z.string().trim().min(1).max(50),
  bankBin: z.string().trim().min(1).max(20),
});

export const SavedInternationalCardSchema =
  SavedPaymentMethodTableSchema.extend({
    methodType: z.literal('INTERNATIONAL_CARD'),
    network: CreditCardNetworkSchema,
    expiryMonth: z.number().int().min(1).max(12),
    expiryYear: z.number().int().min(2000).max(2100),
  });

export const SavedDomesticCardSchema = SavedPaymentMethodTableSchema.extend({
  methodType: z.literal('DOMESTIC_CARD'),
  bankCode: z.string().trim().min(1).max(50),
  bankBin: z.string().trim().min(1).max(20),
});

export const SavedPaymentMethodSchema = z.discriminatedUnion('methodType', [
  SavedInternationalCardSchema,
  SavedDomesticCardSchema,
]);

export const CreateSavedPaymentMethodSchema = z.discriminatedUnion(
  'methodType',
  [
    z.object({
      methodType: z.literal('INTERNATIONAL_CARD'),
      providerMethodId: z
        .string()
        .trim()
        .startsWith('pm_', 'Invalid Stripe payment method ID')
        .max(255),
      cardHolderName: z.string().trim().min(1).max(255),
      isDefault: z.boolean().optional().default(false),
    }),
    z.object({
      methodType: z.literal('DOMESTIC_CARD'),
      providerMethodId: z.string().trim().min(1).max(255),
      maskedNumber: z.string().trim().min(1).max(50),
      cardHolderName: z.string().trim().min(1).max(255),
      isDefault: z.boolean().optional().default(false),
      bankCode: z.string().trim().min(1).max(50),
      bankBin: z.string().trim().min(1).max(20),
    }),
  ],
);

export const PersistSavedPaymentMethodSchema = z.discriminatedUnion(
  'methodType',
  [
    z.object({
      providerMethodId: z.string().trim().min(1).max(255),
      methodType: z.literal('INTERNATIONAL_CARD'),
      maskedNumber: z.string().trim().min(1).max(50),
      cardHolderName: z.string().trim().min(1).max(255),
      isDefault: z.boolean().optional().default(false),
      network: CreditCardNetworkSchema,
      expiryMonth: z.number().int().min(1).max(12),
      expiryYear: z.number().int().min(2000).max(2100),
    }),
    z.object({
      methodType: z.literal('DOMESTIC_CARD'),
      providerMethodId: z.string().trim().min(1).max(255),
      maskedNumber: z.string().trim().min(1).max(50),
      cardHolderName: z.string().trim().min(1).max(255),
      isDefault: z.boolean().optional().default(false),
      bankCode: z.string().trim().min(1).max(50),
      bankBin: z.string().trim().min(1).max(20),
    }),
  ],
);

export const PaymentProfileTableSchema = z.object({
  id: z.uuidv4().readonly(),
  customerId: z.uuidv4().readonly(),
  paymentProvider: PaymentProviderSchema,
  providerCustomerId: z.string().trim().min(1).max(255),
  createdAt: z.coerce.date().readonly(),
  updatedAt: z.coerce.date(),
});

export const PaymentProfileSchema = PaymentProfileTableSchema.extend({
  savedPaymentMethods: z.array(SavedPaymentMethodSchema).optional(),
});

export const CreatePaymentProfileSchema = z.object({
  paymentProvider: PaymentProviderSchema,
  providerCustomerId: z.string().trim().min(1).max(255),
});

export type PaymentProvider = z.infer<typeof PaymentProviderSchema>;
export type SavedPaymentMethodRow = z.infer<
  typeof SavedPaymentMethodTableSchema
>;
export type SavedInternationalCardRow = z.infer<
  typeof SavedInternationalCardTableSchema
>;
export type SavedDomesticCardRow = z.infer<typeof SavedDomesticCardTableSchema>;
export type SavedInternationalCard = z.infer<
  typeof SavedInternationalCardSchema
>;
export type SavedDomesticCard = z.infer<typeof SavedDomesticCardSchema>;
export type SavedPaymentMethod = z.infer<typeof SavedPaymentMethodSchema>;
export type CreateSavedPaymentMethodInput = z.infer<
  typeof CreateSavedPaymentMethodSchema
>;
export type PersistSavedPaymentMethodInput = z.infer<
  typeof PersistSavedPaymentMethodSchema
>;
export type PaymentProfileRow = z.infer<typeof PaymentProfileTableSchema>;
export type PaymentProfile = z.infer<typeof PaymentProfileSchema>;
export type CreatePaymentProfileInput = z.infer<
  typeof CreatePaymentProfileSchema
>;
