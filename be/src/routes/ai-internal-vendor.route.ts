import aiInternalVendorController from '#/controllers/ai-internal-vendor.controller.js';
import { UnauthorizedError } from '#/utils/http-errors.js';
import cors from 'cors';
import {
	Router,
	type NextFunction,
	type Request,
	type Response,
} from 'express';

const router = Router();

const verifyInternalSecret = (
  req: Request,
  _res: Response,
  next: NextFunction,
) => {
  const expected =
    process.env.AI_SERVICE_SECRET || process.env.GOOGLE_API_KEY || '';
  const token = req.headers['x-ai-service-secret'];

  if (!expected || token !== expected) {
    throw new UnauthorizedError('Invalid internal AI service credentials.');
  }
  next();
};

const routeCorsOptions = {
  origin: 'http://ai:8000',
  methods: ['GET', 'POST', 'PATCH', 'DELETE', 'OPTIONS'],
  allowedHeaders: ['Content-Type', 'Authorization', 'x-ai-service-secret'],
  credentials: true,
};

router.use(cors(routeCorsOptions));
router.use(verifyInternalSecret);

router.get(
  '/storefront/:vendorId',
  aiInternalVendorController.getStorefrontOverview,
);
router.get('/wallet/:vendorId', aiInternalVendorController.getWalletSummary);
router.get('/sales/:vendorId', aiInternalVendorController.getSalesSummary);
router.get('/orders/:vendorId', aiInternalVendorController.getOrdersSummary);
router.get('/pre-orders/:vendorId', aiInternalVendorController.getPreOrders);
router.get('/ratings/:vendorId', aiInternalVendorController.getRatingsSummary);
router.get(
  '/products/:vendorId',
  aiInternalVendorController.listVendorProducts,
);

router.post(
  '/products/:vendorId/bulk',
  aiInternalVendorController.bulkCreateProducts,
);
router.post(
  '/products/:vendorId/bulk-delete',
  aiInternalVendorController.bulkDeleteProducts,
);
router.post('/products/:vendorId', aiInternalVendorController.createProduct);
router.patch(
  '/products/:vendorId/bulk',
  aiInternalVendorController.bulkUpdateProducts,
);
router.patch(
  '/products/:vendorId/:productId/stock',
  aiInternalVendorController.updateProductStock,
);
router.patch(
  '/products/:vendorId/:productId',
  aiInternalVendorController.updateProduct,
);
router.delete(
  '/products/:vendorId/:productId',
  aiInternalVendorController.deleteProduct,
);
router.post(
  '/data-source/:vendorId/test',
  aiInternalVendorController.testDataSource,
);
router.post('/validate-patch', aiInternalVendorController.validatePatch);

export default router;
