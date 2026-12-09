import request from '@/lib/api';

export type PaymentMethodType =
  | 'CASH'
  | 'INTERNATIONAL_CARD'
  | 'DOMESTIC_CARD'
  | 'VIETQR';

export type CreditCardNetwork = 'VISA' | 'MASTERCARD';

type BaseSavedPaymentMethod = {
  id: string;
  paymentProfileId: string;
  providerMethodId: string;
  methodType: PaymentMethodType;
  maskedNumber: string;
  cardHolderName: string;
  isDefault: boolean;
  createdAt: string;
  updatedAt: string;
};

export type SavedInternationalCard = Omit<BaseSavedPaymentMethod, 'methodType'> & {
  methodType: 'INTERNATIONAL_CARD';
  network: CreditCardNetwork;
  expiryMonth: number;
  expiryYear: number;
};

export type SavedDomesticCard = Omit<BaseSavedPaymentMethod, 'methodType'> & {
  methodType: 'DOMESTIC_CARD';
  bankCode: string;
  bankBin: string;
};

export type SavedPaymentMethod = SavedInternationalCard | SavedDomesticCard;

export type CreateSavedPaymentMethodInput = {
  methodType: 'INTERNATIONAL_CARD';
  providerMethodId: string;
  cardHolderName: string;
  isDefault?: boolean;
};

export async function getSavedPaymentMethods(
  signal?: AbortSignal,
): Promise<{ data: SavedPaymentMethod[] }> {
  return request<{ data: SavedPaymentMethod[] }>('/payments', { signal });
}

export async function createSavedPaymentMethod(
  payload: CreateSavedPaymentMethodInput,
): Promise<{ data: SavedPaymentMethod }> {
  return request<{ data: SavedPaymentMethod }>('/payments', {
    method: 'POST',
    body: JSON.stringify(payload),
  });
}

export type VnpayReturnResult = {
  isValidSignature: boolean;
  isSuccess: boolean;
  orderId: string;
  txnRef: string;
  transactionNo: string;
  amountVnd: number;
  responseCode: string;
};

export async function verifyVnpayReturn(
  query: Record<string, string | string[] | undefined>,
): Promise<{ data: VnpayReturnResult }> {
  return request<{ data: VnpayReturnResult }>(
    '/payments/vnpay/return',
    {},
    query,
  );
}

export type FxRateResponse = {
  vndPerUsd: number;
  minUsdCents: number;
};

export async function getFxRate(
  signal?: AbortSignal,
): Promise<{ data: FxRateResponse }> {
  return request<{ data: FxRateResponse }>('/payments/fx-rate', { signal });
}
