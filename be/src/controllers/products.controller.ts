import type { Request, Response } from 'express';

import { z } from 'zod';

import productService from '#/services/products/products.service.js';
import type { AuthenticatedRequest } from '#/types/request.types.js';
import asyncHandler from '#/utils/asyncHandler.js';

import type {
	ProductFilters,
	ProductSort,
} from '#/models/products/products.model.js';
import {
	ProductCreateSchema,
	ProductUpdateSchema,
	StockAlertEnum,
} from '#/models/products/products.model.js';

type IdParams = { id: string };
type SlugParams = { slug: string };
type BrandIdParams = { brandId: string };
type NoteParams = { id: string; noteId: string };
type TagParams = { id: string; tagId: string };
type ProductTagParams = { id: string; name: string };
type CollectionParams = { id: string; collectionId: string };
type ImageParams = { id: string; imageId: string };
type AlertParams = {
  id: string;
  alertType: 'MAXIMUM' | 'REORDER' | 'MINIMUM';
};

const AddImageSchema = z.object({
  imageId: z.uuidv4(),
  sortOrder: z.number().int().positive().optional(),
});

const ReorderImagesSchema = z.object({
  imageIds: z.array(z.uuidv4()),
});

const NoteBodySchema = z.object({
  content: z.string().min(1),
});

const TagBodySchema = z.object({
  name: z.string().min(1).max(100),
});

const StockBodySchema = z.object({
  stock: z.number().int().nonnegative(),
});

const StockAdjustBodySchema = z.object({
  delta: z
    .number()
    .int()
    .refine((delta) => delta !== 0, 'Số lượng thay đổi phải khác 0.'),
});

const AlertBodySchema = z.object({
  alertType: StockAlertEnum,
  threshold: z.number().int().nonnegative(),
});

const AssignCollectionSchema = z.object({
  collectionId: z.uuidv4(),
});

class ProductController {
  private productService = productService;

  public getAll = asyncHandler(
    async (
      req: Request<
        {},
        {},
        {},
        Partial<ProductFilters> & {
          sort?: ProductSort;
          cursor?: string;
          page?: number;
          limit?: number;
        }
      >,
      res: Response,
    ): Promise<void> => {
      const data = await this.productService.getAll(req.query, req.query.sort, {
        cursor: req.query.cursor,
        page: req.query.page,
        limit: req.query.limit,
      });

      res.status(200).json({ data });
    },
  );

  public search = asyncHandler(
    async (req: Request, res: Response): Promise<void> => {
      const keyword = String(req.query.q ?? '');

      const products = await this.productService.search(keyword);

      res.status(200).json({ data: products });
    },
  );

  public getById = asyncHandler(
    async (req: Request<IdParams>, res: Response): Promise<void> => {
      const product = await this.productService.getById(req.params.id);

      if (!product) {
        res.status(404).json({ message: 'Không tìm thấy sản phẩm.' });

        return;
      }

      res.status(200).json({ data: product });
    },
  );

  public getBySlug = asyncHandler(
    async (req: Request<SlugParams>, res: Response): Promise<void> => {
      const product = await this.productService.getBySlug(req.params.slug);

      if (!product) {
        res.status(404).json({ message: 'Không tìm thấy sản phẩm.' });

        return;
      }

      res.status(200).json({ data: product });
    },
  );

  public getByBrandId = asyncHandler(
    async (req: Request<BrandIdParams>, res: Response): Promise<void> => {
      const products = await this.productService.getByBrandId(
        req.params.brandId,
      );

      res.status(200).json({ data: products });
    },
  );

  public create = asyncHandler(
    async (req: Request, res: Response): Promise<void> => {
      const input = ProductCreateSchema.parse(req.body);

      const product = await this.productService.create(input);

      res.status(201).json({ data: product });
    },
  );

  public update = asyncHandler(
    async (req: Request<IdParams>, res: Response): Promise<void> => {
      const input = ProductUpdateSchema.parse(req.body);

      const product = await this.productService.update(req.params.id, input);

      if (!product) {
        res.status(404).json({ message: 'Không tìm thấy sản phẩm.' });

        return;
      }

      res.status(200).json({ data: product });
    },
  );

  public delete = asyncHandler(
    async (req: Request<IdParams>, res: Response): Promise<void> => {
      const product = await this.productService.delete(req.params.id);

      if (!product) {
        res.status(404).json({ message: 'Không tìm thấy sản phẩm.' });

        return;
      }

      res.status(200).json({ data: product });
    },
  );

  // ---------- media ----------

  public addImage = asyncHandler(
    async (req: Request<IdParams>, res: Response): Promise<void> => {
      const { imageId, sortOrder } = AddImageSchema.parse(req.body);

      const product = await this.productService.addImage(
        req.params.id,
        imageId,
        sortOrder,
      );

      res.status(201).json({ data: product });
    },
  );

  public reorderImages = asyncHandler(
    async (req: Request<IdParams>, res: Response): Promise<void> => {
      const { imageIds } = ReorderImagesSchema.parse(req.body);

      const product = await this.productService.reorderImages(
        req.params.id,
        imageIds,
      );

      res.status(200).json({ data: product });
    },
  );

  public removeImage = asyncHandler(
    async (req: Request<ImageParams>, res: Response): Promise<void> => {
      const product = await this.productService.removeImage(
        req.params.id,
        req.params.imageId,
      );

      res.status(200).json({ data: product });
    },
  );

