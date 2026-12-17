import type { Product } from '@/types/product';
import { useTranslations } from 'next-intl';
import { useMemo } from 'react';

export const SAMPLE_PRODUCT_SOURCE: { product: Product } = {
  product: {
    id: 'sample-product-id',
    brand: {
      id: 'sample-brand-id',
      name: 'Morning Pastries',
    },
    brandId: 'sample-brand-id',
    vendorId: 'sample-vendor-id',
    title: 'Artisan Croissant',
    description: 'Flaky, golden butter croissant baked fresh every morning.',
    slug: 'artisan-croissant',
    unitPrice: 45000,
    unitCost: 22000,
    currency: 'VND',
    unit: 'piece',
    expirationDate: '2026-12-31T00:00:00.000Z',
    createdAt: '2026-01-01T00:00:00.000Z',
    media: [
      {
        id: 'sample-image-id',
        displayName: 'Artisan Croissant',
        originalName: 'croissant.jpg',
        url: '',
        contentType: 'image/jpeg',
        extName: 'jpg',
        size: 102400,
        checksum: null,
        uploadedAt: '2026-01-01T00:00:00.000Z',
        createdAt: '2026-01-01T00:00:00.000Z',
        width: 800,
        height: 800,
      },
    ],
    notes: [],
    tags: [
      {
        id: 'sample-tag-id',
        productId: 'sample-product-id',
        name: 'Pastry',
        createdAt: '2026-01-01T00:00:00.000Z',
      },
    ],
    stock: {
      id: 'sample-stock-id',
      stock: 24,
      createdAt: '2026-01-01T00:00:00.000Z',
      alerts: [],
    },
    collections: [
      {
        id: 'sample-collection-id',
        name: 'Morning Pastries',
        slug: 'morning-pastries',
        isActive: true,
      },
    ],
  },
};

/** The sample product with its names and text in the current language (editor previews only). */
export const useSampleProductSource = (): { product: Product } => {
  const t = useTranslations('storefront.sampleProduct');
  return useMemo(() => {
    const sample = SAMPLE_PRODUCT_SOURCE.product;
    return {
      product: {
        ...sample,
        brand: sample.brand && { ...sample.brand, name: t('brand') },
        title: t('title'),
        description: t('description'),
        unit: t('unit'),
        media: sample.media.map((item) => ({
          ...item,
          displayName: t('title'),
        })),
        tags: sample.tags.map((tag) => ({ ...tag, name: t('tag') })),
        collections: sample.collections.map((collection) => ({
          ...collection,
          name: t('collection'),
        })),
      },
    };
  }, [t]);
};
