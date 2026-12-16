import collectionsDao from '#/daos/products/collections.dao.js';
import productsDao from '#/daos/products/products.dao.js';
import storefrontsDao from '#/daos/storefronts/storefronts.dao.js';
import type { InternalProductsQuery } from '#/models/ai/vendor-internal.model.js';
import type { CollectionDataSourceSchema } from '#/models/layout-components/repeater/base-repeater-components.model.js';
import type { StatisticsRangeInput } from '#/models/statistics/statistics.model.js';
import type { z } from 'zod';
import vendorOrderService from '#/services/orders/vendor-orders.service.js';
import vendorWalletService from '#/services/payments/vendor-wallets.service.js';
import statisticsService from '#/services/statistics/statistics.service.js';

export class AiInternalVendorService {
  public async getStorefrontOverview(vendorId: string) {
    const storefront = await storefrontsDao.getVendorStorefront(vendorId);
    if (!storefront) {
      return null;
    }

    return {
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
    };
  }

  public async getWalletSummary(vendorId: string) {
    const [wallet, entries] = await Promise.all([
      vendorWalletService.getWallet(vendorId),
      vendorWalletService.getEntries(vendorId, { page: 1, pageSize: 10 }),
    ]);

    return {
      ...wallet,
      recentEntries: entries.data,
    };
  }

  public async getSalesSummary(
    vendorId: string,
    rangeInput: StatisticsRangeInput,
  ) {
    const [sales, productSales] = await Promise.all([
      statisticsService.getVendorSales(vendorId, rangeInput),
      statisticsService.getVendorProductSales(vendorId, rangeInput),
    ]);

    return {
      sales,
      products: productSales.products,
    };
  }

  public async getOrdersSummary(
    vendorId: string,
    rangeInput: StatisticsRangeInput,
  ) {
    const [summary, recentOrders] = await Promise.all([
      statisticsService.getVendorOrders(vendorId, rangeInput),
      vendorOrderService.getPage(vendorId, { page: 1, pageSize: 10 }),
    ]);

    return {
      summary,
      recentOrders: recentOrders.data,
    };
  }

  public async getRatingsSummary(
    vendorId: string,
    rangeInput: StatisticsRangeInput,
  ) {
    return statisticsService.getVendorRatings(vendorId, rangeInput);
  }

  public async listVendorProducts(
    vendorId: string,
    { q, stockFilter, page, limit }: InternalProductsQuery,
  ) {
    const keyword = q?.toLowerCase() ?? '';
    const allProducts = await productsDao.getByVendorId(vendorId);
    const filtered = allProducts.filter((p) => {
      if (keyword && !p.title.toLowerCase().includes(keyword)) return false;
      const qty = p.stock?.stock ?? 0;
      if (stockFilter === 'out_of_stock') return qty === 0;
      if (stockFilter === 'low') {
        const minAlert = p.stock?.alerts?.find(
          (a) => a.alertType === 'MINIMUM' || a.alertType === 'REORDER',
        );
        return qty > 0 && qty <= (minAlert?.threshold ?? 5);
      }
      return true;
    });

    const totalCount = filtered.length;
    const totalPages = Math.max(1, Math.ceil(totalCount / limit));
    const offset = (page - 1) * limit;
    const items = filtered.slice(offset, offset + limit).map((p) => ({
      id: p.id,
      title: p.title,
      unitPrice: p.unitPrice,
      unitCost: p.unitCost,
      currency: p.currency,
      unit: p.unit,
      stockQuantity: p.stock?.stock ?? 0,
    }));

    return {
      totalCount,
      page,
      limit,
      totalPages,
      items,
    };
  }

  public async testDataSource(
    vendorId: string,
    dataSource: z.infer<typeof CollectionDataSourceSchema>,
  ) {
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
  }
}

export default new AiInternalVendorService();
