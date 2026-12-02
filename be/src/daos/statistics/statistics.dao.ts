import db from '#/db/index.js';
import type { Paginated } from '#/models/admin/admin.model.js';
import type { OrderStatus } from '#/models/orders/orders.model.js';
import type { PreOrderStatus } from '#/models/pre-orders/pre-orders.model.js';
import {
	STATISTICS_TIME_ZONE as TZ,
	type AmountPoint,
	type CustomerProductSpendingStatistics,
	type CustomerSpendingStatistics,
	type ProductRatingRow,
	type ProductSalesRow,
	type ProductSpendingRow,
	type RatingListRow,
	type ShopSpendingRow,
	type StatisticsRange,
	type VendorOrderStatistics,
	type VendorRatingStatistics,
	type VendorSalesStatistics,
} from '#/models/statistics/statistics.model.js';

type Money = string | number | null;

const num = (value: Money | undefined): number => Number(value ?? 0);

/** When an order was completed: its COMPLETED history entry. */
const COMPLETED_AT_SQL = `LEFT JOIN LATERAL (
	SELECT max(h.timestamp) AS completed_at FROM order_status_histories h
	WHERE h.order_id = o.id AND h.status = 'COMPLETED'
) c ON true`;

/** `column` falls inside the range (both days included, Vietnam time). */
const inRange = (column: string) =>
	`${column} >= (?::date)::timestamp AT TIME ZONE '${TZ}' AND ${column} < ((?::date + 1)::timestamp AT TIME ZONE '${TZ}')`;

const bucketSql = (column: string, range: StatisticsRange) =>
	`to_char(${column} AT TIME ZONE '${TZ}', '${range.bucket === 'day' ? 'YYYY-MM-DD' : 'YYYY-MM'}')`;

// Fixed ORDER BY per sort option (never built from user input)
const RATING_ORDER = {
	newest: 'r.rated_at DESC',
	oldest: 'r.rated_at ASC',
	lowest: 'r.rating ASC, r.rated_at DESC',
	highest: 'r.rating DESC, r.rated_at DESC',
} as const;

/** First image of a product (`productColumn` is its id). */
const imageSql = (productColumn: string) => `(
	SELECT f.url FROM product_images pi JOIN files f ON f.id = pi.image_id
	WHERE pi.product_id = ${productColumn} ORDER BY pi.sort_order LIMIT 1
)`;

/**
 * Read-only aggregates for the Statistics use cases. Revenue and spending count completed
 * orders only (approved items), dated by completion; "in delivery" shows approved orders apart.
 */
class StatisticsDAO {
	private db = db;

	private async rows<T>(sql: string, bindings: unknown[]): Promise<T[]> {
		const result = await this.db.instance.raw(sql, bindings as never);
		return result.rows as T[];
	}

	// ---------- vendor ----------

	public async getVendorSales(vendorId: string, range: StatisticsRange): Promise<Omit<VendorSalesStatistics, 'range'>> {
		// The vendor's approved items of completed orders, with the order's completion time
		const itemsSql = `SELECT o.id AS order_id, o.current_status, o.currency, oi.gross_amount, oi.commission_amount,
				oi.vendor_net_amount, c.completed_at
			FROM order_items oi
			JOIN products p ON p.id = oi.product_id
			JOIN orders o ON o.id = oi.order_id
			${COMPLETED_AT_SQL}
			WHERE p.vendor_id = ? AND oi.status = 'APPROVED'`;

		const [totals] = await this.rows<{
			gross: Money;
			commission: Money;
			net: Money;
			orderCount: number;
			currency: string | null;
		}>(
			`SELECT sum(gross_amount) AS gross, sum(commission_amount) AS commission, sum(vendor_net_amount) AS net,
				count(DISTINCT order_id)::int AS order_count, max(currency) AS currency
			FROM (${itemsSql}) items
			WHERE current_status = 'COMPLETED' AND ${inRange('completed_at')}`,
			[vendorId, range.from, range.to],
		);

		const chart = await this.rows<{ period: string; amount: Money; orderCount: number }>(
			`SELECT ${bucketSql('completed_at', range)} AS period, sum(gross_amount) AS amount,
				count(DISTINCT order_id)::int AS order_count
			FROM (${itemsSql}) items
			WHERE current_status = 'COMPLETED' AND ${inRange('completed_at')}
			GROUP BY 1 ORDER BY 1`,
			[vendorId, range.from, range.to],
		);

		const [delivery] = await this.rows<{ gross: Money; orderCount: number }>(
			`SELECT sum(gross_amount) AS gross, count(DISTINCT order_id)::int AS order_count
			FROM (${itemsSql}) items WHERE current_status = 'APPROVED'`,
			[vendorId],
		);

		const gross = num(totals?.gross);
		const orderCount = totals?.orderCount ?? 0;

		return {
			currency: totals?.currency ?? 'VND',
			grossAmount: gross,
			commissionAmount: num(totals?.commission),
			netAmount: num(totals?.net),
			orderCount,
			averageOrderAmount: orderCount > 0 ? Math.round(gross / orderCount) : 0,
			inDelivery: { grossAmount: num(delivery?.gross), orderCount: delivery?.orderCount ?? 0 },
			chart: chart.map((point) => ({ ...point, amount: num(point.amount) })),
		};
	}

