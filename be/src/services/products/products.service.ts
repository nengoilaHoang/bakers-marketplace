import type { Knex } from 'knex';

import collectionDAO from '#/daos/products/collections.dao.js';
import productDAO, {
	PaginatedProducts,
	type LockedStock,
} from '#/daos/products/products.dao.js';
import storefrontsDao from '#/daos/storefronts/storefronts.dao.js';
import db from '#/db/index.js';
import type {
	InternalBulkProductDeleteBody,
	InternalBulkProductUpdateBody,
	InternalProductCreateBody,
	InternalProductUpdateBody,
	InternalStockUpdateBody,
} from '#/models/ai/vendor-internal.model.js';
import fileService from '#/services/files.service.js';

import {
	BadRequestError,
	ConflictError,
	ForbiddenError,
	NotFoundError,
} from '#/utils/http-errors.js';
import { getThresholdOrderError } from '#/utils/stock-alerts.js';

import {
	ProductCursorSchema,
	ProductFilters,
	ProductFiltersSchema,
	ProductRow,
	ProductSortSchema,
	type Product,
	type ProductCreateInput,
	type ProductCursor,
	type ProductNoteRow,
	type ProductSort,
	type ProductStock,
	type ProductTagRow,
	type ProductUpdateInput,
	type PublicProductRow,
	type StockAlertRow,
} from '#/models/products/products.model.js';
import aiService from '../ai/ai.service.js';

class ProductService {
  private readonly fileService = fileService;
  private readonly aiService = aiService;
  private readonly productDAO = productDAO;
  private readonly collectionDAO = collectionDAO;

  public encodeCursor(cursor: ProductCursor): string {
    return Buffer.from(
      JSON.stringify({
        createdAt: cursor.createdAt.toISOString(),
        id: cursor.id,
      }),
      'utf8',
    ).toString('base64url');
  }

  public decodeCursor(rawCursor: string): ProductCursor {
    try {
      const decoded = Buffer.from(rawCursor, 'base64url').toString('utf8');
      const parsed = ProductCursorSchema.safeParse(JSON.parse(decoded));
      if (!parsed.success) {
        throw new BadRequestError(
          'Không tải được trang sản phẩm tiếp theo. Vui lòng tải lại trang.',
        );
      }
      return parsed.data;
    } catch (error) {
      if (error instanceof BadRequestError) throw error;
      throw new BadRequestError(
        'Không tải được trang sản phẩm tiếp theo. Vui lòng tải lại trang.',
      );
    }
  }

  public async getAll(
    filters?: ProductFilters,
    sort?: ProductSort,
    pagination?: { cursor?: string; page?: number; limit?: number },
  ): Promise<
    Omit<PaginatedProducts, 'nextCursor'> & { nextCursor: string | null }
  > {
    const parsedFilters = ProductFiltersSchema.safeParse(filters ?? {});
    if (!parsedFilters.success) {
      throw new BadRequestError(`Bộ lọc sản phẩm không hợp lệ.`);
    }

    const parsedSort = ProductSortSchema.optional().safeParse(sort);
    if (!parsedSort.success) {
      throw new BadRequestError(`Cách sắp xếp sản phẩm không hợp lệ.`);
    }

    const decodedCursor = pagination?.cursor
      ? this.decodeCursor(pagination.cursor)
      : undefined;

    const parsedPagination = {
      cursor: decodedCursor,
      // Query params arrive as strings: "0" (or garbage) means "use the default", not 0
      page: Number(pagination?.page) || undefined,
      limit: Number(pagination?.limit) || undefined,
    };

    const data = await this.productDAO.getAll(
      parsedFilters.data,
      parsedSort.data,
      parsedPagination,
    );

    return {
      ...data,
      nextCursor: data.nextCursor ? this.encodeCursor(data.nextCursor) : null,
    };
  }

  public async search(keyword: string): Promise<Product[]> {
    const trimmed = keyword.trim();

    if (!trimmed) {
      throw new BadRequestError('Hãy nhập từ khoá để tìm.');
    }

    return await this.productDAO.search(trimmed);
  }

  public async getById(id: string): Promise<PublicProductRow | Product | null> {
    return this.productDAO.getById(id);
  }

  public async getByIds(
    ids: string[],
  ): Promise<PublicProductRow[] | Product[] | null> {
    return await this.productDAO.getByIds(ids);
  }

