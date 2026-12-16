import productsDao from '#/daos/products/products.dao.js';
import storefrontsDao from '#/daos/storefronts/storefronts.dao.js';
import type {
  InternalOrdersQuery,
  InternalPreOrdersQuery,
  InternalProductsQuery,
} from '#/models/ai/vendor-internal.model.js';
import type { StatisticsRangeInput } from '#/models/statistics/statistics.model.js';
import vendorOrderService from '#/services/orders/vendor-orders.service.js';
import vendorWalletService from '#/services/payments/vendor-wallets.service.js';
import vendorPreOrderService from '#/services/pre-orders/vendor-pre-orders.service.js';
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
    { page, limit, sortBy, ...rangeInput }: InternalOrdersQuery,
  ) {
    const [summary, recentOrders] = await Promise.all([
      statisticsService.getVendorOrders(vendorId, rangeInput),
      vendorOrderService.getPage(vendorId, { page, pageSize: limit, sortBy }),
    ]);

    return {
      summary,
      page,
      limit,
      totalCount: recentOrders.pagination.total,
      recentOrders: recentOrders.data,
    };
  }

  public async getPreOrders(
    vendorId: string,
    { page, limit, status, awaiting, sortBy }: InternalPreOrdersQuery,
  ) {
    const res = await vendorPreOrderService.getPage(vendorId, {
      page,
      pageSize: limit,
      status,
      awaiting,
      sortBy,
    });

    return {
      page,
      limit,
      totalCount: res.pagination.total,
      preOrders: res.data,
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
    { q, stockFilter, page, limit, sortBy, sortOrder }: InternalProductsQuery,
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

    const dir = sortOrder === 'asc' ? 1 : -1;
    filtered.sort((a, b) => {
      switch (sortBy) {
        case 'price':
          return (Number(a.unitPrice) - Number(b.unitPrice)) * dir;
        case 'cost':
          return (Number(a.unitCost) - Number(b.unitCost)) * dir;
        case 'stock':
          return ((a.stock?.stock ?? 0) - (b.stock?.stock ?? 0)) * dir;
        case 'title':
          return a.title.localeCompare(b.title) * dir;
        case 'created_at':
        default:
          return (
            (new Date(a.createdAt).getTime() - new Date(b.createdAt).getTime()) *
            dir
          );
      }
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
}

export default new AiInternalVendorService();
