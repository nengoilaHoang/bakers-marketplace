import { ProductFilters } from '@/services/products';
import { CollectionDataSource } from '@/types/layout-component/repeater-component';
import type { Product, ProductSort } from '@/types/product';
import { useTranslations } from 'next-intl';
import { useMemo } from 'react';
import { useOptionalStorefrontRenderContext } from './storefront/useStorefrontRenderContext';
import useFetchStorefrontProducts from './useFetchStorefrontProduct';

type MockT = ReturnType<typeof useTranslations<'storefront.mock'>>;

// Sample products shown in the editor, in the current language
const buildMockProducts = (t: MockT): Product[] =>
  Array.from({ length: 8 }, (_, i) => ({
    id: `mock-product-${i + 1}`,
    brandId: 'mock-brand-1',
    brand: { id: 'mock-brand-1', name: t('brand') },
    vendorId: null,
    title: t('item', { number: i + 1 }),
    description: t('description'),
    slug: `#`,
    unitPrice: 45000 + i * 5000,
    unitCost: 25000 + i * 2500,
    currency: 'VND',
    unit: t('unit'),
    expirationDate: null,
    createdAt: '2026-01-01T00:00:00.000Z',
    media: [
      {
        id: `mock-image-${i + 1}`,
        displayName: t('item', { number: i + 1 }),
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
  const t = useTranslations('storefront.mock');
  const renderCtx = useOptionalStorefrontRenderContext();
  const pageContext = renderCtx?.pageContext;
  const brandDomain = renderCtx?.brand?.domain;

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

    const brandFilter: ProductFilters = brandDomain
      ? { brand: brandDomain }
      : {};

    switch (dataSource.type) {
      case 'route':
        if (
          dataSource.mode === 'route_query' &&
          pageContext?.kind === 'products_query'
        ) {
          const { sort, ...queryFilters } = renderCtx?.query ?? {};
          if (typeof queryFilters.tags === 'string') {
            queryFilters.tags = queryFilters.tags.split(',');
          }

          return {
            filters: { ...queryFilters, ...brandFilter },
            sort: typeof sort === 'string' ? (sort as ProductSort) : undefined,
            limit,
            page,
            cursor,
          };
        }
        return null;

      case 'collection':
        return {
          filters: { collection: dataSource.collectionSlug, ...brandFilter },
          limit,
          page,
          cursor,
        };

      case 'query': {
        const { type: _type, sort, ...filters } = dataSource;
        return {
          filters: { ...filters, ...brandFilter },
          sort,
          limit,
          page,
          cursor,
        };
      }

      case 'preset':
        return {
          filters: { ...brandFilter },
          sort: dataSource.preset === 'best_sellers' ? 'popular' : 'newest',
          limit,
          page,
          cursor,
        };

      default:
        return { filters: brandFilter, limit, page, cursor };
    }
  }, [
    isMockMode,
    brandDomain,
    dataSource,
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
      return buildMockProducts(t).slice(0, limit);
    }
    if (!fetchParams) {
      return [];
    }
    return fetchedProducts ?? [];
  }, [isMockMode, limit, fetchParams, fetchedProducts, t]);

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