  public async getBySlug(slug: string): Promise<Product | null> {
    return this.productDAO.getBySlug(slug);
  }

  public async getByBrandId(brandId: string): Promise<Product[]> {
    return this.productDAO.getByBrandId(brandId);
  }

  private async syncProductImages(
    productId: string,
    options: { imageFiles?: File[]; retainImageIds?: string[] },
    trx: Knex.Transaction,
  ): Promise<void> {
    const { imageFiles, retainImageIds } = options;
    if (!imageFiles?.length && retainImageIds === undefined) {
      return;
    }

    let uploadedIds: string[] = [];
    if (imageFiles?.length) {
      uploadedIds = await this.fileService.uploadFiles(imageFiles, trx);
      await this.productDAO.ensureImagesExist(uploadedIds, trx);
    }

    if (retainImageIds !== undefined) {
      const existingIds = await this.productDAO.getImageIds(productId);
      const retainSet = new Set(retainImageIds);
      const removedIds = existingIds.filter((imgId) => !retainSet.has(imgId));

      await this.productDAO.reorderImages(
        productId,
        [...retainImageIds, ...uploadedIds],
        trx,
      );

      await this.fileService.deleteS3FilesByIds(removedIds);
    } else if (uploadedIds.length > 0) {
      await this.productDAO.addImages(productId, uploadedIds, trx);
    }
  }

  public async create(input: ProductCreateInput): Promise<Product> {
    this.assertPriceIsSane(input.unitPrice, input.unitCost);

    if (await this.productDAO.isSlugTaken(input.slug)) {
      throw new ConflictError(`Đường dẫn “${input.slug}” đã được dùng.`);
    }

    const [embedding] = await this.embedProducts([input]);
    const { imageFiles, initialStock, ...productData } = input;
    const payload = {
      ...productData,
      ...(embedding !== undefined ? { embedding } : {}),
    };

    if (!imageFiles?.length) {
      return this.productDAO.create(payload, undefined, initialStock);
    }

    const createdId = await db.instance.transaction(async (trx) => {
      const created = await this.productDAO.create(payload, trx, initialStock);
      await this.syncProductImages(created.id, { imageFiles }, trx);
      return created.id;
    });

    return (await this.productDAO.getById(createdId)) as Product;
  }

  public async update(
    id: string,
    input: ProductUpdateInput,
  ): Promise<PublicProductRow | Product | null> {
    const existing = await this.productDAO.getById(id);

    if (!existing) {
      return null;
    }

    this.assertPriceIsSane(
      input.unitPrice ?? existing.unitPrice,
      input.unitCost ?? existing.unitCost,
    );

    if (input.slug && (await this.productDAO.isSlugTaken(input.slug, id))) {
      throw new ConflictError(`Đường dẫn “${input.slug}” đã được dùng.`);
    }

    const { imageFiles, retainImageIds, ...productData } = input;

    if (input.title !== undefined || input.description !== undefined) {
      const [embedding] = await this.embedProducts([
        {
          title: input.title ?? existing.title,
          description:
            input.description !== undefined
              ? input.description
              : existing.description,
        },
      ]);
      if (embedding !== undefined) {
        productData.embedding = embedding;
      }
    }

    if (!imageFiles?.length && retainImageIds === undefined) {
      return this.productDAO.update(id, productData);
    }

    await db.instance.transaction(async (trx) => {
      await this.productDAO.update(id, productData, trx);
      await this.syncProductImages(id, { imageFiles, retainImageIds }, trx);
    });

    return this.productDAO.getById(id);
  }

  public async delete(id: string): Promise<PublicProductRow | Product | null> {
    const activeOrders = await this.productDAO.countActiveOrders(id);

    if (activeOrders > 0) {
      throw new ConflictError(
        `Sản phẩm đang nằm trong ${activeOrders} đơn chưa hoàn tất.`,
        'PRODUCT_IN_ACTIVE_ORDERS',
      );
    }

    return this.productDAO.delete(id);
  }

  // ---------- media ----------

  public async addImage(
    productId: string,
    imageId: string,
    sortOrder?: number,
  ): Promise<PublicProductRow | Product> {
    await this.assertProductExists(productId);
    await this.productDAO.addImage(productId, imageId, sortOrder);

    return this.getExistingProduct(productId);
  }