	public async getVendorProductSales(vendorId: string, range: StatisticsRange, limit: number): Promise<ProductSalesRow[]> {
		const rows = await this.rows<
			Omit<ProductSalesRow, 'grossAmount' | 'netAmount'> & { grossAmount: Money; netAmount: Money }
		>(
			`SELECT p.id AS product_id, p.title AS product_title, p.slug AS product_slug, ${imageSql('p.id')} AS image_url,
				sum(oi.quantity)::int AS quantity, p.unit, sum(oi.gross_amount) AS gross_amount,
				sum(oi.vendor_net_amount) AS net_amount, count(DISTINCT o.id)::int AS order_count
			FROM order_items oi
			JOIN products p ON p.id = oi.product_id
			JOIN orders o ON o.id = oi.order_id
			${COMPLETED_AT_SQL}
			WHERE p.vendor_id = ? AND oi.status = 'APPROVED' AND o.current_status = 'COMPLETED'
				AND ${inRange('c.completed_at')}
			GROUP BY p.id
			ORDER BY sum(oi.gross_amount) DESC, sum(oi.quantity) DESC
			LIMIT ?`,
			[vendorId, range.from, range.to, limit],
		);

		return rows.map((row) => ({ ...row, grossAmount: num(row.grossAmount), netAmount: num(row.netAmount) }));
	}

