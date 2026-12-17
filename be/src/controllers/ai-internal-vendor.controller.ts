import {
  InternalBulkProductCreateBodySchema,
  InternalBulkProductDeleteBodySchema,
  InternalBulkProductUpdateBodySchema,
  InternalOrdersQuerySchema,
  InternalPreOrdersQuerySchema,
  InternalProductCreateBodySchema,
  InternalProductsQuerySchema,
  InternalProductUpdateBodySchema,
  InternalStockUpdateBodySchema,
  VendorIdParamsSchema,
  VendorProductParamsSchema,
} from '#/models/ai/vendor-internal.model.js';
import { StatisticsRangeSchema } from '#/models/statistics/statistics.model.js';
import { CollectionDataSourceSchema } from '#/models/layout-components/repeater/base-repeater-components.model.js';
import aiInternalVendorService, {
  AiInternalVendorService,
} from '#/services/ai/ai-internal-vendor.service.js';
import layoutComponentService from '#/services/pages/layout-component.service.js';
import productService from '#/services/products/products.service.js';
import asyncHandler from '#/utils/asyncHandler.js';
import type { Request, Response } from 'express';

export class AiInternalVendorController {
  constructor(private readonly service: AiInternalVendorService) {}

  public getStorefrontOverview = asyncHandler(
    async (req: Request, res: Response) => {
      const { vendorId } = VendorIdParamsSchema.parse(req.params);
      const data = await this.service.getStorefrontOverview(vendorId);
      return res.status(200).json({ data });
    },
  );

  public getWalletSummary = asyncHandler(
    async (req: Request, res: Response) => {
      const { vendorId } = VendorIdParamsSchema.parse(req.params);
      const data = await this.service.getWalletSummary(vendorId);
      return res.status(200).json({ data });
    },
  );

  public getSalesSummary = asyncHandler(
    async (req: Request, res: Response) => {
      const { vendorId } = VendorIdParamsSchema.parse(req.params);
      const rangeInput = StatisticsRangeSchema.parse(req.query);
      const data = await this.service.getSalesSummary(vendorId, rangeInput);
      return res.status(200).json({ data });
    },
  );

  public getOrdersSummary = asyncHandler(
    async (req: Request, res: Response) => {
      const { vendorId } = VendorIdParamsSchema.parse(req.params);
      const query = InternalOrdersQuerySchema.parse(req.query);
      const data = await this.service.getOrdersSummary(vendorId, query);
      return res.status(200).json({ data });
    },
  );

  public getPreOrders = asyncHandler(async (req: Request, res: Response) => {
    const { vendorId } = VendorIdParamsSchema.parse(req.params);
    const query = InternalPreOrdersQuerySchema.parse(req.query);
    const data = await this.service.getPreOrders(vendorId, query);
    return res.status(200).json({ data });
  });

  public getRatingsSummary = asyncHandler(
    async (req: Request, res: Response) => {
      const { vendorId } = VendorIdParamsSchema.parse(req.params);
      const rangeInput = StatisticsRangeSchema.parse(req.query);
      const data = await this.service.getRatingsSummary(vendorId, rangeInput);
      return res.status(200).json({ data });
    },
  );

  public listVendorProducts = asyncHandler(
    async (req: Request, res: Response) => {
      const { vendorId } = VendorIdParamsSchema.parse(req.params);
      const query = InternalProductsQuerySchema.parse(req.query);
      const data = await this.service.listVendorProducts(vendorId, query);
      return res.status(200).json({ data });
    },
  );

  public bulkCreateProducts = asyncHandler(
    async (req: Request, res: Response) => {
      const { vendorId } = VendorIdParamsSchema.parse(req.params);
      const { items } = InternalBulkProductCreateBodySchema.parse(req.body);
      const data = await productService.bulkCreateForVendor(vendorId, items);
      return res.status(201).json({ data });
    },
  );

  public createProduct = asyncHandler(async (req: Request, res: Response) => {
    const { vendorId } = VendorIdParamsSchema.parse(req.params);
    const body = InternalProductCreateBodySchema.parse(req.body);
    const data = await productService.createForVendor(vendorId, body);
    return res.status(201).json({ data });
  });

  public bulkUpdateProducts = asyncHandler(
    async (req: Request, res: Response) => {
      const { vendorId } = VendorIdParamsSchema.parse(req.params);
      const body = InternalBulkProductUpdateBodySchema.parse(req.body);
      const data = await productService.bulkUpdateForVendor(vendorId, body);
      return res.status(200).json({ data });
    },
  );

  public updateProduct = asyncHandler(async (req: Request, res: Response) => {
    const { vendorId, productId } = VendorProductParamsSchema.parse(req.params);
    const body = InternalProductUpdateBodySchema.parse(req.body);
    const data = await productService.updateForVendor(
      vendorId,
      productId,
      body,
    );
    return res.status(200).json({ data });
  });

  public updateProductStock = asyncHandler(
    async (req: Request, res: Response) => {
      const { vendorId, productId } = VendorProductParamsSchema.parse(
        req.params,
      );
      const body = InternalStockUpdateBodySchema.parse(req.body);
      const data = await productService.updateStockForVendor(
        vendorId,
        productId,
        body,
      );
      return res.status(200).json({ data });
    },
  );

  public deleteProduct = asyncHandler(async (req: Request, res: Response) => {
    const { vendorId, productId } = VendorProductParamsSchema.parse(req.params);
    const data = await productService.deleteForVendor(vendorId, productId);
    return res.status(200).json({ data });
  });

  public bulkDeleteProducts = asyncHandler(
    async (req: Request, res: Response) => {
      const { vendorId } = VendorIdParamsSchema.parse(req.params);
      const body = InternalBulkProductDeleteBodySchema.parse(req.body);
      const data = await productService.bulkDeleteForVendor(vendorId, body);
      return res.status(200).json({ data });
    },
  );

  public testDataSource = asyncHandler(
    async (req: Request, res: Response) => {
      const { vendorId } = VendorIdParamsSchema.parse(req.params);
      const dataSource = CollectionDataSourceSchema.parse(req.body);
      const data = await layoutComponentService.testDataSource(
        vendorId,
        dataSource,
      );
      return res.status(200).json({ data });
    },
  );
}

export default new AiInternalVendorController(aiInternalVendorService);