  public async removeImage(
    productId: string,
    imageId: string,
  ): Promise<PublicProductRow | Product> {
    const removed = await this.productDAO.removeImage(productId, imageId);

    if (!removed) {
      throw new NotFoundError('Ảnh này không thuộc sản phẩm.');
    }

    return this.getExistingProduct(productId);
  }

  public async reorderImages(
    productId: string,
    imageIds: string[],
  ): Promise<PublicProductRow | Product> {
    await this.assertProductExists(productId);

    const unique = new Set(imageIds);

    if (unique.size !== imageIds.length) {
      throw new BadRequestError('Danh sách ảnh bị trùng.');
    }

    await this.productDAO.reorderImages(productId, imageIds);

    return this.getExistingProduct(productId);
  }

  // ---------- notes ----------

  public async addNote(
    productId: string,
    content: string,
  ): Promise<ProductNoteRow> {
    await this.assertProductExists(productId);

    const trimmed = content.trim();

    if (!trimmed) {
      throw new BadRequestError('Hãy nhập nội dung ghi chú.');
    }

    return this.productDAO.addNote(productId, trimmed);
  }

  public async updateNote(
    noteId: string,
    content: string,
  ): Promise<ProductNoteRow | null> {
    const trimmed = content.trim();

    if (!trimmed) {
      throw new BadRequestError('Hãy nhập nội dung ghi chú.');
    }

    return this.productDAO.updateNote(noteId, trimmed);
  }

  public async removeNote(noteId: string): Promise<boolean> {
    return this.productDAO.removeNote(noteId);
  }

  // ---------- tags ----------

  public async addTag(productId: string, name: string): Promise<ProductTagRow> {
    await this.assertProductExists(productId);

    const trimmed = name.trim();

    if (!trimmed) {
      throw new BadRequestError('Hãy nhập tên thẻ.');
    }

    try {
      return await this.productDAO.addTag(productId, trimmed);
    } catch {
      throw new ConflictError(`Sản phẩm đã có thẻ “${trimmed}”.`);
    }
  }

  public async updateTag(
    tagId: string,
    name: string,
  ): Promise<ProductTagRow | null> {
    const trimmed = name.trim();

    if (!trimmed) {
      throw new BadRequestError('Hãy nhập tên thẻ.');
    }

    try {
      return await this.productDAO.updateTag(tagId, trimmed);
    } catch {
      throw new ConflictError(`Sản phẩm đã có thẻ “${trimmed}”.`);
    }
  }

  public async removeTag(productId: string, name: string): Promise<boolean> {
    return this.productDAO.removeTag(productId, name);
  }

  // ---------- stock ----------

  public async getByVendorId(vendorId: string): Promise<Product[]> {
    return this.productDAO.getByVendorId(vendorId);
  }

  public async getStockHistory(
    vendorId: string,
    productId: string,
    days = 45,
  ) {
    await this.assertProductOwner(vendorId, productId);
    return this.productDAO.getStockHistory(productId, days);
  }

  public async updateStock(
    vendorId: string,
    productId: string,
    stock: number,
  ): Promise<ProductStock> {
    return this.changeStock(vendorId, productId, () => stock);
  }

  public async adjustStock(
    vendorId: string,
    productId: string,
    delta: number,
  ): Promise<ProductStock> {
    return this.changeStock(vendorId, productId, (stock) => stock + delta);
  }

  /** Sets or changes a threshold, keeping MINIMUM < REORDER < MAXIMUM. */
  public async setAlert(
    vendorId: string,
    productId: string,
    alertType: StockAlertRow['alertType'],
    threshold: number,
  ): Promise<StockAlertRow> {
    if (!Number.isInteger(threshold) || threshold < 0) {
      throw new BadRequestError('Ngưỡng tồn kho phải là số nguyên không âm.');
    }

    return db.instance.transaction(async (trx) => {
      const current = await this.lockOwnStock(vendorId, productId, trx);
      const orderError = getThresholdOrderError([
        ...current.alerts.filter((alert) => alert.alertType !== alertType),
        { alertType, threshold },
      ]);

      if (orderError) {
        throw new BadRequestError(orderError);
      }

      return this.productDAO.setAlert(productId, alertType, threshold, trx);
    });
  }

  public async removeAlert(
    vendorId: string,
    productId: string,
    alertType: StockAlertRow['alertType'],
  ): Promise<boolean> {
    await this.assertProductOwner(vendorId, productId);

    return this.productDAO.removeAlert(productId, alertType);
  }