	/** Orders placed in the range that hold this vendor's products, and pre-orders requested in it. */
	public async getVendorOrders(vendorId: string, range: StatisticsRange): Promise<Omit<VendorOrderStatistics, 'range'>> {
		// One row per order: the order status, how the vendor answered its part, made by a cycle or not
		const mineSql = `SELECT o.id, o.current_status, o.placed_at,
				bool_or(oi.status = 'APPROVED') AS has_approved, bool_or(oi.status = 'DECLINED') AS has_declined,
				bool_or(oi.status = 'EXPIRED') AS has_expired, bool_or(oi.status = 'PENDING') AS has_pending,
				EXISTS (SELECT 1 FROM pre_order_cycles pc WHERE pc.generated_order_id = o.id) AS from_pre_order
			FROM orders o
			JOIN order_items oi ON oi.order_id = o.id
			JOIN products p ON p.id = oi.product_id
			WHERE p.vendor_id = ? AND ${inRange('o.placed_at')}
			GROUP BY o.id`;

		const byStatus = await this.rows<{ currentStatus: OrderStatus; count: number }>(
			`SELECT current_status, count(*)::int AS count FROM (${mineSql}) mine GROUP BY current_status`,
			[vendorId, range.from, range.to],
		);

		const [answers] = await this.rows<{
			approved: number;
			declined: number;
			expired: number;
			pending: number;
			cancelled: number;
			fromPreOrders: number;
		}>(
			`SELECT
				count(*) FILTER (WHERE NOT from_pre_order AND has_approved)::int AS approved,
				count(*) FILTER (WHERE NOT from_pre_order AND NOT has_approved AND has_declined)::int AS declined,
				count(*) FILTER (WHERE NOT from_pre_order AND NOT has_approved AND NOT has_declined AND has_expired)::int AS expired,
				count(*) FILTER (WHERE NOT from_pre_order AND has_pending AND current_status = 'PENDING')::int AS pending,
				count(*) FILTER (WHERE NOT from_pre_order AND has_pending AND NOT has_approved AND NOT has_declined
					AND NOT has_expired AND current_status = 'CANCELLED')::int AS cancelled,
				count(*) FILTER (WHERE from_pre_order)::int AS from_pre_orders
			FROM (${mineSql}) mine`,
			[vendorId, range.from, range.to],
		);

		// The vendor's first answer is its first history entry on the order
		const [speed] = await this.rows<{ minutes: Money }>(
			`SELECT avg(extract(epoch FROM (answer.first_at - mine.placed_at)) / 60) AS minutes
			FROM (${mineSql}) mine
			JOIN LATERAL (
				SELECT min(h.timestamp) AS first_at FROM order_status_histories h
				WHERE h.order_id = mine.id AND h.actor_id = ?
			) answer ON answer.first_at IS NOT NULL
			WHERE NOT mine.from_pre_order`,
			[vendorId, range.from, range.to, vendorId],
		);

		const myRequestSql = `EXISTS (SELECT 1 FROM pre_order_items i JOIN products p ON p.id = i.product_id
			WHERE i.pre_order_request_id = r.id AND p.vendor_id = ?)`;

		const preOrderByStatus = await this.rows<{ currentStatus: PreOrderStatus; count: number }>(
			`SELECT r.current_status, count(*)::int AS count FROM pre_order_requests r
			WHERE ${myRequestSql} AND ${inRange('r.requested_at')}
			GROUP BY r.current_status`,
			[vendorId, range.from, range.to],
		);

		// Cycles still to come of running requests, valued with this vendor's approved items
		const [upcoming] = await this.rows<{ cycles: number; amount: Money; currency: string | null }>(
			`SELECT count(DISTINCT c.id)::int AS cycles, coalesce(sum(i.unit_price * i.quantity), 0) AS amount,
				max(r.currency) AS currency
			FROM pre_order_cycles c
			JOIN pre_order_requests r ON r.id = c.pre_order_request_id
			JOIN pre_order_items i ON i.pre_order_request_id = r.id AND i.status = 'APPROVED'
			JOIN products p ON p.id = i.product_id
			WHERE p.vendor_id = ? AND c.current_status = 'SCHEDULED' AND r.current_status IN ('APPROVED', 'ACTIVE')`,
			[vendorId],
		);

		const [cycles] = await this.rows<{ skipped: number; shortStock: number }>(
			`SELECT
				count(*) FILTER (WHERE c.current_status = 'SKIPPED' AND ${myRequestSql})::int AS skipped,
				count(*) FILTER (WHERE c.current_status = 'ORDER_CREATED' AND EXISTS (
					SELECT 1 FROM order_items oi JOIN products p ON p.id = oi.product_id
					WHERE oi.order_id = c.generated_order_id AND p.vendor_id = ? AND oi.status = 'DECLINED'
				))::int AS short_stock
			FROM pre_order_cycles c
			JOIN pre_order_requests r ON r.id = c.pre_order_request_id
			WHERE ${inRange('c.scheduled_at')}`,
			[vendorId, vendorId, range.from, range.to],
		);

		const toRecord = <K extends string>(rows: { currentStatus: K; count: number }[]) =>
			Object.fromEntries(rows.map((row) => [row.currentStatus, row.count])) as Partial<Record<K, number>>;

		return {
			orders: {
				total: byStatus.reduce((sum, row) => sum + row.count, 0),
				byStatus: toRecord(byStatus),
				answers: {
					approved: answers?.approved ?? 0,
					declined: answers?.declined ?? 0,
					expired: answers?.expired ?? 0,
					pending: answers?.pending ?? 0,
					cancelled: answers?.cancelled ?? 0,
				},
				averageAnswerMinutes: speed?.minutes === null || speed?.minutes === undefined ? null : Math.round(num(speed.minutes)),
				fromPreOrders: answers?.fromPreOrders ?? 0,
			},
			preOrders: {
				total: preOrderByStatus.reduce((sum, row) => sum + row.count, 0),
				byStatus: toRecord(preOrderByStatus),
				upcomingCycles: upcoming?.cycles ?? 0,
				upcomingAmount: num(upcoming?.amount),
				skippedCycles: cycles?.skipped ?? 0,
				shortStockCycles: cycles?.shortStock ?? 0,
			},
			currency: upcoming?.currency ?? 'VND',
		};
	}

