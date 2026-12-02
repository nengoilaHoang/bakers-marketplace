import type { Response } from 'express';

import asyncHandler from '#/utils/asyncHandler.js';

import statisticsService from '#/services/statistics/statistics.service.js';

import { RatingListQuerySchema, StatisticsRangeSchema } from '#/models/statistics/statistics.model.js';
import { AuthenticatedRequest } from '#/types/request.types.js';

/** Every statistic takes ?from=YYYY-MM-DD&to=YYYY-MM-DD (default: the last 30 days). */
class StatisticsController {
	private statisticsService = statisticsService;

	// ---------- vendor ----------

	public getVendorSales = asyncHandler(async (req: AuthenticatedRequest, res: Response): Promise<void> => {
		const range = StatisticsRangeSchema.parse(req.query);
		res.status(200).json({ data: await this.statisticsService.getVendorSales(req.user.id, range) });
	});

	public getVendorProductSales = asyncHandler(async (req: AuthenticatedRequest, res: Response): Promise<void> => {
		const range = StatisticsRangeSchema.parse(req.query);
		res.status(200).json({ data: await this.statisticsService.getVendorProductSales(req.user.id, range) });
	});

	public getVendorOrders = asyncHandler(async (req: AuthenticatedRequest, res: Response): Promise<void> => {
		const range = StatisticsRangeSchema.parse(req.query);
		res.status(200).json({ data: await this.statisticsService.getVendorOrders(req.user.id, range) });
	});

	public getVendorRatings = asyncHandler(async (req: AuthenticatedRequest, res: Response): Promise<void> => {
		const range = StatisticsRangeSchema.parse(req.query);
		res.status(200).json({ data: await this.statisticsService.getVendorRatings(req.user.id, range) });
	});

	public getVendorRatingList = asyncHandler(async (req: AuthenticatedRequest, res: Response): Promise<void> => {
		const query = RatingListQuerySchema.parse(req.query);
		res.status(200).json(await this.statisticsService.getVendorRatingList(req.user.id, query));
	});

	// ---------- customer / baker ----------

	public getSpending = asyncHandler(async (req: AuthenticatedRequest, res: Response): Promise<void> => {
		const range = StatisticsRangeSchema.parse(req.query);
		res.status(200).json({ data: await this.statisticsService.getCustomerSpending(req.user.id, range) });
	});

	public getProductSpending = asyncHandler(async (req: AuthenticatedRequest, res: Response): Promise<void> => {
		const range = StatisticsRangeSchema.parse(req.query);
		res.status(200).json({ data: await this.statisticsService.getCustomerProductSpending(req.user.id, range) });
	});
}

export default new StatisticsController();