  /** Locks the stock so concurrent adjustments are applied one after another. */
  private async changeStock(
    vendorId: string,
    productId: string,
    getNextStock: (stock: number) => number,
  ): Promise<ProductStock> {
    await db.instance.transaction(async (trx) => {
      const current = await this.lockOwnStock(vendorId, productId, trx);
      const nextStock = getNextStock(current.stock);

      if (!Number.isInteger(nextStock) || nextStock < 0) {
        throw new BadRequestError('Tồn kho phải là số nguyên không âm.');
      }

      await this.productDAO.updateStock(productId, nextStock, trx);
    });

    const stock = await this.productDAO.getStock(productId);

    if (!stock) {
      throw new NotFoundError('Không tìm thấy tồn kho của sản phẩm.');
    }

    return stock;
  }

  private async lockOwnStock(
    vendorId: string,
    productId: string,
    trx: Knex.Transaction,
  ): Promise<LockedStock> {
    const current = await this.productDAO.lockStock(productId, trx);

    if (!current) {
      throw new NotFoundError('Không tìm thấy tồn kho của sản phẩm.');
    }

    if (current.vendorId !== vendorId) {
      throw new ForbiddenError('Bạn không có quyền quản lý sản phẩm này.');
    }

    return current;
  }

  private async assertProductOwner(
    vendorId: string,
    productId: string,
  ): Promise<void> {
    const ownerId = await this.productDAO.getVendorId(productId);

    if (ownerId === undefined) {
      throw new NotFoundError('Không tìm thấy sản phẩm.');
    }

    if (ownerId !== vendorId) {
      throw new ForbiddenError('Bạn không có quyền quản lý sản phẩm này.');
    }
  }

  // ---------- collections ----------

  /** The vendor's own product into one of its own collections. */
  public async assignToCollection(
    vendorId: string,
    productId: string,
    collectionId: string,
  ): Promise<PublicProductRow | Product> {
    await this.assertProductOwner(vendorId, productId);

    const collection = await this.collectionDAO.getRowById(collectionId);
    if (collection?.vendorId !== vendorId) {
      throw new NotFoundError('Không tìm thấy bộ sưu tập.');
    }

    await this.productDAO.assignToCollection(productId, collectionId);

    return this.getExistingProduct(productId);
  }

  public async removeFromCollection(
    vendorId: string,
    productId: string,
    collectionId: string,
  ): Promise<PublicProductRow | Product> {
    await this.assertProductOwner(vendorId, productId);

    const removed = await this.productDAO.removeFromCollection(
      productId,
      collectionId,
    );

    if (!removed) {
      throw new NotFoundError('Sản phẩm không nằm trong bộ sưu tập này.');
    }

    return this.getExistingProduct(productId);
  }

  // ---------- vendor bulk & AI helpers ----------

  public async createForVendor(
    vendorId: string,
    body: InternalProductCreateBody,
  ): Promise<Product> {
    const brand = await storefrontsDao.getVendorBrand(vendorId);
    if (!brand) {
      throw new NotFoundError('Không tìm thấy thương hiệu của cửa hàng.');
    }

    const slug = await this.resolveUniqueSlug(body.title, body.slug);

    return this.create({
      brandId: brand.id,
      vendorId,
      title: body.title,
      description: body.description ?? null,
      slug,
      unitPrice: body.unitPrice,
      unitCost: body.unitCost,
      currency: 'VND',
      unit: body.unit,
      expirationDate: body.expirationDate ?? null,
      embedding: null,
      initialStock: body.initialStock ?? 0,
    });
  }

