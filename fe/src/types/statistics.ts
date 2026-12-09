import type { Paginated } from '@/types/admin';
import type { OrderStatus } from '@/types/order';
import type { PreOrderStatus } from '@/types/preOrder';

// Khoảng thời gian của số liệu (YYYY-MM-DD, tính cả 2 đầu). Biểu đồ chia theo ngày hoặc theo tháng.
export type StatisticsRange = { from: string; to: string; bucket: 'day' | 'month' };
export type StatisticsQuery = { from?: string; to?: string };

// Một cột biểu đồ: ngày (YYYY-MM-DD) hoặc tháng (YYYY-MM).
export type AmountPoint = { period: string; amount: number; orderCount: number };

// ---------- vendor ----------

export type VendorSalesStatistics = {
	range: StatisticsRange;
	currency: string;
	grossAmount: number;
	commissionAmount: number;
	netAmount: number;
	orderCount: number;
	averageOrderAmount: number;
	inDelivery: { grossAmount: number; orderCount: number };
	chart: AmountPoint[];
};

export type ProductSalesRow = {
	productId: string | null;
	productTitle: string;
	productSlug: string | null;
	imageUrl: string | null;
	quantity: number;
	unit: string;
	grossAmount: number;
	netAmount: number;
	orderCount: number;
};

export type VendorProductSalesStatistics = { range: StatisticsRange; currency: string; products: ProductSalesRow[] };

export type VendorOrderStatistics = {
	range: StatisticsRange;
	currency: string;
	orders: {
		total: number;
		byStatus: Partial<Record<OrderStatus, number>>;
		// cancelled: khách huỷ khi tiệm chưa trả lời
		answers: { approved: number; declined: number; expired: number; pending: number; cancelled: number };
		averageAnswerMinutes: number | null;
		fromPreOrders: number;
	};
	preOrders: {
		total: number;
		byStatus: Partial<Record<PreOrderStatus, number>>;
		upcomingCycles: number;
		upcomingAmount: number;
		skippedCycles: number;
		shortStockCycles: number;
	};
};

export type VendorRatingStatistics = {
	range: StatisticsRange;
	averageRating: number | null;
	ratingCount: number;
	distribution: Record<'1' | '2' | '3' | '4' | '5', number>;
	products: {
		productId: string | null;
		productTitle: string;
		productSlug: string | null;
		averageRating: number;
		ratingCount: number;
	}[];
};

// Một đánh giá trong danh sách "Tất cả đánh giá".
export type RatingListRow = {
	id: string;
	productId: string | null;
	productTitle: string;
	rating: number;
	comment: string | null;
	raterName: string | null;
	ratedAt: string;
};

export type RatingSort = 'newest' | 'oldest' | 'lowest' | 'highest';

export type RatingListQuery = StatisticsQuery & {
	stars?: number;
	productId?: string;
	sort?: RatingSort;
	page?: number;
	pageSize?: number;
};

export type RatingListPage = Paginated<RatingListRow> & { range: StatisticsRange };

// ---------- khách hàng / Baker ----------

export type CustomerSpendingStatistics = {
	range: StatisticsRange;
	currency: string;
	totalAmount: number;
	orderCount: number;
	averageOrderAmount: number;
	preOrderAmount: number;
	inDelivery: { totalAmount: number; orderCount: number };
	chart: AmountPoint[];
	byShop: { brandId: string | null; brandName: string; amount: number; orderCount: number }[];
};

export type ProductSpendingRow = {
	productId: string | null;
	productTitle: string;
	productSlug: string | null;
	imageUrl: string | null;
	brandName: string | null;
	quantity: number;
	unit: string;
	amount: number;
	lastBoughtAt: string;
	// Sản phẩm như đang bán, để mua lại (null khi đã ngừng bán).
	current: { unitPrice: number; currency: string; unit: string; brandId: string | null; stock: number } | null;
};

export type CustomerProductSpendingStatistics = {
	range: StatisticsRange;
	currency: string;
	products: ProductSpendingRow[];
};
