import request from '@/lib/api';
import type { VendorWallet, WalletEntryPage, WalletEntryQuery } from '@/types/wallet';

export type * from '@/types/wallet';

type Options = { signal?: AbortSignal };

export function getVendorWallet({ signal }: Options = {}): Promise<VendorWallet> {
	return request<{ data: VendorWallet }>('/vendor/wallet', { signal }).then((response) => response.data);
}

// Các đơn tạo nên số dư / tiền đang chờ, mới nhất trước.
export function getVendorWalletEntries(query: WalletEntryQuery, { signal }: Options = {}): Promise<WalletEntryPage> {
	return request<WalletEntryPage>('/vendor/wallet/entries', { signal }, query);
}