  public async bulkCreateForVendor(
    vendorId: string,
    items: InternalProductCreateBody[],
  ) {
    const brand = await storefrontsDao.getVendorBrand(vendorId);
    if (!brand) {
      throw new NotFoundError('Không tìm thấy thương hiệu của cửa hàng.');
    }

    const usedSlugs = new Set<string>();
    const entries: Array<{
      product: Partial<ProductRow>;
      initialStock: number;
    }> = [];

    await Promise.all(
      items.map(async (item) => {
        if (item.unitPrice < item.unitCost) {
          throw new BadRequestError(
            `Giá bán của "${item.title}" (${item.unitPrice}) không được thấp hơn giá vốn (${item.unitCost}).`,
          );
        }

        const slug = await this.resolveUniqueSlug(
          item.title,
          item.slug,
          usedSlugs,
        );
        usedSlugs.add(slug);

        entries.push({
          product: {
            brandId: brand.id,
            vendorId,
            title: item.title,
            description: item.description ?? null,
            slug,
            unitPrice: item.unitPrice,
            unitCost: item.unitCost,
            currency: 'VND',
            unit: item.unit,
            expirationDate: item.expirationDate ?? null,
          },
          initialStock: item.initialStock ?? 0,
        });
      }),
    );

    const embeddings = await this.embedProducts(
      items.map((item) => ({
        title: item.title,
        description: item.description ?? null,
      })),
    );

    entries.forEach((entry, index) => {
      if (embeddings[index] !== undefined) {
        entry.product.embedding = embeddings[index];
      }
    });

    const createdSummary = await this.productDAO.bulkCreate(entries);
    return {
      createdCount: createdSummary.length,
      items: createdSummary.slice(0, 30),
    };
  }

  public async updateForVendor(
    vendorId: string,
    productId: string,
    body: InternalProductUpdateBody,
  ) {
    await this.assertOwnedByVendor(vendorId, productId);
    return this.update(productId, body);
  }

  public async updateStockForVendor(
    vendorId: string,
    productId: string,
    body: InternalStockUpdateBody,
  ) {
    if (body.stock !== undefined) {
      return this.updateStock(vendorId, productId, body.stock);
    }
    if (body.delta !== undefined) {
      return this.adjustStock(vendorId, productId, body.delta);
    }
    throw new BadRequestError('Thiếu số lượng tồn kho.');
  }

  public async bulkUpdateForVendor(
    vendorId: string,
    body: InternalBulkProductUpdateBody,
  ) {
    const allProducts = await this.productDAO.getByVendorId(vendorId);
    const productsById = new Map(allProducts.map((p) => [p.id, p]));

    const applyAdj = (
      current: number,
      adj: { mode: 'percent' | 'fixed'; value: number },
    ) =>
      adj.mode === 'percent'
        ? Math.round(current * (1 + adj.value / 100))
        : Math.round(current + adj.value);

    // Precompute embeddings outside the DB transaction for any items changing title/description
    const embeddingsByProductId = new Map<string, number[]>();
    if (body.items) {
      const itemsToEmbed: Array<{
        productId: string;
        title: string;
        description: string | null;
      }> = [];

      for (const item of body.items) {
        const product = productsById.get(item.productId);
        if (!product) {
          throw new NotFoundError(
            `Không tìm thấy sản phẩm '${item.productId}' của cửa hàng này.`,
          );
        }

        if (item.title !== undefined || item.description !== undefined) {
          itemsToEmbed.push({
            productId: product.id,
            title: item.title ?? product.title,
            description:
              item.description !== undefined
                ? item.description
                : product.description,
          });
        }
      }

      if (itemsToEmbed.length > 0) {
        const embeddings = await this.embedProducts(itemsToEmbed);
        itemsToEmbed.forEach((entry, index) => {
          if (embeddings[index] !== undefined) {
            embeddingsByProductId.set(entry.productId, embeddings[index]);
          }
        });
      }
    }

    const updatedSummary: Array<{
      id: string;
      title: string;
      unitPrice: number;
      unitCost: number;
      stockQuantity: number;
    }> = [];

    await db.instance.transaction(async (trx) => {
      const daoUpdates: Array<{
        id: string;
        productPatch?: Partial<ProductRow>;
        nextStock?: number;
      }> = [];

      if (body.items) {
        const updates = await Promise.all(
          body.items.map(async (item) => {
            const product = productsById.get(item.productId)!;

            const nextPrice = item.unitPrice ?? product.unitPrice;
            const nextCost = item.unitCost ?? product.unitCost;
            this.assertBulkPrice(product.title, nextPrice, nextCost);

            const productPatch: Partial<ProductRow> = {};
            if (item.title !== undefined) productPatch.title = item.title;
            if (item.description !== undefined)
              productPatch.description = item.description;
            if (item.slug !== undefined) productPatch.slug = item.slug;
            if (item.unitPrice !== undefined)
              productPatch.unitPrice = item.unitPrice;
            if (item.unitCost !== undefined)
              productPatch.unitCost = item.unitCost;
            if (item.unit !== undefined) productPatch.unit = item.unit;
            if (item.expirationDate !== undefined)
              productPatch.expirationDate = item.expirationDate;

            const embedding = embeddingsByProductId.get(product.id);
            if (embedding !== undefined) {
              productPatch.embedding = embedding;
            }

            const nextStock = await this.computeNextBulkStock(
              product,
              item.setStock,
              item.stockDelta,
              trx,
            );

            return {
              daoUpdate: {
                id: product.id,
                productPatch:
                  Object.keys(productPatch).length > 0
                    ? productPatch
                    : undefined,
                nextStock:
                  item.setStock !== undefined || item.stockDelta !== undefined
                    ? nextStock
                    : undefined,
              },
              summary: {
                id: product.id,
                title: item.title ?? product.title,
                unitPrice: nextPrice,
                unitCost: nextCost,
                stockQuantity: nextStock,
              },
            };
          }),
        );
        daoUpdates.push(...updates.map(({ daoUpdate }) => daoUpdate));
        updatedSummary.push(...updates.map(({ summary }) => summary));
      } else {
        const targets = this.filterVendorProducts(
          allProducts,
          body.productIds,
          body.query,
        );

        const updates = await Promise.all(
          targets.map(async (product) => {
            const nextPrice =
              body.setUnitPrice ??
              (body.priceAdjustment
                ? applyAdj(product.unitPrice, body.priceAdjustment)
                : product.unitPrice);
            const nextCost =
              body.setUnitCost ??
              (body.costAdjustment
                ? applyAdj(product.unitCost, body.costAdjustment)
                : product.unitCost);

            this.assertBulkPrice(product.title, nextPrice, nextCost);

            const productPatch: Partial<ProductRow> | undefined =
              nextPrice !== product.unitPrice || nextCost !== product.unitCost
                ? { unitPrice: nextPrice, unitCost: nextCost }
                : undefined;

            const nextStock = await this.computeNextBulkStock(
              product,
              body.setStock,
              body.stockDelta,
              trx,
            );

            return {
              daoUpdate: {
                id: product.id,
                productPatch,
                nextStock:
                  body.setStock !== undefined || body.stockDelta !== undefined
                    ? nextStock
                    : undefined,
              },
              summary: {
                id: product.id,
                title: product.title,
                unitPrice: nextPrice,
                unitCost: nextCost,
                stockQuantity: nextStock,
              },
            };
          }),
        );
        daoUpdates.push(...updates.map(({ daoUpdate }) => daoUpdate));
        updatedSummary.push(...updates.map(({ summary }) => summary));
      }

      await this.productDAO.bulkUpdate(daoUpdates, trx);
    });

    return {
      updatedCount: updatedSummary.length,
      items: updatedSummary.slice(0, 30),
    };
  }

