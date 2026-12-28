import request from '@/lib/api';

export type PaymentMethodType =
  | 'CASH'
  | 'INTERNATIONAL_CARD'
  | 'ATM'
  | 'QR_CODE';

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

export type SavedPaymentMethod = SavedInternationalCard;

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

export async function getOrderPaymentClientSecret(
  orderId: string,
  signal?: AbortSignal,
): Promise<{ data: { clientSecret: string | null; requiresAction: boolean } }> {
  return request<{
    data: { clientSecret: string | null; requiresAction: boolean };
  }>(`/payments/orders/${orderId}/client-secret`, { signal });
}

export async function createCardSetupIntent(): Promise<{
  data: { clientSecret: string };
}> {
  return request<{ data: { clientSecret: string } }>('/payments/setup-intent', {
    method: 'POST',
  });
}

export async function createSavedPaymentMethod(
  payload: CreateSavedPaymentMethodInput,
): Promise<{ data: SavedPaymentMethod }> {
  return request<{ data: SavedPaymentMethod }>('/payments', {
    method: 'POST',
    body: JSON.stringify(payload),
  });
}

// Gỡ thẻ: các đơn định kỳ đang trả bằng thẻ này sẽ chuyển sang `replacement`.
// blocked = có đơn định kỳ dùng thẻ mà không còn thẻ nào khác để chuyển sang (BE trả 409 CARD_IN_USE khi xoá).
export type CardRemovalPlan = {
  preOrders: { id: string; currentStatus: string; startDate: string }[];
  replacement: { id: string; maskedNumber: string } | null;
  blocked: boolean;
};

export async function getCardRemovalPlan(
  id: string,
  signal?: AbortSignal,
): Promise<{ data: CardRemovalPlan }> {
  return request<{ data: CardRemovalPlan }>(`/payments/${id}/removal-plan`, { signal });
}

export async function deleteSavedPaymentMethod(
  id: string,
): Promise<{ data: CardRemovalPlan }> {
  return request<{ data: CardRemovalPlan }>(`/payments/${id}`, { method: 'DELETE' });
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
