import request from '@/lib/api';
import type {
	CustomerProductSpendingStatistics,
	CustomerSpendingStatistics,
	RatingListPage,
	RatingListQuery,
	StatisticsQuery,
	VendorOrderStatistics,
	VendorProductSalesStatistics,
	VendorRatingStatistics,
	VendorSalesStatistics,
} from '@/types/statistics';

export type * from '@/types/statistics';

type Options = { signal?: AbortSignal };

function get<T>(path: string, query: StatisticsQuery, { signal }: Options): Promise<T> {
	return request<{ data: T }>(path, { signal }, query).then((response) => response.data);
}

// ---------- vendor: số liệu của tiệm mình ----------

export const getVendorSalesStatistics = (query: StatisticsQuery, options: Options = {}) =>
	get<VendorSalesStatistics>('/vendor/statistics/sales', query, options);

export const getVendorProductSalesStatistics = (query: StatisticsQuery, options: Options = {}) =>
	get<VendorProductSalesStatistics>('/vendor/statistics/sales/products', query, options);

export const getVendorOrderStatistics = (query: StatisticsQuery, options: Options = {}) =>
	get<VendorOrderStatistics>('/vendor/statistics/orders', query, options);

export const getVendorRatingStatistics = (query: StatisticsQuery, options: Options = {}) =>
	get<VendorRatingStatistics>('/vendor/statistics/ratings', query, options);

// Tất cả đánh giá trong khoảng (lọc theo số sao / sản phẩm), mới nhất trước, có phân trang.
export function getVendorRatingList(query: RatingListQuery, { signal }: Options = {}): Promise<RatingListPage> {
	return request<RatingListPage>('/vendor/statistics/ratings/list', { signal }, query);
}

// ---------- khách hàng / Baker: chi tiêu của mình ----------

export const getSpendingStatistics = (query: StatisticsQuery, options: Options = {}) =>
	get<CustomerSpendingStatistics>('/statistics/spending', query, options);

export const getProductSpendingStatistics = (query: StatisticsQuery, options: Options = {}) =>
	get<CustomerProductSpendingStatistics>('/statistics/spending/products', query, options);
