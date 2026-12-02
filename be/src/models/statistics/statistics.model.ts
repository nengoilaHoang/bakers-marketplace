import { z } from 'zod';

import { PageQuerySchema } from '#/models/admin/admin.model.js';

import type { OrderStatus } from '#/models/orders/orders.model.js';
import type { PreOrderStatus } from '#/models/pre-orders/pre-orders.model.js';

/** Days are calendar days in this time zone (same as pre-order cycles). */
export const STATISTICS_TIME_ZONE = 'Asia/Ho_Chi_Minh';

// Longer ranges are grouped by month in the charts
export const DAILY_BUCKET_MAX_DAYS = 62;
export const MAX_RANGE_DAYS = 366 * 3;

/**
 * The period a statistic covers, both ends included (YYYY-MM-DD). Missing: the last 30 days.
 * Revenue / spending fall on the day an order was completed (delivered).
 */
export const StatisticsRangeSchema = z
	.object({
		from: z.iso.date().optional(),
		to: z.iso.date().optional(),
	})
	.refine((range) => !range.from || !range.to || range.from <= range.to, 'from must not be after to');

export type StatisticsRangeInput = z.infer<typeof StatisticsRangeSchema>;

/** Every rating in the range, newest first; optionally one star count and / or one product. */
export const RatingListQuerySchema = PageQuerySchema.extend({
	from: z.iso.date().optional(),
	to: z.iso.date().optional(),
	stars: z.coerce.number().int().min(1).max(5).optional(),
	productId: z.uuidv4().optional(),
	// newest (default) / oldest / lowest rating first / highest rating first
	sort: z.enum(['newest', 'oldest', 'lowest', 'highest']).default('newest'),
});

export type RatingListQuery = z.infer<typeof RatingListQuerySchema>;

/** A resolved period: dates plus how the chart groups it. */
export type StatisticsRange = {
	from: string;
	to: string;
	bucket: 'day' | 'month';
};

/** One bar of a chart: the day (YYYY-MM-DD) or month (YYYY-MM) and its values. */
export type AmountPoint = {
	period: string;
	amount: number;
	orderCount: number;
};

// ---------- vendor: View Sales Statistics + View Product Sales Statistics ----------

export type VendorSalesStatistics = {
	range: StatisticsRange;
	currency: string;
	// Completed orders, approved items of this vendor only
	grossAmount: number;
	commissionAmount: number;
	netAmount: number;
	orderCount: number;
	averageOrderAmount: number;
	// Approved orders still on their way (not counted above yet)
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

export type VendorProductSalesStatistics = {
	range: StatisticsRange;
	currency: string;
	products: ProductSalesRow[];
};

// ---------- vendor: View Order Statistics (orders + pre-orders) ----------

export type VendorOrderStatistics = {
	range: StatisticsRange;
	orders: {
		total: number;
		byStatus: Partial<Record<OrderStatus, number>>;
		// This vendor's answer to its part of orders it had to approve
		// cancelled: the buyer cancelled before this vendor answered
		answers: { approved: number; declined: number; expired: number; pending: number; cancelled: number };
		averageAnswerMinutes: number | null;
		// Orders created by pre-order cycles (already approved, no answer needed)
		fromPreOrders: number;
	};
	preOrders: {
		total: number;
		byStatus: Partial<Record<PreOrderStatus, number>>;
		upcomingCycles: number;
		// What the cycles still to come bring this vendor (its approved items, locked prices)
		upcomingAmount: number;
		skippedCycles: number;
		// Cycles where an item of this vendor was dropped for lack of stock
		shortStockCycles: number;
	};
	currency: string;
};

// ---------- vendor: View Rating Statistics ----------

export type ProductRatingRow = {
	productId: string | null;
	productTitle: string;
	productSlug: string | null;
	averageRating: number;
	ratingCount: number;
};

export type RatingListRow = {
	id: string;
	productId: string | null;
	productTitle: string;
	rating: number;
	comment: string | null;
	raterName: string | null;
	ratedAt: Date;
};

export type VendorRatingStatistics = {
	range: StatisticsRange;
	averageRating: number | null;
	ratingCount: number;
	// Count per star, 1 to 5
	distribution: Record<1 | 2 | 3 | 4 | 5, number>;
	// Lowest average first, so products that need care come up
	products: ProductRatingRow[];
};

// ---------- customer: View Spending Statistics + View Product Spending Statistics ----------

export type ShopSpendingRow = {
	brandId: string | null;
	brandName: string;
	amount: number;
	orderCount: number;
};

export type CustomerSpendingStatistics = {
	range: StatisticsRange;
	currency: string;
	// Completed orders: what was paid, delivery fee included
	totalAmount: number;
	orderCount: number;
	averageOrderAmount: number;
	// Part of it from orders created by pre-order cycles
	preOrderAmount: number;
	inDelivery: { totalAmount: number; orderCount: number };
	chart: AmountPoint[];
	byShop: ShopSpendingRow[];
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
	lastBoughtAt: Date;
	// The product as sold now, to buy it again (null when deleted)
	current: {
		unitPrice: number;
		currency: string;
		unit: string;
		brandId: string | null;
		stock: number;
	} | null;
};

export type CustomerProductSpendingStatistics = {
	range: StatisticsRange;
	currency: string;
	products: ProductSpendingRow[];
};
