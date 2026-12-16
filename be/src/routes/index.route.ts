import { Router } from 'express';

import adminRouter from '#/routes/admin.route.js';
import aiRouter from '#/routes/ai.route.js';
import authenRouter from '#/routes/authen.route.js';
import collectionsRouter from '#/routes/collections.route.js';
import layoutComponentsRouter from '#/routes/layout-components.route.js';
import ordersRouter from '#/routes/orders.route.js';
import pageLayoutsRouter from '#/routes/page-layouts.route.js';
import paymentsRouter from '#/routes/payments.route.js';
import postsRouter from '#/routes/posts.route.js';
import preOrdersRouter from '#/routes/pre-orders.route.js';
import productsRouter from '#/routes/products.route.js';
import recipesRouter from '#/routes/recipes.route.js';
import storefrontsRouter from '#/routes/storefronts.route.js';
import usersRouter from '#/routes/users.route.js';
import vendorOrdersRouter from '#/routes/vendor-orders.route.js';
import vendorPreOrdersRouter from '#/routes/vendor-pre-orders.route.js';
import vendorWalletsRouter from '#/routes/vendor-wallets.route.js';
import vendorApplicationsRouter from '#/routes/vendor-applications.route.js';
import { spendingRouter, vendorStatisticsRouter } from '#/routes/statistics.route.js';

import { inboxRouter, preferenceRouter } from './notifications.route.js';

const router = Router();
router.use('/notifications', inboxRouter);
router.use('/users/me/notification-preferences', preferenceRouter);

router.use('/authen', authenRouter);
router.use('/recipes', recipesRouter);
router.use('/posts', postsRouter);
router.use('/users', usersRouter);
router.use('/storefronts', storefrontsRouter);
router.use('/pages', pageLayoutsRouter);
router.use('/layout-components', layoutComponentsRouter);
router.use('/products', productsRouter);
router.use('/collections', collectionsRouter);
router.use('/users', usersRouter);
router.use('/admin', adminRouter);
router.use('/ai', aiRouter);
router.use('/orders', ordersRouter);
router.use('/vendor/orders', vendorOrdersRouter);
router.use('/pre-orders', preOrdersRouter);
router.use('/vendor/pre-orders', vendorPreOrdersRouter);
router.use('/vendor-applications', vendorApplicationsRouter);
router.use('/statistics', spendingRouter);
router.use('/vendor/statistics', vendorStatisticsRouter);
router.use('/vendor/wallet', vendorWalletsRouter);
router.use('/payments', paymentsRouter);

export default router;
