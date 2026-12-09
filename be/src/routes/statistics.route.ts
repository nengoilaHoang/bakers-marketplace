import { Router } from 'express';

import statisticsController from '#/controllers/statistics.controller.js';
import {
	authenMiddleware,
	validateRole,
} from '#/middlewares/authen.middleware.js';

// View Spending Statistics / View Product Spending Statistics (customers and bakers)
export const spendingRouter = Router();
spendingRouter.use(authenMiddleware, validateRole(['CUSTOMER', 'BAKER']));
spendingRouter.get('/spending', statisticsController.getSpending);
spendingRouter.get('/spending/products', statisticsController.getProductSpending);

// View Sales / Product Sales / Order / Rating Statistics (vendors, their own shop only)
export const vendorStatisticsRouter = Router();
vendorStatisticsRouter.use(authenMiddleware, validateRole(['VENDOR']));
vendorStatisticsRouter.get('/sales', statisticsController.getVendorSales);
vendorStatisticsRouter.get('/sales/products', statisticsController.getVendorProductSales);
vendorStatisticsRouter.get('/orders', statisticsController.getVendorOrders);
vendorStatisticsRouter.get('/ratings', statisticsController.getVendorRatings);
// every rating of the range (?stars=1..5&productId=&page=&pageSize=), newest first
vendorStatisticsRouter.get('/ratings/list', statisticsController.getVendorRatingList);