	/** Ratings given in the range to order items of this vendor's products. */
	public async getVendorRatings(
		vendorId: string,
		range: StatisticsRange,
		limits: { products: number },
	): Promise<Omit<VendorRatingStatistics, 'range'>> {
		const ratedSql = `FROM order_ratings orr
			JOIN ratings r ON r.id = orr.id
			JOIN order_items oi ON oi.id = orr.order_item_id
			JOIN products p ON p.id = oi.product_id
			WHERE p.vendor_id = ? AND ${inRange('r.rated_at')}`;
		const bindings = [vendorId, range.from, range.to];

		const distributionRows = await this.rows<{ rating: number; count: number }>(
			`SELECT r.rating, count(*)::int AS count ${ratedSql} GROUP BY r.rating`,
			bindings,
		);

		const products = await this.rows<Omit<ProductRatingRow, 'averageRating'> & { averageRating: Money }>(
			`SELECT p.id AS product_id, p.title AS product_title, p.slug AS product_slug,
				avg(r.rating) AS average_rating, count(*)::int AS rating_count
			${ratedSql}
			GROUP BY p.id
			ORDER BY avg(r.rating) ASC, count(*) DESC
			LIMIT ?`,
			[...bindings, limits.products],
		);

		const distribution = { 1: 0, 2: 0, 3: 0, 4: 0, 5: 0 } as VendorRatingStatistics['distribution'];
		for (const row of distributionRows) distribution[row.rating as 1 | 2 | 3 | 4 | 5] = row.count;
		const ratingCount = distributionRows.reduce((sum, row) => sum + row.count, 0);
		const total = distributionRows.reduce((sum, row) => sum + row.rating * row.count, 0);

		return {
			averageRating: ratingCount > 0 ? Math.round((total / ratingCount) * 10) / 10 : null,
			ratingCount,
			distribution,
			products: products.map((row) => ({ ...row, averageRating: Math.round(num(row.averageRating) * 10) / 10 })),
		};
	}

	/** Every rating of this vendor's products in the range, newest first, one page at a time. */
	public async getVendorRatingList(
		vendorId: string,
		range: StatisticsRange,
		filter: { stars?: number; productId?: string; sort: 'newest' | 'oldest' | 'lowest' | 'highest' },
		page: { page: number; pageSize: number },
	): Promise<Paginated<RatingListRow>> {
		const conditions = ['p.vendor_id = ?', inRange('r.rated_at')];
		const bindings: unknown[] = [vendorId, range.from, range.to];

		if (filter.stars) {
			conditions.push('r.rating = ?');
			bindings.push(filter.stars);
		}

		if (filter.productId) {
			conditions.push('p.id = ?');
			bindings.push(filter.productId);
		}

		const fromSql = `FROM order_ratings orr
			JOIN ratings r ON r.id = orr.id
			JOIN order_items oi ON oi.id = orr.order_item_id
			JOIN products p ON p.id = oi.product_id
			LEFT JOIN users rater ON rater.id = r.rater_id
			WHERE ${conditions.join(' AND ')}`;

		const [count] = await this.rows<{ total: number }>(`SELECT count(*)::int AS total ${fromSql}`, bindings);
		const data = await this.rows<RatingListRow>(
			`SELECT r.id, p.id AS product_id, oi.product_title, r.rating, r.comment,
				rater.displayname AS rater_name, r.rated_at
			${fromSql}
			ORDER BY ${RATING_ORDER[filter.sort]}, r.id
			LIMIT ? OFFSET ?`,
			[...bindings, page.pageSize, (page.page - 1) * page.pageSize],
		);

		return { data, pagination: { page: page.page, pageSize: page.pageSize, total: count?.total ?? 0 } };
	}

	// ---------- customer ----------

