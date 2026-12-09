import { z } from 'zod';

export const PayoutStatusSchema = z.enum([
  'PENDING',
  'PROCESSING',
  'COMPLETED',
  'FAILED',
]);

export const VendorWalletTableSchema = z.object({
  id: z.uuidv4().readonly(),
  vendorId: z.uuidv4().readonly(),
  balance: z.coerce.number().nonnegative(),
  pendingBalance: z.coerce.number().nonnegative(),
  totalWithdrawn: z.coerce.number().nonnegative(),
  createdAt: z.coerce.date().readonly(),
  updatedAt: z.coerce.date(),
});

export const VendorBankAccountTableSchema = z.object({
  id: z.uuidv4().readonly(),
  vendorId: z.uuidv4().readonly(),
  bankBin: z.string().trim().min(1).max(20),
  bankName: z.string().trim().min(1).max(255),
  accountNumber: z.string().trim().min(1).max(50),
  accountHolder: z.string().trim().min(1).max(255),
  isDefault: z.boolean(),
  createdAt: z.coerce.date().readonly(),
  updatedAt: z.coerce.date(),
});

export const CreateVendorBankAccountSchema = z.object({
  bankBin: z.string().trim().min(1).max(20),
  bankName: z.string().trim().min(1).max(255),
  accountNumber: z.string().trim().min(1).max(50),
  accountHolder: z.string().trim().min(1).max(255),
  isDefault: z.boolean().optional().default(false),
});

export const UpdateVendorBankAccountSchema =
  CreateVendorBankAccountSchema.partial();

export const PayoutRequestTableSchema = z.object({
  id: z.uuidv4().readonly(),
  walletId: z.uuidv4().readonly(),
  bankAccountId: z.uuidv4().readonly(),
  amount: z.coerce.number().positive(),
  currency: z.string().trim().length(3).default('VND'),
  status: PayoutStatusSchema,
  transactionRef: z.string().trim().min(1).nullable(),
  createdAt: z.coerce.date().readonly(),
  updatedAt: z.coerce.date(),
});

export const CreatePayoutRequestSchema = z.object({
  bankAccountId: z.uuidv4(),
  amount: z.number().positive(),
  currency: z.string().trim().length(3).optional().default('VND'),
});

export type PayoutStatus = z.infer<typeof PayoutStatusSchema>;
export type VendorWallet = z.infer<typeof VendorWalletTableSchema>;
export type VendorBankAccount = z.infer<typeof VendorBankAccountTableSchema>;
export type CreateVendorBankAccountInput = z.infer<
  typeof CreateVendorBankAccountSchema
>;
export type UpdateVendorBankAccountInput = z.infer<
  typeof UpdateVendorBankAccountSchema
>;
export type PayoutRequest = z.infer<typeof PayoutRequestTableSchema>;
export type CreatePayoutRequestInput = z.infer<
  typeof CreatePayoutRequestSchema
>;

/** What the vendor sees on the wallet page (zeros until the first approved order). */
export type VendorWalletView = {
  balance: number;
  pendingBalance: number;
  totalWithdrawn: number;
  currency: 'VND';
  updatedAt: Date | null;
};

// PENDING: the order is being delivered; CREDITED: completed, the money is in the balance
export const WalletEntryStatusSchema = z.enum(['PENDING', 'CREDITED']);

export const WalletEntryQuerySchema = z.object({
  status: WalletEntryStatusSchema.optional(),
  page: z.coerce.number().int().min(1).default(1),
  pageSize: z.coerce.number().int().min(1).max(50).default(10),
});

export type WalletEntryStatus = z.infer<typeof WalletEntryStatusSchema>;
export type WalletEntryQuery = z.infer<typeof WalletEntryQuerySchema>;

/** One order's share of the wallet: the vendor's approved items of that order. */
export type WalletEntry = {
  orderId: string;
  orderNumber: string;
  status: WalletEntryStatus;
  itemCount: number;
  grossAmount: number;
  commissionAmount: number;
  netAmount: number;
  fromPreOrder: boolean;
  movedAt: Date | null;
};
