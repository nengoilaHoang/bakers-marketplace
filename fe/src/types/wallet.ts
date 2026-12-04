import type { PageQuery, Paginated } from '@/types/admin';

// Ví của tiệm: Số dư = đơn đã giao xong, Đang chờ = đơn đã duyệt đang giao (đều đã trừ hoa hồng).
export type VendorWallet = {
	balance: number;
	pendingBalance: number;
	totalWithdrawn: number;
	currency: string;
	updatedAt: string | null;
};

// PENDING: đơn đang giao, tiền nằm ở "Đang chờ"; CREDITED: đơn hoàn thành, tiền đã vào số dư.
export type WalletEntryStatus = 'PENDING' | 'CREDITED';

export type WalletEntry = {
	orderId: string;
	orderNumber: string;
	status: WalletEntryStatus;
	itemCount: number;
	grossAmount: number;
	commissionAmount: number;
	netAmount: number;
	fromPreOrder: boolean;
	movedAt: string | null;
};

export type WalletEntryQuery = PageQuery & { status?: WalletEntryStatus };

export type WalletEntryPage = Paginated<WalletEntry>;
