import statisticsDAO from '#/daos/statistics/statistics.dao.js';
import { BadRequestError } from '#/utils/http-errors.js';
import type { Paginated } from '#/models/admin/admin.model.js';
import {
	DAILY_BUCKET_MAX_DAYS,
	MAX_RANGE_DAYS,
	STATISTICS_TIME_ZONE,
	type AmountPoint,
	type RatingListQuery,
	type RatingListRow,
	type CustomerProductSpendingStatistics,
	type CustomerSpendingStatistics,
	type StatisticsRange,
	type StatisticsRangeInput,
	type VendorOrderStatistics,
	type VendorProductSalesStatistics,
	type VendorRatingStatistics,
	type VendorSalesStatistics,
} from '#/models/statistics/statistics.model.js';

const DAY_MS = 24 * 60 * 60 * 1000;
const DEFAULT_RANGE_DAYS = 30;
const TOP_PRODUCTS = 20;
const TOP_SHOPS = 10;

/** Today (+ plusDays) as YYYY-MM-DD in the platform time zone. */
function localDate(plusDays = 0): string {
	return new Intl.DateTimeFormat('en-CA', { timeZone: STATISTICS_TIME_ZONE }).format(new Date(Date.now() + plusDays * DAY_MS));
}

const dayNumber = (date: string) => Date.UTC(+date.slice(0, 4), +date.slice(5, 7) - 1, +date.slice(8, 10)) / DAY_MS;
const fromDayNumber = (day: number) => new Date(day * DAY_MS).toISOString().slice(0, 10);

/** Missing dates: the last 30 days. Short ranges chart by day, longer ones by month. */
export function resolveRange(input: StatisticsRangeInput): StatisticsRange {
	const to = input.to ?? localDate();
	const from = input.from ?? fromDayNumber(dayNumber(to) - (DEFAULT_RANGE_DAYS - 1));
	const days = dayNumber(to) - dayNumber(from) + 1;

	if (days < 1) {
		throw new BadRequestError('Ngày bắt đầu không được sau ngày kết thúc.', 'INVALID_RANGE');
	}

	if (days > MAX_RANGE_DAYS) {
		throw new BadRequestError('Khoảng thời gian quá dài.', 'INVALID_RANGE');
	}

	return { from, to, bucket: days <= DAILY_BUCKET_MAX_DAYS ? 'day' : 'month' };
}

/** Every day / month of the range, with 0 where nothing happened, so the chart has no holes. */
export function fillChart(range: StatisticsRange, points: AmountPoint[]): AmountPoint[] {
	const byPeriod = new Map(points.map((point) => [point.period, point]));
	const periods: string[] = [];

	if (range.bucket === 'day') {
		for (let day = dayNumber(range.from); day <= dayNumber(range.to); day += 1) periods.push(fromDayNumber(day));
	} else {
		let year = +range.from.slice(0, 4);
		let month = +range.from.slice(5, 7);
		const end = range.to.slice(0, 7);
		for (;;) {
			const period = `${year}-${String(month).padStart(2, '0')}`;
			periods.push(period);
			if (period >= end) break;
			month += 1;
			if (month > 12) {
				month = 1;
				year += 1;
			}
		}
	}

	return periods.map((period) => byPeriod.get(period) ?? { period, amount: 0, orderCount: 0 });
}

/**
 * Statistics use cases. Vendor: sales, product sales, orders (+ pre-orders), ratings.
 * Customer / Baker: spending, product spending. Money counts completed orders only.
 */
class StatisticsService {
	private statisticsDAO = statisticsDAO;

	public async getVendorSales(vendorId: string, input: StatisticsRangeInput): Promise<VendorSalesStatistics> {
		const range = resolveRange(input);
		const sales = await this.statisticsDAO.getVendorSales(vendorId, range);

		return { range, ...sales, chart: fillChart(range, sales.chart) };
	}

	public async getVendorProductSales(vendorId: string, input: StatisticsRangeInput): Promise<VendorProductSalesStatistics> {
		const range = resolveRange(input);
		const products = await this.statisticsDAO.getVendorProductSales(vendorId, range, TOP_PRODUCTS);

		return { range, currency: 'VND', products };
	}

	public async getVendorOrders(vendorId: string, input: StatisticsRangeInput): Promise<VendorOrderStatistics> {
		const range = resolveRange(input);

		return { range, ...(await this.statisticsDAO.getVendorOrders(vendorId, range)) };
	}

	public async getVendorRatings(vendorId: string, input: StatisticsRangeInput): Promise<VendorRatingStatistics> {
		const range = resolveRange(input);

		return {
			range,
			...(await this.statisticsDAO.getVendorRatings(vendorId, range, { products: TOP_PRODUCTS })),
		};
	}

	/** All ratings of the range (the statistics above only summarise them), filterable by stars / product. */
	public async getVendorRatingList(vendorId: string, query: RatingListQuery): Promise<Paginated<RatingListRow> & { range: StatisticsRange }> {
		const range = resolveRange(query);
		const page = await this.statisticsDAO.getVendorRatingList(
			vendorId,
			range,
			{ stars: query.stars, productId: query.productId, sort: query.sort },
			{ page: query.page, pageSize: query.pageSize },
		);

		return { ...page, range };
	}

	public async getCustomerSpending(userId: string, input: StatisticsRangeInput): Promise<CustomerSpendingStatistics> {
		const range = resolveRange(input);
		const spending = await this.statisticsDAO.getCustomerSpending(userId, range, TOP_SHOPS);

		return { range, ...spending, chart: fillChart(range, spending.chart) };
	}

	public async getCustomerProductSpending(
		userId: string,
		input: StatisticsRangeInput,
	): Promise<CustomerProductSpendingStatistics> {
		const range = resolveRange(input);

		return { range, ...(await this.statisticsDAO.getCustomerProductSpending(userId, range, TOP_PRODUCTS)) };
	}
}

export default new StatisticsService();
