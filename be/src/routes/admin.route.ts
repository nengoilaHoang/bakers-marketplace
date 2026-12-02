import { Router } from 'express';

import adminPostController from '#/controllers/admin-posts.controller.js';
import adminRecipeController from '#/controllers/admin-recipes.controller.js';
import adminShipmentController from '#/controllers/admin-shipments.controller.js';
import adminUserController from '#/controllers/admin-users.controller.js';
import vendorApplicationController from '#/controllers/vendor-applications.controller.js';
import {
	authenMiddleware,
	validateRole,
} from '#/middlewares/authen.middleware.js';

const router = Router();

router.use(authenMiddleware, validateRole(['ADMIN']));

// posts (?status=&reported=true&keyword=&page=&pageSize=)
router.get('/posts', adminPostController.getPage);
router.get('/posts/:id', adminPostController.getById);
router.post('/posts/:id/remove', adminPostController.remove);
router.post('/posts/:id/restore', adminPostController.restore);
router.post('/posts/:id/reports/dismiss', adminPostController.dismissReports);

// recipes (?keyword=&page=&pageSize=): public recipes, read-only
router.get('/recipes', adminRecipeController.getPage);
router.get('/recipes/:id', adminRecipeController.getById);

// users (?role=&status=&reported=true&keyword=&page=&pageSize=)
router.get('/users', adminUserController.getPage);
router.get('/users/:id', adminUserController.getById);
router.post('/users/:id/warn', adminUserController.warn);
router.post('/users/:id/ban', adminUserController.ban);
router.post('/users/:id/unban', adminUserController.unban);
router.post('/users/:id/reports/dismiss', adminUserController.dismissReports);

// a single report, of any kind
router.post('/reports/:id/dismiss', adminUserController.dismissReport);

// vendors (?status=&keyword=&page=&pageSize=); a vendor is banned through /users/:id/ban
router.get('/vendors', adminUserController.getVendorPage);

// vendor applications (?status=&keyword=&page=&pageSize=): approve turns the applicant into a vendor
// (vendor + brand + wallet, role VENDOR); decline { reason }
router.get('/vendor-applications', vendorApplicationController.getPage);
router.get('/vendor-applications/:id', vendorApplicationController.getById);
router.post('/vendor-applications/:id/approve', vendorApplicationController.approve);
router.post('/vendor-applications/:id/decline', vendorApplicationController.decline);

// shipments (?view=active|delivered|all&page=&pageSize=): created when an order is approved;
// advance { status, locationName, description } moves one shipment to its next step and
// records that tracking event; the last step completes the order
router.get('/shipments', adminShipmentController.getPage);
router.get('/shipments/:id', adminShipmentController.getDetail);
router.post('/shipments/:id/advance', adminShipmentController.advance);


export default router;
