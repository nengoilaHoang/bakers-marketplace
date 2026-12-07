import { ProductFilters, ProductSort } from '@/services/products';
import { CollectionDataSource } from '@/types/layout-component/repeater-component';
import type { Product } from '@/types/product';
import { useMemo } from 'react';
import { useOptionalStorefrontRenderContext } from './storefront/useStorefrontRenderContext';
import useFetchStorefrontProducts from './useFetchStorefrontProduct';

const MOCK_PRODUCTS: Product[] = Array.from({ length: 8 }, (_, i) => ({
  id: `mock-product-${i + 1}`,
  brandId: 'mock-brand-1',
  brand: { id: 'mock-brand-1', name: 'Sample Bakery' },
  vendorId: null,
  title: `Sample Bakery Item ${i + 1}`,
  description: 'Freshly baked daily',
  slug: `#`,
  unitPrice: 45000 + i * 5000,
  unitCost: 25000 + i * 2500,
  currency: 'VND',
  unit: 'cái',
  expirationDate: null,
  createdAt: '2026-01-01T00:00:00.000Z',
  media: [
    {
      id: `mock-image-${i + 1}`,
      displayName: `Sample Bakery Item ${i + 1}`,
      originalName: `sample-bakery-${i + 1}.jpg`,
      url: '',
      contentType: 'image/jpeg',
      extName: 'jpg',
      size: null,
      checksum: null,
      uploadedAt: null,
      createdAt: '2026-01-01T00:00:00.000Z',
      width: 600,
      height: 400,
    },
  ],
  notes: [],
  tags: [],
  stock: null,
  collections: [],
}));

type UseCollectionDataSourceProps = {
  dataSource: CollectionDataSource;
  limit?: number;
  page?: number;
  cursor?: string;
  isEditor?: boolean;
};

const useCollectionDataSource = ({
  dataSource,
  limit = 0,
  page = 1,
  cursor,
  isEditor = false,
}: UseCollectionDataSourceProps) => {
  const renderCtx = useOptionalStorefrontRenderContext();
  const pageContext = renderCtx?.pageContext;
  // A storefront only lists its own brand's products.
  const brandDomain = renderCtx?.brand?.domain;

  // Presets are fetched live on the store too; only the editor shows sample products.
  const isMockMode = isEditor;

  // Build fetch params unconditionally so useFetchStorefrontProducts is always called in the same order
  const fetchParams: {
    filters?: ProductFilters;
    sort?: ProductSort;
    limit?: number;
    page?: number;
    cursor?: string;
  } | null = useMemo(() => {
    if (isMockMode) return null;
    const withBrand = (filters: ProductFilters = {}): ProductFilters =>
      brandDomain ? { ...filters, brand: brandDomain } : filters;

    switch (dataSource.type) {
      case 'route':
        if (
          dataSource.mode === 'route_query' &&
          pageContext?.kind === 'products_query'
        ) {
          // The API reads `tags` and takes `sort` separately from the filters.
          const { sort, tag, ...query } = renderCtx?.query ?? {};
          return {
            filters: withBrand({
              ...(query as ProductFilters),
              ...(tag ? { tags: tag } : {}),
            }),
            sort: typeof sort === 'string' ? (sort as ProductSort) : undefined,
            limit,
            page,
            cursor,
          };
        }
        return null;

      case 'preset':
        return {
          filters: withBrand(),
          sort: dataSource.preset === 'best_sellers' ? 'popular' : 'newest',
          limit,
          page,
          cursor,
        };

      case 'collection':
        return {
          filters: withBrand({ collection: dataSource.collectionSlug }),
          limit,
          page,
          cursor,
        };

      case 'query': {
        const { type: _type, sort, tag, ...filters } = dataSource;
        return {
          filters: withBrand({ ...filters, ...(tag ? { tags: tag } : {}) }),
          sort,
          limit,
          page,
          cursor,
        };
      }

      default:
        return {};
    }
  }, [
    isMockMode,
    dataSource,
    brandDomain,
    pageContext?.kind,
    limit,
    page,
    cursor,
    renderCtx?.query,
  ]);

  // If your fetch hook supports an `enabled` option, pass `enabled: Boolean(fetchParams)`.
  // Otherwise, pass `fetchParams` so it stays unconditional.
  const {
    products: fetchedProducts,
    nextCursor,
    hasNextPage,
    fetchedPage,
    isFetching,
    error,
  } = useFetchStorefrontProducts(fetchParams);

  const products = useMemo(() => {
    if (isMockMode) {
      return MOCK_PRODUCTS.slice(0, limit);
    }
    if (!fetchParams) {
      return [];
    }
    return fetchedProducts ?? [];
  }, [isMockMode, limit, fetchParams, fetchedProducts]);

  return {
    products,
    nextCursor,
    fetchedPage: isMockMode ? page : fetchedPage,
    hasNextPage: isMockMode ? true : hasNextPage,
    isLoading: isMockMode ? false : isFetching,
    error: isMockMode ? null : error,
  };
};

export default useCollectionDataSource;