  public async deleteForVendor(vendorId: string, productId: string) {
    await this.assertOwnedByVendor(vendorId, productId);
    await this.delete(productId);
    return { deleted: true as const, id: productId };
  }

  public async bulkDeleteForVendor(
    vendorId: string,
    body: InternalBulkProductDeleteBody,
  ) {
    const allProducts = await this.productDAO.getByVendorId(vendorId);
    const productsById = new Map(allProducts.map((p) => [p.id, p]));

    if (body.productIds) {
      for (const id of body.productIds) {
        if (!productsById.has(id)) {
          throw new NotFoundError(
            `Không tìm thấy sản phẩm '${id}' của cửa hàng này.`,
          );
        }
      }
    }

    const targets = this.filterVendorProducts(
      allProducts,
      body.productIds,
      body.query,
    );

    const targetIds = targets.map((p) => p.id);
    const activeOrdersMap =
      await this.productDAO.countActiveOrdersByProductIds(targetIds);

    for (const product of targets) {
      const activeOrders = activeOrdersMap.get(product.id) ?? 0;
      if (activeOrders > 0) {
        throw new ConflictError(
          `Sản phẩm "${product.title}" đang nằm trong ${activeOrders} đơn chưa hoàn tất.`,
          'PRODUCT_IN_ACTIVE_ORDERS',
        );
      }
    }

    await db.instance.transaction(async (trx) => {
      await this.productDAO.bulkDelete(targetIds, vendorId, trx);
    });

    return {
      deletedCount: targets.length,
      deletedIds: targetIds,
      items: targets.slice(0, 30).map((p) => ({
        id: p.id,
        title: p.title,
      })),
    };
  }

  // ---------- helpers ----------

