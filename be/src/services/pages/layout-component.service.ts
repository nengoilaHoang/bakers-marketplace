import layoutComponentDao, {
	LayoutComponentDao,
} from '#/daos/pages/layout-components.dao.js';
import collectionsDao from '#/daos/products/collections.dao.js';
import productsDao from '#/daos/products/products.dao.js';

import {
	BatchLayoutComponentPayload,
	BatchLayoutComponentPayloadSchema,
} from '#/models/layout-components/layout-components.model.js';
import type { CollectionDataSourceSchema } from '#/models/layout-components/repeater/base-repeater-components.model.js';
import { UnprocessableEntityError } from '#/utils/http-errors.js';
import { withTransaction } from '#/utils/with-transaction.js';
import { z } from 'zod';
import fileService, { FileService } from '../files.service.js';

export class LayoutComponentService {
  constructor(
    private readonly layoutComponentDao: LayoutComponentDao,
    private readonly fileService: FileService,
  ) {}

  public saveBatch = async (payload: BatchLayoutComponentPayload) => {
    const result = BatchLayoutComponentPayloadSchema.safeParse(payload);
    if (!result.success) {
      throw new UnprocessableEntityError(
        `Invalid layout components payload: ${result.error}`,
      );
    }
    const { components, deleteIds } = result.data;
    if (!components?.length && !deleteIds?.length) {
      throw new UnprocessableEntityError(
        'No layout components or delete IDs provided',
      );
    }

    await withTransaction(async (trx) => {
      if (components?.length) {
        await this.layoutComponentDao.upsertBatch(
          await this.fileService.resolveObjectFiles(components, trx),
          trx,
        );
      }

      if (deleteIds?.length) {
        await this.layoutComponentDao.deleteComponents(deleteIds, trx);
      }
    });
  };

  public delete = async (ids: string[]) => {
    const result = z.uuidv4().array().safeParse(ids);
    if (!result.success) {
      throw new UnprocessableEntityError(
        `Invalid layout component IDs: ${result.error}`,
      );
    }

    await this.layoutComponentDao.deleteComponents(result.data);
  };

  public testDataSource = async (
    vendorId: string,
    dataSource: z.infer<typeof CollectionDataSourceSchema>,
  ) => {
    if (dataSource.type === 'collection') {
      const [activeCollections, matched] = await Promise.all([
        collectionsDao.getAll(vendorId, true),
        collectionsDao.getBySlug(vendorId, dataSource.collectionSlug),
      ]);
      return {
        valid: true,
        exists: Boolean(matched),
        matchCount: matched?.products.length ?? 0,
        availableCollections: activeCollections.slice(0, 20).map((c) => ({
          slug: c.slug,
          name:
            (c as { name?: string; title?: string }).name ??
            (c as { title?: string }).title ??
            c.slug,
        })),
      };
    }

    if (dataSource.type === 'query') {
      const allProducts = await productsDao.getByVendorId(vendorId);
      const availableTags = new Set<string>();
      for (const p of allProducts) {
        for (const t of p.tags ?? []) {
          if (t.name) availableTags.add(t.name);
        }
      }

      const tagSet = dataSource.tags?.length
        ? new Set(dataSource.tags.map((t) => t.toLowerCase()))
        : null;

      const matches = allProducts.filter((p) => {
        if (tagSet) {
          const pTags = (p.tags ?? []).map((t) => t.name.toLowerCase());
          if (!pTags.some((t) => tagSet.has(t))) return false;
        }
        if (
          dataSource.minPrice !== undefined &&
          p.unitPrice < dataSource.minPrice
        ) {
          return false;
        }
        if (
          dataSource.maxPrice !== undefined &&
          p.unitPrice > dataSource.maxPrice
        ) {
          return false;
        }
        if (dataSource.inStockOnly && (p.stock?.stock ?? 0) <= 0) {
          return false;
        }
        return true;
      });

      return {
        valid: true,
        matchCount: matches.length,
        sampleTitles: matches.slice(0, 5).map((p) => p.title),
        availableTags: Array.from(availableTags).slice(0, 30),
      };
    }

    return { valid: true };
  };
}

const layoutComponentService = new LayoutComponentService(
  layoutComponentDao,
  fileService,
);
export default layoutComponentService;
