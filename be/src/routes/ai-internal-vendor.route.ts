import productsDao from '#/daos/products/products.dao.js';
import storefrontsDao from '#/daos/storefronts/storefronts.dao.js';
import {
  InternalProductUpdateBodySchema,
  InternalStockUpdateBodySchema,
  VendorIdParamsSchema,
  VendorProductParamsSchema,
} from '#/models/ai/vendor-internal.model.js';
import { StatisticsRangeSchema } from '#/models/statistics/statistics.model.js';
import vendorOrderService from '#/services/orders/vendor-orders.service.js';
import vendorWalletService from '#/services/payments/vendor-wallets.service.js';
import productService from '#/services/products/products.service.js';
import statisticsService from '#/services/statistics/statistics.service.js';
import asyncHandler from '#/utils/asyncHandler.js';
import {
  BadRequestError,
  ForbiddenError,
  NotFoundError,
  UnauthorizedError,
} from '#/utils/http-errors.js';
import {
	Router,
	type NextFunction,
	type Request,
	type Response,
} from 'express';

const router = Router();

function verifyInternalSecret(
  req: Request,
  _res: Response,
  next: NextFunction,
) {
  const expected =
    process.env.AI_SERVICE_SECRET || process.env.GOOGLE_API_KEY || '';
  const auth = req.headers.authorization;
  const token = auth?.startsWith('Bearer ') ? auth.slice(7).trim() : '';

  if (!expected || token !== expected) {
    throw new UnauthorizedError('Invalid internal AI service credentials.');
  }
  next();
}

router.use(verifyInternalSecret);

router.get(
  '/storefront/:vendorId',
  asyncHandler(async (req: Request, res: Response) => {
    const { vendorId } = VendorIdParamsSchema.parse(req.params);
    const storefront = await storefrontsDao.getVendorStorefront(vendorId);
    if (!storefront) {
      return res.status(200).json({ data: null });
    }
    return res.status(200).json({
      data: {
        id: storefront.id,
        brand: storefront.brand,
        releases: storefront.releases.map((r) => ({
          id: r.id,
          displayName: r.displayName,
          version: r.version,
          isActive: r.isActive,
          pagesCount: r.pages.length,
          pages: r.pages.map((p) => ({
            id: p.id,
            name: p.name,
            slug: p.slug,
            type: p.type,
          })),
        })),
      },
    });
  }),
);

router.get(
  '/wallet/:vendorId',
  asyncHandler(async (req: Request, res: Response) => {
    const { vendorId } = VendorIdParamsSchema.parse(req.params);
    const [wallet, entries] = await Promise.all([
      vendorWalletService.getWallet(vendorId),
      vendorWalletService.getEntries(vendorId, { page: 1, pageSize: 10 }),
    ]);
    return res.status(200).json({
      data: {
        ...wallet,
        recentEntries: entries.data,
      },
    });
  }),
);

router.get(
  '/sales/:vendorId',
  asyncHandler(async (req: Request, res: Response) => {
    const { vendorId } = VendorIdParamsSchema.parse(req.params);
    const rangeInput = StatisticsRangeSchema.parse(req.query);
    const [sales, productSales] = await Promise.all([
      statisticsService.getVendorSales(vendorId, rangeInput),
      statisticsService.getVendorProductSales(vendorId, rangeInput),
    ]);
    return res.status(200).json({
      data: {
        sales,
        products: productSales.products,
      },
    });
  }),
);

router.get(
  '/orders/:vendorId',
  asyncHandler(async (req: Request, res: Response) => {
    const { vendorId } = VendorIdParamsSchema.parse(req.params);
    const rangeInput = StatisticsRangeSchema.parse(req.query);
    const [summary, recentOrders] = await Promise.all([
      statisticsService.getVendorOrders(vendorId, rangeInput),
      vendorOrderService.getPage(vendorId, { page: 1, pageSize: 10 }),
    ]);
    return res.status(200).json({
      data: {
        summary,
        recentOrders: recentOrders.data,
      },
    });
  }),
);

router.get(
  '/ratings/:vendorId',
  asyncHandler(async (req: Request, res: Response) => {
    const { vendorId } = VendorIdParamsSchema.parse(req.params);
    const rangeInput = StatisticsRangeSchema.parse(req.query);
    const ratings = await statisticsService.getVendorRatings(
      vendorId,
      rangeInput,
    );
    return res.status(200).json({ data: ratings });
  }),
);

router.get(
  '/products/:vendorId',
  asyncHandler(async (req: Request, res: Response) => {
    const { vendorId } = VendorIdParamsSchema.parse(req.params);
    const q =
      typeof req.query.q === 'string' ? req.query.q.trim().toLowerCase() : '';
    const allProducts = await productsDao.getByVendorId(vendorId);
    const filtered = q
      ? allProducts.filter((p) => p.title.toLowerCase().includes(q))
      : allProducts;

    const items = filtered.slice(0, 30).map((p) => ({
      id: p.id,
      title: p.title,
      unitPrice: p.unitPrice,
      unitCost: p.unitCost,
      currency: p.currency,
      unit: p.unit,
      stockQuantity: p.stock?.stock ?? 0,
    }));

    return res.status(200).json({
      data: {
        totalCount: filtered.length,
        items,
      },
    });
  }),
);

router.patch(
  '/products/:vendorId/:productId',
  asyncHandler(async (req: Request, res: Response) => {
    const { vendorId, productId } = VendorProductParamsSchema.parse(req.params);
    const body = InternalProductUpdateBodySchema.parse(req.body);

    const ownerId = await productsDao.getVendorId(productId);
    if (ownerId === undefined) {
      throw new NotFoundError('Không tìm thấy sản phẩm.');
    }
    if (ownerId !== vendorId) {
      throw new ForbiddenError('Bạn không có quyền chỉnh sửa sản phẩm này.');
    }

    const updated = await productService.update(productId, body);
    return res.status(200).json({ data: updated });
  }),
);

router.patch(
  '/products/:vendorId/:productId/stock',
  asyncHandler(async (req: Request, res: Response) => {
    const { vendorId, productId } = VendorProductParamsSchema.parse(req.params);
    const { stock, delta } = InternalStockUpdateBodySchema.parse(req.body);

    const updated =
      stock !== undefined
        ? await productService.updateStock(vendorId, productId, stock)
        : delta !== undefined
          ? await productService.adjustStock(vendorId, productId, delta)
          : (() => {
              throw new BadRequestError('Thiếu số lượng tồn kho.');
            })();

    return res.status(200).json({ data: updated });
  }),
);

router.delete(
  '/products/:vendorId/:productId',
  asyncHandler(async (req: Request, res: Response) => {
    const { vendorId, productId } = VendorProductParamsSchema.parse(req.params);

    const ownerId = await productsDao.getVendorId(productId);
    if (ownerId === undefined) {
      throw new NotFoundError('Không tìm thấy sản phẩm.');
    }
    if (ownerId !== vendorId) {
      throw new ForbiddenError('Bạn không có quyền xoá sản phẩm này.');
    }

    await productService.delete(productId);
    return res.status(200).json({ data: { deleted: true, id: productId } });
  }),
);

export default router;
