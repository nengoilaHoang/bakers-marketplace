import { z } from 'zod';

export const PaymentMethodSchema = z.enum([
  'CASH',
  'INTERNATIONAL_CARD',
  'DOMESTIC_CARD',
  'VIETQR',
]);

export type PaymentMethod = z.infer<typeof PaymentMethodSchema>;

export const CreditCardNetworkSchema = z.enum(['VISA', 'MASTERCARD']);

export const PaymentStatusSchema = z.enum([
  'PROCESSING',
  'SUCCESSFUL',
  'FAILED',
  'REFUNDED',
]);

export const PaymentSourceTableSchema = z.object({
  id: z.uuidv4().readonly(),
  maskedNumber: z.string().trim().min(1).max(50),
  cardHolderName: z.string().trim().min(1).max(255),
  createdAt: z.coerce.date().readonly(),
  updatedAt: z.coerce.date(),
});

export const InternationalCardTableSchema = z.object({
  id: z.uuidv4().readonly(),
  network: CreditCardNetworkSchema,
});

export const DomesticCardTableSchema = z.object({
  id: z.uuidv4().readonly(),
  bankCode: z.string().trim().min(1).max(50),
  bankBin: z.string().trim().min(1).max(20),
});

export const InternationalCardSchema = PaymentSourceTableSchema.extend({
  type: z.literal('INTERNATIONAL_CARD'),
  network: CreditCardNetworkSchema,
});

export const DomesticCardSchema = PaymentSourceTableSchema.extend({
  type: z.literal('DOMESTIC_CARD'),
  bankCode: z.string().trim().min(1).max(50),
  bankBin: z.string().trim().min(1).max(20),
});

export const PaymentSourceSchema = z.discriminatedUnion('type', [
  InternationalCardSchema,
  DomesticCardSchema,
]);

export const PaymentTableSchema = z.object({
  id: z.uuidv4().readonly(),
  orderId: z.uuidv4().readonly(),
  paymentMethod: PaymentMethodSchema,
  paymentStatus: PaymentStatusSchema,
  paymentSourceId: z.uuidv4().nullable(),
  transactionRef: z.string().trim().min(1).nullable(),
  amount: z.coerce.number().positive(),
  currency: z.string().trim().length(3).default('VND'),
  paidAt: z.coerce.date().nullable(),
  createdAt: z.coerce.date().readonly(),
  updatedAt: z.coerce.date(),
});

export const CreatePaymentSchema = z.object({
  orderId: z.uuidv4(),
  paymentMethod: PaymentMethodSchema,
  amount: z.number().positive(),
  currency: z.string().trim().length(3).optional().default('VND'),
  paymentSource: z
    .discriminatedUnion('type', [
      z.object({
        type: z.literal('INTERNATIONAL_CARD'),
        maskedNumber: z.string().trim().min(1).max(50),
        cardHolderName: z.string().trim().min(1).max(255),
        network: CreditCardNetworkSchema,
      }),
      z.object({
        type: z.literal('DOMESTIC_CARD'),
        maskedNumber: z.string().trim().min(1).max(50),
        cardHolderName: z.string().trim().min(1).max(255),
        bankCode: z.string().trim().min(1).max(50),
        bankBin: z.string().trim().min(1).max(20),
      }),
    ])
    .optional(),
});

export const PaymentSchema = PaymentTableSchema.extend({
  paymentSource: PaymentSourceSchema.nullable().optional(),
});

export type CreditCardNetwork = z.infer<typeof CreditCardNetworkSchema>;
export type PaymentStatus = z.infer<typeof PaymentStatusSchema>;
export type PaymentSourceRow = z.infer<typeof PaymentSourceTableSchema>;
export type InternationalCardRow = z.infer<typeof InternationalCardTableSchema>;
export type DomesticCardRow = z.infer<typeof DomesticCardTableSchema>;
export type InternationalCard = z.infer<typeof InternationalCardSchema>;
export type DomesticCard = z.infer<typeof DomesticCardSchema>;
export type PaymentSource = z.infer<typeof PaymentSourceSchema>;
export type PaymentRow = z.infer<typeof PaymentTableSchema>;
export type CreatePaymentInput = z.infer<typeof CreatePaymentSchema>;
export type Payment = z.infer<typeof PaymentSchema>;
