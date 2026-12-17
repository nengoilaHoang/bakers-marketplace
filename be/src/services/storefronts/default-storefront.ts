import type { CreatePageLayout } from '#/models/storefronts/page-layouts.model.js';

/**
 * The storefront a new vendor starts with: one active release, a warm default theme and three
 * pages. The home page is empty so the vendor builds it in the editor; the product list and the
 * product page already work, so the shop can sell before it is decorated.
 */

export const DEFAULT_RELEASE_NAME = 'Phiên bản 1';

export const DEFAULT_COLOR_PALETTE = {
  colorBackground: '#FAF7F2',
  colorSurface: '#FFFFFF',
  colorBorder: '#E4E4E7',
  colorTextPrimary: '#18181B',
  colorTextSecondary: '#52525B',
  colorPrimary: '#D97706',
  colorPrimaryForeground: '#FFFFFF',
  colorSecondary: '#F4F4F5',
  colorSecondaryForeground: '#18181B',
  colorAccent: '#92400E',
  colorAccentForeground: '#FFFFFF',
};

export const DEFAULT_TYPOGRAPHY = {
  headingFont: 'Playfair Display',
  bodyFont: 'Inter',
  headingWeight: 700,
  bodyWeight: 400,
  headingLineHeight: 1.2,
  bodyLineHeight: 1.6,
  headingLetterSpacing: -0.02,
  bodyLetterSpacing: 0,
};

const BREAKPOINTS = ['desktop', 'tablet', 'mobile'] as const;

const perBreakpoint = <T>(value: T) => ({
  desktop: value,
  tablet: value,
  mobile: value,
});

const text = (
  textColor: string,
  fontWeight: number,
  align: 'left' | 'center' = 'left',
) => ({
  variant: 'body',
  textAlign: perBreakpoint(align),
  decoration: 'none',
  textColor,
  fontWeight,
  fontStyle: 'normal',
});

// One column, children stacked in order
const rootGrid = (name: string, children: unknown[]) => ({
  name,
  description: null,
  componentCategory: 'COMPOSITE',
  componentType: 'GRID',
  config: {
    w: 'full',
    h: 'auto',
    alignSelfX: 'stretch',
    alignSelfY: 'top',
    padding: { top: 'none', bottom: 'lg', left: 'none', right: 'none' },
    surfaceTheme: { backgroundColor: 'transparent' },
    layout: 'UNIFORM',
    cols: perBreakpoint(1),
    rows: perBreakpoint(Math.max(children.length, 1)),
    rowHeight: perBreakpoint({ mode: 'auto', minHeightPx: 0 }),
    densePacking: false,
    gap: { desktop: 40, tablet: 32, mobile: 24 },
  },
  children,
  slots: Object.fromEntries(
    BREAKPOINTS.map((bp) => [
      bp,
      Object.fromEntries(children.map((_, index) => [String(index + 1), index])),
    ]),
  ),
});

const productCard = {
  name: 'Thẻ sản phẩm',
  description: null,
  componentCategory: 'COMMERCE',
  componentType: 'PRODUCT_CARD',
  config: {
    w: 'full',
    h: 'auto',
    alignSelfX: 'stretch',
    alignSelfY: 'top',
    padding: { top: 'sm', bottom: 'md', left: 'sm', right: 'sm' },
    surfaceTheme: { backgroundColor: 'colorSurface' },
    border: 'none',
    borderRadius: 18,
    thumbnail: { url: '{{product.media.0.url}}', ratio: '1:1', fit: 'cover' },
    content: {
      layout: 'simple',
      header: {
        title: { ...text('colorTextPrimary', 600), value: '{{product.title}}' },
      },
      body: [
        {
          type: 'priceTag',
          value: '{{product.unitPrice}}',
          currency: '{{product.currency}}',
          unit: '{{product.unit}}',
          format: { showUnit: true, showCurrency: true, unitSeparator: '/' },
          style: {
            color: text('colorPrimary', 700),
            unitColor: text('colorTextSecondary', 400),
          },
        },
      ],
    },
  },
};