	public async getCustomerSpending(
		userId: string,
		range: StatisticsRange,
		shopLimit: number,
	): Promise<Omit<CustomerSpendingStatistics, 'range'>> {
		const ordersSql = `SELECT o.id, o.total_amount, o.currency, o.current_status, c.completed_at,
				EXISTS (SELECT 1 FROM pre_order_cycles pc WHERE pc.generated_order_id = o.id) AS from_pre_order
			FROM orders o
			${COMPLETED_AT_SQL}
			WHERE o.ordered_by = ?`;
		const completed = `current_status = 'COMPLETED' AND ${inRange('completed_at')}`;

		const [totals] = await this.rows<{ total: Money; orderCount: number; preOrder: Money; currency: string | null }>(
			`SELECT sum(total_amount) AS total, count(*)::int AS order_count,
				coalesce(sum(total_amount) FILTER (WHERE from_pre_order), 0) AS pre_order, max(currency) AS currency
			FROM (${ordersSql}) mine WHERE ${completed}`,
			[userId, range.from, range.to],
		);

		const chart = await this.rows<{ period: string; amount: Money; orderCount: number }>(
			`SELECT ${bucketSql('completed_at', range)} AS period, sum(total_amount) AS amount, count(*)::int AS order_count
			FROM (${ordersSql}) mine WHERE ${completed}
			GROUP BY 1 ORDER BY 1`,
			[userId, range.from, range.to],
		);

		const [delivery] = await this.rows<{ total: Money; orderCount: number }>(
			`SELECT sum(total_amount) AS total, count(*)::int AS order_count
			FROM (${ordersSql}) mine WHERE current_status = 'APPROVED'`,
			[userId],
		);

		// Per shop: the items' price (the delivery fee belongs to no shop)
		const byShop = await this.rows<Omit<ShopSpendingRow, 'amount'> & { amount: Money }>(
			`SELECT b.id AS brand_id, coalesce(b.name, 'Sản phẩm đã ngừng bán') AS brand_name,
				sum(oi.unit_price * oi.quantity) AS amount, count(DISTINCT mine.id)::int AS order_count
			FROM (${ordersSql}) mine
			JOIN order_items oi ON oi.order_id = mine.id AND oi.status = 'APPROVED'
			LEFT JOIN products p ON p.id = oi.product_id
			LEFT JOIN brands b ON b.id = p.brand_id
			WHERE ${completed.replace('current_status', 'mine.current_status').replace(/completed_at/g, 'mine.completed_at')}
			GROUP BY b.id, b.name
			ORDER BY sum(oi.unit_price * oi.quantity) DESC
			LIMIT ?`,
			[userId, range.from, range.to, shopLimit],
		);

		const total = num(totals?.total);
		const orderCount = totals?.orderCount ?? 0;

		return {
			currency: totals?.currency ?? 'VND',
			totalAmount: total,
			orderCount,
			averageOrderAmount: orderCount > 0 ? Math.round(total / orderCount) : 0,
			preOrderAmount: num(totals?.preOrder),
			inDelivery: { totalAmount: num(delivery?.total), orderCount: delivery?.orderCount ?? 0 },
			chart: chart.map((point): AmountPoint => ({ ...point, amount: num(point.amount) })),
			byShop: byShop.map((row) => ({ ...row, amount: num(row.amount) })),
		};
	}

	public async getCustomerProductSpending(
		userId: string,
		range: StatisticsRange,
		limit: number,
	): Promise<Pick<CustomerProductSpendingStatistics, 'products' | 'currency'>> {
		const rows = await this.rows<{
			productId: string | null;
			productTitle: string;
			productSlug: string | null;
			imageUrl: string | null;
			brandId: string | null;
			brandName: string | null;
			quantity: number;
			unit: string;
			amount: Money;
			lastBoughtAt: Date;
			currentPrice: Money;
			currentCurrency: string | null;
			currentUnit: string | null;
			stock: number | null;
			currency: string;
		}>(
			`SELECT oi.product_id, max(oi.product_title) AS product_title, p.slug AS product_slug,
				${imageSql('oi.product_id')} AS image_url, b.id AS brand_id, b.name AS brand_name,
				sum(oi.quantity)::int AS quantity, max(oi.unit) AS unit, sum(oi.unit_price * oi.quantity) AS amount,
				max(c.completed_at) AS last_bought_at, p.unit_price AS current_price, p.currency AS current_currency,
				p.unit AS current_unit, s.stock, max(o.currency) AS currency
			FROM orders o
			${COMPLETED_AT_SQL}
			JOIN order_items oi ON oi.order_id = o.id AND oi.status = 'APPROVED'
			LEFT JOIN products p ON p.id = oi.product_id
			LEFT JOIN brands b ON b.id = p.brand_id
			LEFT JOIN product_stocks s ON s.id = p.id
			WHERE o.ordered_by = ? AND o.current_status = 'COMPLETED' AND ${inRange('c.completed_at')}
			-- A deleted product has no id left: its rows are grouped by the title copied into the order
			GROUP BY oi.product_id, coalesce(oi.product_id::text, oi.product_title), p.slug, b.id, b.name,
				p.unit_price, p.currency, p.unit, s.stock
			ORDER BY sum(oi.unit_price * oi.quantity) DESC
			LIMIT ?`,
			[userId, range.from, range.to, limit],
		);

		return {
			currency: rows[0]?.currency ?? 'VND',
			products: rows.map(
				(row): ProductSpendingRow => ({
					productId: row.productId,
					productTitle: row.productTitle,
					productSlug: row.productSlug,
					imageUrl: row.imageUrl,
					brandName: row.brandName,
					quantity: row.quantity,
					unit: row.unit,
					amount: num(row.amount),
					lastBoughtAt: row.lastBoughtAt,
					current:
						row.productId && row.currentPrice !== null
							? {
									unitPrice: num(row.currentPrice),
									currency: row.currentCurrency ?? 'VND',
									unit: row.currentUnit ?? row.unit,
									brandId: row.brandId,
									stock: row.stock ?? 0,
								}
							: null,
				}),
			),
		};
	}
}

export default new StatisticsDAO();