  private async embedProducts(
    products: Array<{ title: string; description?: string | null }>,
  ): Promise<number[][]> {
    if (products.length === 0) {
      return [];
    }

    const textsToEmbed = products.map((p) =>
      `${p.title} ${p.description ?? ''}`.trim(),
    );

    try {
      const { embeddings } = await this.aiService.embed({
        texts: textsToEmbed,
      });
      return embeddings;
    } catch {
      return [];
    }
  }

  private slugifyTitle(title: string): string {
    const ascii = title
      .normalize('NFD')
      .replace(/[\u0300-\u036f]/g, '')
      .replace(/[đĐ]/g, 'd')
      .toLowerCase()
      .replace(/[^a-z0-9]+/g, '-')
      .replace(/^-+|-+$/g, '');
    return ascii || `product-${Date.now()}`;
  }

  private async resolveUniqueSlug(
    title: string,
    requestedSlug?: string,
    usedSlugs?: Set<string>,
  ): Promise<string> {
    let slug = requestedSlug ?? this.slugifyTitle(title);
    const taken =
      usedSlugs?.has(slug) || (await this.productDAO.isSlugTaken(slug));
    if (taken) {
      if (requestedSlug) {
        throw new BadRequestError(`Đường dẫn "${requestedSlug}" đã được dùng.`);
      }
      slug = `${slug}-${Math.random().toString(36).slice(2, 6)}`;
    }
    return slug;
  }

  private async assertOwnedByVendor(
    vendorId: string,
    productId: string,
  ): Promise<void> {
    const ownerId = await this.productDAO.getVendorId(productId);
    if (ownerId === undefined) {
      throw new NotFoundError('Không tìm thấy sản phẩm.');
    }
    if (ownerId !== vendorId) {
      throw new ForbiddenError('Bạn không có quyền chỉnh sửa sản phẩm này.');
    }
  }

  private assertBulkPrice(title: string, nextPrice: number, nextCost: number) {
    if (nextPrice < 0 || nextCost < 0) {
      throw new BadRequestError(
        `Giá hoặc giá vốn của "${title}" không được âm.`,
      );
    }
    if (nextPrice < nextCost) {
      throw new BadRequestError(
        `Giá bán của "${title}" (${nextPrice}) không được thấp hơn giá vốn (${nextCost}).`,
      );
    }
  }

  private async computeNextBulkStock(
    product: Product,
    setStock: number | undefined,
    stockDelta: number | undefined,
    trx: Knex.Transaction,
  ): Promise<number> {
    if (setStock === undefined && stockDelta === undefined) {
      return product.stock?.stock ?? 0;
    }
    const locked = await this.productDAO.lockStock(product.id, trx);
    if (!locked) {
      throw new NotFoundError(`Không tìm thấy tồn kho của "${product.title}".`);
    }
    const nextStock = setStock ?? locked.stock + (stockDelta ?? 0);
    if (!Number.isInteger(nextStock) || nextStock < 0) {
      throw new BadRequestError(
        `Tồn kho của "${product.title}" phải là số nguyên không âm (kết quả: ${nextStock}).`,
      );
    }
    return nextStock;
  }

  private filterVendorProducts(
    allProducts: Product[],
    productIds?: string[],
    query?: string,
  ): Product[] {
    const idSet = productIds ? new Set(productIds) : null;
    const q = query?.trim().toLowerCase() ?? '';
    const targets = allProducts.filter((p) => {
      if (idSet && !idSet.has(p.id)) return false;
      if (q && !p.title.toLowerCase().includes(q)) return false;
      return true;
    });
    if (targets.length === 0) {
      throw new NotFoundError('Không tìm thấy sản phẩm nào phù hợp.');
    }
    return targets;
  }

  private assertPriceIsSane(unitPrice: number, unitCost: number): void {
    if (unitPrice < unitCost) {
      throw new BadRequestError('Giá bán không được thấp hơn giá vốn.');
    }
  }

  private async assertProductExists(id: string): Promise<void> {
    if (!(await this.productDAO.existsById(id))) {
      throw new NotFoundError('Không tìm thấy sản phẩm.');
    }
  }

  private async getExistingProduct(
    id: string,
  ): Promise<PublicProductRow | Product> {
    const product = await this.productDAO.getById(id);

    if (!product) {
      throw new NotFoundError('Không tìm thấy sản phẩm.');
    }

    return product;
  }
}

export default new ProductService();