  // ---------- notes ----------

  public addNote = asyncHandler(
    async (req: Request<IdParams>, res: Response): Promise<void> => {
      const { content } = NoteBodySchema.parse(req.body);

      const note = await this.productService.addNote(req.params.id, content);

      res.status(201).json({ data: note });
    },
  );

  public updateNote = asyncHandler(
    async (req: Request<NoteParams>, res: Response): Promise<void> => {
      const { content } = NoteBodySchema.parse(req.body);

      const note = await this.productService.updateNote(
        req.params.noteId,
        content,
      );

      if (!note) {
        res.status(404).json({ message: 'Không tìm thấy ghi chú.' });

        return;
      }

      res.status(200).json({ data: note });
    },
  );

  public removeNote = asyncHandler(
    async (req: Request<NoteParams>, res: Response): Promise<void> => {
      const removed = await this.productService.removeNote(req.params.noteId);

      if (!removed) {
        res.status(404).json({ message: 'Không tìm thấy ghi chú.' });

        return;
      }

      res.status(204).send();
    },
  );

  // ---------- tags ----------

  public addTag = asyncHandler(
    async (req: Request<IdParams>, res: Response): Promise<void> => {
      const { name } = TagBodySchema.parse(req.body);

      const tag = await this.productService.addTag(req.params.id, name);

      res.status(201).json({ data: tag });
    },
  );

  public updateTag = asyncHandler(
    async (req: Request<TagParams>, res: Response): Promise<void> => {
      const { name } = TagBodySchema.parse(req.body);

      const tag = await this.productService.updateTag(req.params.tagId, name);

      if (!tag) {
        res.status(404).json({ message: 'Không tìm thấy thẻ.' });

        return;
      }

      res.status(200).json({ data: tag });
    },
  );

  public removeTag = asyncHandler(
    async (req: Request<ProductTagParams>, res: Response): Promise<void> => {
      const removed = await this.productService.removeTag(
        req.params.id,
        req.params.name,
      );

      if (!removed) {
        res.status(404).json({ message: 'Không tìm thấy thẻ.' });

        return;
      }

      res.status(204).send();
    },
  );

  // ---------- stock ----------

  /** Products of the signed-in vendor, with their stock and alerts. */
  public getMine = asyncHandler(
    async (req: AuthenticatedRequest, res: Response): Promise<void> => {
      const products = await this.productService.getByVendorId(req.user.id);

      res.status(200).json({ data: products });
    },
  );

  public getStockHistory = asyncHandler(
    async (
      req: AuthenticatedRequest<IdParams>,
      res: Response,
    ): Promise<void> => {
      const rawDays = Number(req.query.days);
      const days =
        Number.isInteger(rawDays) && rawDays > 0
          ? Math.min(rawDays, 365)
          : 45;
      const history = await this.productService.getStockHistory(
        req.user.id,
        req.params.id,
        days,
      );

      res.status(200).json({ data: history });
    },
  );

  public updateStock = asyncHandler(
    async (
      req: AuthenticatedRequest<IdParams>,
      res: Response,
    ): Promise<void> => {
      const { stock } = StockBodySchema.parse(req.body);

      const updated = await this.productService.updateStock(
        req.user.id,
        req.params.id,
        stock,
      );

      res.status(200).json({ data: updated });
    },
  );

  public adjustStock = asyncHandler(
    async (
      req: AuthenticatedRequest<IdParams>,
      res: Response,
    ): Promise<void> => {
      const { delta } = StockAdjustBodySchema.parse(req.body);

      const updated = await this.productService.adjustStock(
        req.user.id,
        req.params.id,
        delta,
      );

      res.status(200).json({ data: updated });
    },
  );

  public setAlert = asyncHandler(
    async (
      req: AuthenticatedRequest<IdParams>,
      res: Response,
    ): Promise<void> => {
      const { alertType, threshold } = AlertBodySchema.parse(req.body);

      const alert = await this.productService.setAlert(
        req.user.id,
        req.params.id,
        alertType,
        threshold,
      );

      res.status(200).json({ data: alert });
    },
  );

  public removeAlert = asyncHandler(
    async (
      req: AuthenticatedRequest<AlertParams>,
      res: Response,
    ): Promise<void> => {
      const alertType = StockAlertEnum.parse(req.params.alertType);
      const removed = await this.productService.removeAlert(
        req.user.id,
        req.params.id,
        alertType,
      );

      if (!removed) {
        res.status(404).json({ message: 'Không tìm thấy cảnh báo tồn kho.' });

        return;
      }

      res.status(204).send();
    },
  );

  // ---------- collections ----------

  public assignToCollection = asyncHandler(
    async (req: AuthenticatedRequest<IdParams>, res: Response): Promise<void> => {
      const { collectionId } = AssignCollectionSchema.parse(req.body);

      const product = await this.productService.assignToCollection(
        req.user.id,
        req.params.id,
        collectionId,
      );

      res.status(201).json({ data: product });
    },
  );

  public removeFromCollection = asyncHandler(
    async (req: AuthenticatedRequest<CollectionParams>, res: Response): Promise<void> => {
      const product = await this.productService.removeFromCollection(
        req.user.id,
        req.params.id,
        req.params.collectionId,
      );

      res.status(200).json({ data: product });
    },
  );
}

export default new ProductController();