const productGrid = {
  name: 'Danh sách sản phẩm',
  description: null,
  componentCategory: 'REPEATER',
  componentType: 'COLLECTION_GRID',
  config: {
    w: 'full',
    h: 'auto',
    alignSelfX: 'stretch',
    alignSelfY: 'top',
    dataSource: { type: 'route', mode: 'route_query' },
    padding: { top: 'lg', bottom: 'md', left: 'lg', right: 'lg' },
    surfaceTheme: { backgroundColor: 'transparent' },
    border: 'none',
    borderRadius: 'none',
    cols: { desktop: 4, tablet: 3, mobile: 2 },
    gap: { desktop: 24, tablet: 16, mobile: 12 },
    layout: 'infinite_scroll',
  },
  itemTemplate: productCard,
};

const productDetails = {
  name: 'Chi tiết sản phẩm',
  description: null,
  componentCategory: 'COMMERCE',
  componentType: 'PRODUCT_DETAILS',
  config: {
    w: 'full',
    h: 'auto',
    alignSelfX: 'stretch',
    alignSelfY: 'top',
    padding: { top: 'lg', bottom: 'lg', left: 'lg', right: 'lg' },
    surfaceTheme: { backgroundColor: 'transparent' },
    border: 'none',
    borderRadius: 0,
    layout: { desktop: 'split', tablet: 'stacked', mobile: 'stacked' },
    mediaPosition: 'right',
    splitRatio: { desktop: '60:40', tablet: '50:50', mobile: '50:50' },
    gap: { desktop: 56, tablet: 32, mobile: 20 },
    stickyDetails: false,
    gallery: {
      aspectRatio: { desktop: '4:5', tablet: '4:3', mobile: '1:1' },
      fit: 'cover',
      thumbnailPosition: { desktop: 'bottom', tablet: 'bottom', mobile: 'none' },
      enableZoom: true,
      borderRadius: 24,
    },
    content: {
      title: text('colorTextPrimary', 800),
      brand: { show: true, style: text('colorTextSecondary', 700) },
      price: {
        format: { showUnit: true, showCurrency: true, unitSeparator: '/' },
        style: {
          color: text('colorPrimary', 800),
          unitColor: text('colorTextSecondary', 400),
        },
      },
      ratings: { show: false, ratingType: 'numeral', color: 'colorAccent' },
      stock: { show: true, showExactCount: false },
      expirationDate: { show: true, style: text('colorTextSecondary', 400) },
      description: { show: true, style: text('colorTextPrimary', 400) },
      notes: {
        show: true,
        layout: 'list',
        heading: 'Lưu ý',
        style: text('colorTextPrimary', 400),
      },
      showTags: false,
      showCollections: true,
    },
    actions: {
      showQuantitySelector: true,
      itemNote: { show: false, placeholder: 'Ghi chú cho món hàng…' },
      addToCartButton: {
        padding: { top: 'sm', bottom: 'sm', left: 'lg', right: 'lg' },
        border: 'none',
        borderRadius: 'md',
        label: 'Cho vào giỏ',
        style: 'solid',
        size: { desktop: 'lg', tablet: 'lg', mobile: 'md' },
        surfaceTheme: {
          backgroundColor: 'colorPrimary',
          foregroundColor: 'colorPrimaryForeground',
        },
      },
    },
  },
};

/** Raw page payloads; parse each with CreatePageLayoutSchema before inserting. */
export const DEFAULT_PAGES: Array<Omit<CreatePageLayout, 'root'> & { root?: unknown }> = [
  // No root: CreatePageLayoutSchema fills in the empty root grid
  { name: 'Trang chủ', slug: 'home', type: 'HOME' },
  {
    name: 'Sản phẩm',
    slug: 'collections',
    type: 'COLLECTION',
    root: rootGrid('Trang sản phẩm', [productGrid]),
  },
  {
    name: 'Chi tiết sản phẩm',
    slug: 'products',
    type: 'PRODUCT',
    root: rootGrid('Trang chi tiết sản phẩm', [productDetails]),
  },
];
