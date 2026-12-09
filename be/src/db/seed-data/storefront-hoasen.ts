import { HeroBannerConfigSchema } from '../../models/layout-components/commerce/hero-banner-commerce-components.model.js';
import { ProductCardConfigSchema } from '../../models/layout-components/commerce/product-card-commerce-components.model.js';
import { ProductDetailsConfigSchema } from '../../models/layout-components/commerce/product-details-commerce-components.model.js';
import '../../models/layout-components/layout-components.model.js';
import { CollectionGridConfigSchema } from '../../models/layout-components/repeater/collection-grid-repeater-components.mode.js';
import {
	grid,
	insertComponent,
	insertPage,
	placeChildren,
	richText,
	seedThemeSettings,
	style,
	text,
	type Position,
	type StorefrontSeed,
	type Surface,
	type Trx,
} from './storefronts.js';

// Hoa Sen Bakery (vendor.hoasen@example.com) is the showcase store of the storefront builder:
// - v1 (base seed, teammate's layout) is kept as an older release, no longer active;
// - v2 "Mùa Trung Thu 2026" is the live release and uses every component type and most options
//   (hero image/overlay/2 CTAs/mobile image, uniform + bento + nested grids, rich text on every
//   surface, product cards in 3 styles, collection grids from preset/collection/query/route with
//   pagination and infinite scroll, product details with a different layout, a custom page);
// - v3 "Tết 2027" is an unpublished draft with another palette, fonts and layout, so the editor
//   has a release to compare and activate.

type ImageUrl = (key: string) => string;
type Palette = StorefrontSeed['palette'];
type Typography = StorefrontSeed['typography'];

const MID_AUTUMN_PALETTE: Palette = {
  background: '#fdf8f3',
  surface: '#f6ebe0',
  border: '#e8d5c4',
  textPrimary: '#3a1f1d',
  textSecondary: '#7a5a52',
  primary: '#b8325a',
  primaryForeground: '#ffffff',
  secondary: '#2f5d50',
  secondaryForeground: '#ffffff',
  accent: '#e8b04b',
  accentForeground: '#3a1f1d',
};

const TET_PALETTE: Palette = {
  background: '#fffaf2',
  surface: '#fbeede',
  border: '#efd3b0',
  textPrimary: '#2a1410',
  textSecondary: '#6e4a3c',
  primary: '#c0262d',
  primaryForeground: '#fff8e7',
  secondary: '#7a1c1c',
  secondaryForeground: '#ffe9b0',
  accent: '#f2b632',
  accentForeground: '#2a1410',
};

const typography = (
  headingFont: string,
  bodyFont: string,
  headingWeight: number,
  headingLetterSpacing: number,
): Typography => ({
  headingFont,
  bodyFont,
  headingWeight,
  bodyWeight: 400,
  headingLineHeight: 1.15,
  bodyLineHeight: 1.65,
  headingLetterSpacing,
  bodyLetterSpacing: 0,
});

// ---------------------------------------------------------------------------------------------
// Component builders (thin wrappers around the zod schemas the editor saves with)
// ---------------------------------------------------------------------------------------------

type Pad = 'none' | 'sm' | 'md' | 'lg';
const pad = (
  top: Pad,
  right: Pad = top,
  bottom: Pad = top,
  left: Pad = right,
) => ({
  top,
  right,
  bottom,
  left,
});

type Cta = {
  label: string;
  url: string;
  style: 'solid' | 'outline' | 'ghost';
  surfaceTheme: Surface;
  size?: 'sm' | 'md' | 'lg';
};

const cta = (c: Cta) => ({
  label: c.label,
  url: c.url,
  style: c.style,
  surfaceTheme: c.surfaceTheme,
  padding: c.size === 'sm' ? pad('sm', 'sm') : pad('sm', 'lg'),
  border: c.style === 'outline' ? ('default' as const) : ('none' as const),
  borderRadius: 'md' as const,
  size:
    c.size === 'sm'
      ? { desktop: 'sm', tablet: 'sm', mobile: 'sm' }
      : { desktop: c.size ?? 'lg', tablet: 'md', mobile: 'md' },
  target: '_self',
});

type HeroOptions = {
  image: string;
  mobileImage?: string;
  alt: string;
  eyebrow?: string;
  title: string;
  subtitle: string;
  position: Position;
  ctaPosition?: Position;
  mobilePosition?: Position;
  mobileCtaPosition?: Position;
  size: 'compact' | 'medium' | 'large' | 'impact';
  aspect: { desktop: string; tablet: string; mobile: string };
  textColor: string;
  eyebrowColor?: string;
  overlay:
    | { type: 'none' }
    | { type: 'solid' | 'gradient'; color: string; opacity: number };
  primary?: Cta;
  secondary?: Cta;
  borderRadius?: number;
  padding?: ReturnType<typeof pad>;
  focalPoint?: { x: number; y: number };
};

async function hero(
  trx: Trx,
  name: string,
  o: HeroOptions,
  imageUrl: ImageUrl,
) {
  // Text follows the column of the desktop position; the buttons sit at the bottom of the same
  // column, so they never cover the title.
  const [row, column] = o.position.split('-') as [
    'top' | 'middle' | 'bottom',
    'left' | 'center' | 'right',
  ];
  const ctaPosition =
    o.ctaPosition ?? (`${row === 'bottom' ? 'top' : 'bottom'}-${column}` as Position);
  const config = HeroBannerConfigSchema.parse({
    h: 'auto',
    w: 'full',
    alignSelfX: 'stretch',
    alignSelfY: 'top',
    padding: o.padding ?? pad('lg'),
    surfaceTheme: {},
    ...(o.borderRadius !== undefined ? { borderRadius: o.borderRadius } : {}),
    aspect: o.aspect,
    fit: 'cover',
    focalPoint: o.focalPoint ?? null,
    mediaType: 'image',
    desktopMediaUrl: imageUrl(o.image),
    mobileMediaUrl: o.mobileImage ? imageUrl(o.mobileImage) : null,
    altText: o.alt,
    ...(o.eyebrow
      ? {
          eyebrow: text(
            o.eyebrow,
            o.eyebrowColor ?? 'colorAccent',
            'semibold',
            column,
          ),
        }
      : {}),
    title: text(o.title, o.textColor, 'bold', column),
    subtitle: text(o.subtitle, o.textColor, 'normal', column),
    contentPosition: {
      desktop: o.position,
      tablet: o.position,
      mobile: o.mobilePosition ?? 'top-center',
    },
    contentSize: o.size,
    overlay: o.overlay,
    ...(o.primary ? { primaryCta: cta(o.primary) } : {}),
    ...(o.secondary ? { secondaryCta: cta(o.secondary) } : {}),
    ...(o.primary || o.secondary
      ? {
          ctaPosition: {
            desktop: ctaPosition,
            tablet: ctaPosition,
            mobile: o.mobileCtaPosition ?? 'bottom-center',
          },
        }
      : {}),
  });
  return insertComponent(trx, 'commerce', 'HERO_BANNER', name, config);
}

type CardStyle = {
  ratio: '1:1' | '4:5' | '4:3' | '3:2';
  fit?: 'cover' | 'contain';
  radius: number;
  surface: Surface;
  padding?: ReturnType<typeof pad>;
  titleAlign?: 'left' | 'center';
  /** Shop name under the title */
  subtitle?: 'brand';
  description?: boolean;
  separator: '/' | 'per';
  priceColor?: string;
};

async function productCard(trx: Trx, name: string, c: CardStyle) {
  const align = c.titleAlign ?? 'left';
  const config = ProductCardConfigSchema.parse({
    h: 'auto',
    w: 'full',
    alignSelfX: 'stretch',
    alignSelfY: 'top',
    padding: c.padding ?? pad('sm', 'sm', 'md'),
    surfaceTheme: c.surface,
    borderRadius: c.radius,
    thumbnail: {
      url: '{{product.media.0.url}}',
      ratio: c.ratio,
      fit: c.fit ?? 'cover',
    },
    content: {
      layout: 'simple',
      header: {
        title: text('{{product.title}}', 'colorTextPrimary', 'semibold', align),
        ...(c.subtitle === 'brand'
          ? {
              subtitle: text(
                '{{product.brand.name}}',
                'colorTextSecondary',
                'normal',
                align,
              ),
            }
          : {}),
      },
      body: [
        ...(c.description
          ? [
              {
                type: 'description',
                value: '{{product.description}}',
                style: {
                  ...style('colorTextSecondary', 'normal'),
                  textAlign: align,
                },
              },
            ]
          : []),
        {
          type: 'priceTag',
          value: '{{product.unitPrice}}',
          currency: '{{product.currency}}',
          unit: '{{product.unit}}',
          format: {
            showUnit: true,
            showCurrency: true,
            unitSeparator: c.separator,
          },
          style: {
            color: {
              ...style(c.priceColor ?? 'colorPrimary', 'bold'),
              textAlign: align,
            },
            unitColor: style('colorTextSecondary', 'normal'),
          },
        },
      ],
    },
  });
  return insertComponent(trx, 'commerce', 'PRODUCT_CARD', name, config);
}

type Responsive<T> = { desktop: T; tablet: T; mobile: T };

async function productGrid(
  trx: Trx,
  name: string,
  card: CardStyle,
  dataSource: Record<string, unknown>,
  layout:
    | { type: 'pagination'; pageSize: number }
    | { type: 'infinite_scroll' },
  cols: Responsive<number>,
  box: {
    surface?: Surface;
    padding?: ReturnType<typeof pad>;
    radius?: number;
  } = {},
) {
  const templateId = await productCard(trx, `${name} · thẻ sản phẩm`, card);
  const config = CollectionGridConfigSchema.parse({
    h: 'auto',
    w: 'full',
    alignSelfX: 'stretch',
    alignSelfY: 'top',
    padding: box.padding ?? pad('none', 'lg', 'md'),
    surfaceTheme: box.surface ?? {},
    ...(box.radius !== undefined ? { borderRadius: box.radius } : {}),
    cols,
    gap: { desktop: 24, tablet: 16, mobile: 12 },
    dataSource,
    layout: layout.type,
    ...(layout.type === 'pagination' ? { pageSize: layout.pageSize } : {}),
  });
  return insertComponent(trx, 'repeater', 'COLLECTION_GRID', name, config, {
    item_template_id: templateId,
  });
}

/** A rich-text tile for grids: fills its cell, with a surface and rounded corners. */
const tile = (
  surface: Surface,
  radius = 20,
  extra: Record<string, unknown> = {},
) => ({
  h: 'full',
  alignSelfY: 'stretch',
  surfaceTheme: surface,
  borderRadius: radius,
  padding: pad('lg'),
  ...extra,
});

const bento = (colSpan: Responsive<number>, rowSpan: Responsive<number>) => ({
  colSpan,
  rowSpan,
});

type GridOptions = {
  layout?: 'UNIFORM' | 'BENTO';
  cols: Responsive<number>;
  rows: Responsive<number>;
  gap?: Responsive<number>;
  rowHeight?: Responsive<Record<string, unknown>>;
  padding?: ReturnType<typeof pad>;
  surface?: Surface;
  radius?: number;
  dense?: boolean;
  /** Extra placement keys (w, alignSelfX, colSpan…) */
  extra?: Record<string, unknown>;
  slotsByBreakpoint?: Partial<
    Record<'desktop' | 'tablet' | 'mobile', number[]>
  >;
};

async function gridOf(
  trx: Trx,
  name: string,
  childIds: string[],
  o: GridOptions,
) {
  const id = await insertComponent(
    trx,
    'composite',
    'GRID',
    name,
    grid(name, {
      layout: o.layout ?? 'UNIFORM',
      cols: o.cols,
      rows: o.rows,
      gap: o.gap ?? { desktop: 24, tablet: 20, mobile: 16 },
      ...(o.rowHeight ? { rowHeight: o.rowHeight } : {}),
      padding: o.padding ?? pad('none'),
      surfaceTheme: o.surface ?? {},
      borderRadius: o.radius ?? 0,
      densePacking: o.dense ?? false,
      ...o.extra,
    }),
  );
  await placeChildren(trx, id, childIds, o.slotsByBreakpoint);
  return id;
}

const same = <T>(value: T): Responsive<T> => ({
  desktop: value,
  tablet: value,
  mobile: value,
});

// Rows as tall as their content (a thin announcement strip stays thin)
const AUTO_ROWS = same({ mode: 'auto', minHeightPx: 0 });

/** A one-column page: every section stacked, full width. */
const pageStack = (
  trx: Trx,
  name: string,
  childIds: string[],
  padding = pad('none', 'none', 'lg'),
) =>
  gridOf(trx, name, childIds, {
    cols: same(1),
    rows: same(childIds.length),
    rowHeight: AUTO_ROWS,
    gap: { desktop: 40, tablet: 32, mobile: 24 },
    padding,
  });

const heading = (
  trx: Trx,
  name: string,
  eyebrow: string,
  title: string,
  align: 'left' | 'center' = 'left',
) =>
  richText(
    trx,
    name,
    `<p style="text-align: ${align};"><strong>${eyebrow}</strong></p><h2 style="text-align: ${align};">${title}</h2>`,
    { padding: pad('none', 'lg') },
  );

// ---------------------------------------------------------------------------------------------
// Product card styles used across the store
// ---------------------------------------------------------------------------------------------

const CARD_CLASSIC: CardStyle = {
  ratio: '4:5',
  radius: 18,
  surface: { backgroundColor: 'colorSurface' },
  separator: '/',
};
const CARD_STORY: CardStyle = {
  ratio: '3:2',
  radius: 14,
  surface: {},
  padding: pad('none', 'none', 'md'),
  description: true,
  separator: 'per',
};
const CARD_MINI: CardStyle = {
  ratio: '1:1',
  fit: 'cover',
  radius: 24,
  surface: {},
  padding: pad('sm'),
  titleAlign: 'center',
  separator: '/',
  priceColor: 'colorSecondary',
};

// ---------------------------------------------------------------------------------------------
// v2 · Mùa Trung Thu 2026 (live)
// ---------------------------------------------------------------------------------------------

async function midAutumnHome(trx: Trx, releaseId: string, imageUrl: ImageUrl) {
  const announcement = await richText(
    trx,
    'Dải thông báo',
    '<p style="text-align: center;"><strong>Mùa Trung Thu 2026</strong> · Miễn phí giao hàng cho đơn từ 500.000đ · Nhận đặt khuôn in chữ theo yêu cầu đến 20/9</p>',
    {
      surfaceTheme: { backgroundColor: 'colorSecondary' },
      padding: pad('sm', 'md'),
    },
  );

  const banner = await hero(
    trx,
    'Banner Trung Thu',
    {
      image: 'recipe-banh-trung-thu-thap-cam',
      mobileImage: 'recipe-banh-deo-hat-sen',
      alt: 'Bánh trung thu nhân thập cẩm vừa nướng xong',
      eyebrow: 'MÙA TRĂNG 2026',
      title: 'Tự tay làm bánh trung thu cho cả nhà',
      subtitle:
        'Bột bánh dẻo, nhân đậu xanh, hạt sen, trứng muối và khuôn lò xo – đủ bộ để mẻ bánh đầu tiên đã đẹp.',
      position: 'middle-left',
      size: 'impact',
      aspect: { desktop: '21:9', tablet: '16:9', mobile: '9:16' },
      textColor: 'colorPrimaryForeground',
      overlay: { type: 'solid', color: '#18181b', opacity: 55 },
      primary: {
        label: 'Mua nguyên liệu',
        url: '/collections/banh-trung-thu',
        style: 'solid',
        surfaceTheme: { backgroundColor: 'colorAccent' },
      },
      secondary: {
        label: 'Đọc cẩm nang',
        url: '/cam-nang',
        style: 'solid',
        surfaceTheme: { backgroundColor: 'colorSurface' },
      },
    },
    imageUrl,
  );

  // Why Hoa Sen: a bento mosaic of rich-text tiles on every surface
  const tiles = [
    await richText(
      trx,
      'Ô lớn: nguyên liệu tuyển chọn',
      '<h2>Nguyên liệu tuyển chọn từng mẻ</h2><p>Đậu xanh cà vỏ, hạt sen thông tim, lòng đỏ muối hút chân không – chúng tôi dùng đúng những thứ này cho lò bánh của mình mỗi mùa trăng.</p>',
      tile(
        { backgroundColor: 'colorPrimary' },
        24,
        bento(
          { desktop: 2, tablet: 2, mobile: 1 },
          { desktop: 2, tablet: 1, mobile: 1 },
        ),
      ),
    ),
    await richText(
      trx,
      'Ô: giao nhanh',
      '<h3>Giao trong 2 giờ</h3><p>Nội thành TP.HCM, đơn trước 15:00.</p>',
      tile({ backgroundColor: 'colorAccent' }, 24, bento(same(1), same(1))),
    ),
    await richText(
      trx,
      'Ô: khuôn bảo hành',
      '<h3>Khuôn bảo hành 12 tháng</h3><p>Lò xo gãy, đổi khuôn mới.</p>',
      tile({ backgroundColor: 'colorSurface' }, 24, bento(same(1), same(1))),
    ),
    await richText(
      trx,
      'Ô rộng: lớp học',
      '<h3>Lớp làm bánh cuối tuần</h3><p>Mỗi thứ Bảy tháng 8 và 9, học làm bánh dẻo và bánh nướng cùng thợ của tiệm. Mua từ 300.000đ được tặng một suất.</p>',
      tile(
        { backgroundColor: 'colorSecondary' },
        24,
        bento({ desktop: 2, tablet: 2, mobile: 1 }, same(1)),
      ),
    ),
  ];
  const whyGrid = await gridOf(trx, 'Vì sao chọn Hoa Sen', tiles, {
    layout: 'BENTO',
    cols: { desktop: 4, tablet: 2, mobile: 1 },
    rows: { desktop: 2, tablet: 3, mobile: 4 },
    rowHeight: {
      desktop: { mode: 'fixed', baseHeightPx: 170 },
      tablet: { mode: 'fixed', baseHeightPx: 170 },
      mobile: { mode: 'auto', minHeightPx: 120 },
    },
    dense: true,
    gap: { desktop: 20, tablet: 16, mobile: 12 },
    padding: pad('none', 'lg'),
    slotsByBreakpoint: {
      desktop: [1, 3, 4, 7],
      tablet: [1, 3, 4, 5],
      mobile: [1, 2, 3, 4],
    },
  });

  // Mooncake collection, classic tall cards
  const mooncakeTitle = await heading(
    trx,
    'Tiêu đề bộ sưu tập Trung Thu',
    'BỘ SƯU TẬP',
    'Nguyên liệu bánh trung thu',
  );
  const mooncakeGrid = await productGrid(
    trx,
    'Bộ sưu tập bánh trung thu',
    CARD_CLASSIC,
    { type: 'collection', collectionSlug: 'banh-trung-thu' },
    { type: 'pagination', pageSize: 4 },
    { desktop: 4, tablet: 3, mobile: 2 },
  );

  // Promo split: a compact hero next to a text panel (a grid nested in the page grid)
  const promoHero = await hero(
    trx,
    'Banner nhỏ: bánh dẻo',
    {
      image: 'recipe-banh-deo-hat-sen',
      alt: 'Bánh dẻo nhân hạt sen trắng mịn',
      title: 'Bánh dẻo hạt sen',
      subtitle: 'Vỏ mềm, nhân bùi',
      position: 'bottom-left',
      ctaPosition: 'top-right',
      mobileCtaPosition: 'top-right',
      mobilePosition: 'bottom-left',
      size: 'compact',
      aspect: { desktop: '4:3', tablet: '4:3', mobile: '4:3' },
      textColor: 'colorPrimaryForeground',
      overlay: { type: 'gradient', color: 'colorSecondary', opacity: 80 },
      primary: {
        label: 'Bột bánh dẻo',
        url: '/products/bot-banh-deo-hoasen-500g',
        style: 'solid',
        surfaceTheme: { backgroundColor: 'colorSurface' },
        size: 'sm',
      },
      borderRadius: 24,
      padding: pad('md'),
    },
    imageUrl,
  );
  const promoText = await richText(
    trx,
    'Công thức bánh dẻo',
    '<p><strong>CÔNG THỨC CỦA TIỆM</strong></p><h2>Bánh dẻo hạt sen 6 bước</h2><p>Nấu nước đường với lá dứa, nhào bột bánh dẻo khi nước còn ấm, bọc nhân hạt sen sên nhuyễn rồi nén khuôn. Để bánh nghỉ một đêm cho vỏ ráo mặt.</p><p><em>Mẹo: phủ một lớp bột áo mỏng vào khuôn để bánh ra khuôn sắc nét.</em></p>',
    tile({ backgroundColor: 'colorSurface' }, 24, {
      alignSelfY: 'center',
      padding: pad('lg'),
    }),
  );
  const promo = await gridOf(
    trx,
    'Khối công thức nổi bật',
    [promoHero, promoText],
    {
      cols: { desktop: 2, tablet: 2, mobile: 1 },
      rows: { desktop: 1, tablet: 1, mobile: 2 },
      rowHeight: AUTO_ROWS,
      gap: { desktop: 32, tablet: 20, mobile: 16 },
      padding: pad('none', 'lg'),
    },
  );

  // Tools: query by tag, wide cards with description, on a coloured band
  const toolsTitle = await richText(
    trx,
    'Tiêu đề dụng cụ',
    '<h2 style="text-align: center;">Dụng cụ cho mẻ bánh đẹp</h2><p style="text-align: center;">Khuôn lò xo nhiều cỡ, cọ silicone quét trứng – bền, dễ rửa.</p>',
    {
      surfaceTheme: { backgroundColor: 'colorSurface' },
      padding: pad('lg', 'lg', 'none'),
    },
  );
  const toolsGrid = await productGrid(
    trx,
    'Dụng cụ làm bánh',
    CARD_STORY,
    { type: 'query', tags: ['dung-cu'], sort: 'price_asc' },
    { type: 'pagination', pageSize: 3 },
    { desktop: 3, tablet: 2, mobile: 1 },
    {
      surface: { backgroundColor: 'colorSurface' },
      padding: pad('md', 'lg', 'lg'),
    },
  );
  const toolsBand = await gridOf(trx, 'Dải dụng cụ', [toolsTitle, toolsGrid], {
    cols: same(1),
    rows: same(2),
    rowHeight: AUTO_ROWS,
    gap: same(0),
    surface: { backgroundColor: 'colorSurface' },
  });

  // Small-price picks: round thumbnails, 6 per row
  const cheapTitle = await heading(
    trx,
    'Tiêu đề dưới 50 nghìn',
    'MUA KÈM',
    'Dưới 50.000đ',
    'center',
  );
  const cheapGrid = await productGrid(
    trx,
    'Sản phẩm dưới 50.000đ',
    CARD_MINI,
    { type: 'query', maxPrice: 50000, sort: 'price_asc', inStockOnly: true },
    { type: 'pagination', pageSize: 6 },
    { desktop: 6, tablet: 3, mobile: 2 },
  );

  const bestTitle = await heading(
    trx,
    'Tiêu đề bán chạy',
    'ĐƯỢC MUA NHIỀU',
    'Bán chạy tuần này',
  );
  const bestGrid = await productGrid(
    trx,
    'Bán chạy',
    { ...CARD_CLASSIC, ratio: '1:1', surface: {}, subtitle: undefined },
    { type: 'preset', preset: 'best_sellers' },
    { type: 'pagination', pageSize: 4 },
    { desktop: 4, tablet: 2, mobile: 2 },
  );

  // FAQ: one tile per question, 2 × 2 on desktop
  const faqItems: Array<[string, string]> = [
    [
      'Lòng đỏ muối giữ được bao lâu?',
      'Hút chân không, để ngăn mát được 30 ngày. Nướng sơ 5 phút với chút rượu trước khi bọc nhân.',
    ],
    [
      'Đậu xanh có cần ngâm không?',
      'Ngâm 3–4 tiếng rồi hấp chín, xay khi còn nóng để nhân mịn.',
    ],
    [
      'Khuôn 100g hay 150g?',
      'Khuôn 100g hợp làm quà biếu nhiều người; 150g cho bánh nướng nhân thập cẩm dày nhân.',
    ],
    [
      'Tiệm có nhận làm sẵn không?',
      'Có, đặt trước 3 ngày qua mục đặt định kỳ trên Bakers Marketplace.',
    ],
  ];
  const faqTiles: string[] = [];
  for (const [index, [question, answer]] of faqItems.entries()) {
    faqTiles.push(
      await richText(
        trx,
        `Hỏi đáp ${index + 1}`,
        `<h4>${question}</h4><p>${answer}</p>`,
        tile({ backgroundColor: 'colorSurface' }, 16, {
          padding: pad('md', 'lg'),
        }),
      ),
    );
  }
  const faq = await gridOf(trx, 'Câu hỏi thường gặp', faqTiles, {
    cols: { desktop: 2, tablet: 2, mobile: 1 },
    rows: { desktop: 2, tablet: 2, mobile: 4 },
    rowHeight: AUTO_ROWS,
    gap: { desktop: 16, tablet: 12, mobile: 12 },
    padding: pad('none', 'lg'),
  });
  const faqTitle = await heading(
    trx,
    'Tiêu đề hỏi đáp',
    'HỎI NHANH',
    'Câu hỏi thường gặp',
  );

  const children = [
    announcement,
    banner,
    whyGrid,
    mooncakeTitle,
    mooncakeGrid,
    promo,
    toolsBand,
    cheapTitle,
    cheapGrid,
    bestTitle,
    bestGrid,
    faqTitle,
    faq,
  ];
  const root = await gridOf(trx, 'Trang chủ Trung Thu', children, {
    cols: same(1),
    rows: same(children.length),
    rowHeight: AUTO_ROWS,
    gap: { desktop: 40, tablet: 32, mobile: 24 },
    padding: pad('none', 'none', 'lg'),
  });
  await insertPage(trx, releaseId, 'HOME', 'Trang chủ', 'home', root);
}

async function midAutumnCollection(
  trx: Trx,
  releaseId: string,
  imageUrl: ImageUrl,
) {
  const banner = await hero(
    trx,
    'Banner danh mục',
    {
      image: 'recipe-chiffon-la-dua-cot-dua',
      alt: 'Bánh chiffon lá dứa cốt dừa',
      title: 'Tất cả sản phẩm',
      subtitle: 'Nguyên liệu, dụng cụ và đồ khô cho mùa bánh.',
      position: 'middle-center',
      mobilePosition: 'middle-center',
      size: 'compact',
      aspect: { desktop: '21:9', tablet: '21:9', mobile: '16:9' },
      textColor: 'colorPrimaryForeground',
      overlay: { type: 'solid', color: '#18181b', opacity: 55 },
    },
    imageUrl,
  );
  const hints = await gridOf(
    trx,
    'Gợi ý lọc',
    [
      await richText(
        trx,
        'Gợi ý: nguyên liệu',
        '<h4>Nguyên liệu</h4><p>Bột, nhân, nước đường, trứng muối.</p>',
        tile({ backgroundColor: 'colorSurface' }, 16, { padding: pad('md') }),
      ),
      await richText(
        trx,
        'Gợi ý: dụng cụ',
        '<h4>Dụng cụ</h4><p>Khuôn lò xo, cọ quét silicone.</p>',
        tile({ backgroundColor: 'colorAccent' }, 16, { padding: pad('md') }),
      ),
      await richText(
        trx,
        'Gợi ý: hàng mới',
        '<h4>Hàng mới về</h4><p>Mè trắng rang, lá dứa tươi mỗi sáng.</p>',
        tile({ backgroundColor: 'colorSecondary' }, 16, { padding: pad('md') }),
      ),
    ],
    {
      cols: { desktop: 3, tablet: 3, mobile: 1 },
      rows: { desktop: 1, tablet: 1, mobile: 3 },
      rowHeight: AUTO_ROWS,
      gap: { desktop: 16, tablet: 12, mobile: 8 },
      padding: pad('none', 'lg'),
    },
  );
  const list = await productGrid(
    trx,
    'Danh sách sản phẩm (cuộn vô hạn)',
    { ...CARD_CLASSIC, ratio: '1:1', subtitle: 'brand' },
    { type: 'route', mode: 'route_query' },
    { type: 'infinite_scroll' },
    { desktop: 4, tablet: 3, mobile: 2 },
  );
  const root = await pageStack(trx, 'Trang danh mục Trung Thu', [
    banner,
    hints,
    list,
  ]);
  await insertPage(
    trx,
    releaseId,
    'COLLECTION',
    'Sản phẩm',
    'collections',
    root,
  );
}

async function midAutumnProduct(trx: Trx, releaseId: string) {
  const details = ProductDetailsConfigSchema.parse({
    h: 'auto',
    w: 'full',
    alignSelfX: 'stretch',
    alignSelfY: 'top',
    padding: pad('lg'),
    surfaceTheme: {},
    borderRadius: 0,
    layout: { desktop: 'split', tablet: 'stacked', mobile: 'stacked' },
    mediaPosition: 'right',
    splitRatio: { desktop: '40:60', tablet: '50:50', mobile: '50:50' },
    gap: { desktop: 56, tablet: 32, mobile: 20 },
    stickyDetails: false,
    gallery: {
      aspectRatio: { desktop: '4:5', tablet: '4:3', mobile: '1:1' },
      fit: 'cover',
      thumbnailPosition: {
        desktop: 'bottom',
        tablet: 'bottom',
        mobile: 'none',
      },
      enableZoom: true,
      borderRadius: 28,
    },
    content: {
      title: style('colorTextPrimary', 'extrabold'),
      brand: { show: true, style: style('colorSecondary', 'bold') },
      price: {
        format: { showUnit: true, showCurrency: true, unitSeparator: 'per' },
        style: {
          color: style('colorPrimary', 'extrabold'),
          unitColor: style('colorTextSecondary'),
        },
      },
      // Products have no rating yet: the component would show a made-up 5/5
      ratings: { show: false, ratingType: 'numeral', color: 'colorAccent' },
      stock: { show: true, showExactCount: false },
      expirationDate: { show: true, style: style('colorTextSecondary') },
      description: { show: true, style: style('colorTextPrimary') },
      notes: {
        show: true,
        layout: 'list',
        heading: 'Mẹo dùng từ thợ bánh',
        style: style('colorTextPrimary'),
      },
      showTags: false,
      showCollections: true,
    },
    actions: {
      showQuantitySelector: true,
      itemNote: { show: false, placeholder: 'Ghi chú cho món hàng…' },
      addToCartButton: {
        label: 'Cho vào giỏ',
        style: 'solid',
        surfaceTheme: { backgroundColor: 'colorAccent' },
        padding: pad('sm', 'lg'),
        border: 'none',
        borderRadius: 'md',
        size: { desktop: 'lg', tablet: 'lg', mobile: 'md' },
      },
    },
  });
  const detailsId = await insertComponent(
    trx,
    'commerce',
    'PRODUCT_DETAILS',
    'Chi tiết sản phẩm',
    details,
  );

  const promises = await gridOf(
    trx,
    'Cam kết của tiệm',
    [
      await richText(
        trx,
        'Cam kết: đổi trả',
        '<h4>Đổi trả 7 ngày</h4><p>Hàng lỗi, sai mẫu được đổi miễn phí.</p>',
        tile({ backgroundColor: 'colorSurface' }, 16, { padding: pad('md') }),
      ),
      await richText(
        trx,
        'Cam kết: đóng gói',
        '<h4>Đóng gói chống ẩm</h4><p>Đồ khô hút ẩm, đồ lạnh có túi đá gel.</p>',
        tile({ backgroundColor: 'colorSurface' }, 16, { padding: pad('md') }),
      ),
      await richText(
        trx,
        'Cam kết: tư vấn',
        '<h4>Hỏi thợ bánh</h4><p>Nhắn tin cho tiệm để được gợi ý công thức.</p>',
        tile({ backgroundColor: 'colorSurface' }, 16, { padding: pad('md') }),
      ),
    ],
    {
      cols: { desktop: 3, tablet: 3, mobile: 1 },
      rows: { desktop: 1, tablet: 1, mobile: 3 },
      rowHeight: AUTO_ROWS,
      gap: { desktop: 16, tablet: 12, mobile: 8 },
      padding: pad('none', 'lg'),
    },
  );
  const alsoTitle = await heading(
    trx,
    'Tiêu đề mua kèm',
    'MÙA TRĂNG',
    'Thường mua kèm cho mẻ bánh',
  );
  const also = await productGrid(
    trx,
    'Thường mua kèm',
    CARD_MINI,
    { type: 'query', tags: ['trung-thu'] },
    { type: 'pagination', pageSize: 6 },
    { desktop: 6, tablet: 3, mobile: 2 },
  );
  const root = await pageStack(trx, 'Trang sản phẩm Trung Thu', [
    detailsId,
    promises,
    alsoTitle,
    also,
  ]);
  await insertPage(
    trx,
    releaseId,
    'PRODUCT',
    'Chi tiết sản phẩm',
    'products',
    root,
  );
}

async function midAutumnAbout(trx: Trx, releaseId: string, imageUrl: ImageUrl) {
  const banner = await hero(
    trx,
    'Banner giới thiệu',
    {
      image: 'recipe-banh-mi-hoa-cuc',
      alt: 'Ổ bánh mì hoa cúc vàng óng trên bàn gỗ',
      eyebrow: 'TỪ 2012',
      title: 'Một lò bánh gia đình ở Quận 3',
      subtitle:
        'Mười bốn mùa trăng, vẫn nướng bánh bằng lò điện nhỏ và khuôn gỗ của bà.',
      position: 'bottom-right',
      mobilePosition: 'bottom-center',
      size: 'large',
      aspect: { desktop: '16:9', tablet: '4:3', mobile: '4:5' },
      textColor: 'colorPrimaryForeground',
      eyebrowColor: 'colorAccent',
      overlay: { type: 'gradient', color: 'colorSecondary', opacity: 85 },
      focalPoint: { x: 0.4, y: 0.5 },
    },
    imageUrl,
  );
  const story = await richText(
    trx,
    'Câu chuyện',
    '<h2>Câu chuyện của Hoa Sen</h2><p>Hoa Sen bắt đầu từ căn bếp nhỏ của gia đình, nơi mỗi mùa trung thu cả nhà cùng sên nhân đậu xanh và nén từng chiếc bánh dẻo. Khách quen hỏi mua nguyên liệu nhiều đến mức chúng tôi mở luôn một góc bán bột, nhân và khuôn.</p><p>Đến nay, tiệm vẫn tự rang mè, tự nấu nước đường và chọn từng mẻ đậu – để bạn làm bánh ở nhà cũng thơm như ở lò.</p>',
    { w: 'lg', alignSelfX: 'center', padding: pad('md', 'lg') },
  );
  const milestones = await gridOf(
    trx,
    'Cột mốc',
    [
      await richText(
        trx,
        'Cột mốc 2012',
        '<h3>2012</h3><p>Mẻ bánh dẻo đầu tiên bán cho hàng xóm.</p>',
        tile(
          { backgroundColor: 'colorSurface' },
          20,
          bento({ desktop: 1, tablet: 1, mobile: 1 }, same(1)),
        ),
      ),
      await richText(
        trx,
        'Cột mốc 2018',
        '<h3>2018</h3><p>Mở góc nguyên liệu: bột, nhân, nước đường tự nấu.</p>',
        tile(
          { backgroundColor: 'colorAccent' },
          20,
          bento({ desktop: 1, tablet: 1, mobile: 1 }, same(1)),
        ),
      ),
      await richText(
        trx,
        'Cột mốc 2024',
        '<h2>2024</h2><p>Lên Bakers Marketplace, giao nguyên liệu khắp cả nước và mở lớp làm bánh cuối tuần.</p>',
        tile(
          { backgroundColor: 'colorPrimary' },
          20,
          bento(
            { desktop: 2, tablet: 2, mobile: 1 },
            { desktop: 2, tablet: 1, mobile: 1 },
          ),
        ),
      ),
      await richText(
        trx,
        'Cột mốc 2026',
        '<h3>2026</h3><p>Ra mắt khuôn lò xo mang thương hiệu Hoa Sen.</p>',
        tile(
          { backgroundColor: 'colorSecondary' },
          20,
          bento({ desktop: 2, tablet: 2, mobile: 1 }, same(1)),
        ),
      ),
    ],
    {
      layout: 'BENTO',
      cols: { desktop: 4, tablet: 2, mobile: 1 },
      rows: { desktop: 2, tablet: 3, mobile: 4 },
      rowHeight: {
        desktop: { mode: 'fixed', baseHeightPx: 150 },
        tablet: { mode: 'fixed', baseHeightPx: 150 },
        mobile: { mode: 'auto', minHeightPx: 100 },
      },
      dense: true,
      gap: { desktop: 16, tablet: 12, mobile: 12 },
      padding: pad('none', 'lg'),
      slotsByBreakpoint: {
        desktop: [1, 2, 3, 5],
        tablet: [1, 2, 3, 5],
        mobile: [1, 2, 3, 4],
      },
    },
  );
  const contact = await richText(
    trx,
    'Liên hệ',
    '<h3 style="text-align: center;">Ghé tiệm</h3><p style="text-align: center;">Mở cửa 7:00 – 21:00 mỗi ngày · Lấy hàng tại tiệm hoặc giao tận nơi</p><p style="text-align: center;"><strong>Nhắn tin cho tiệm ngay trên Bakers Marketplace</strong></p>',
    {
      surfaceTheme: { backgroundColor: 'colorAccent' },
      borderRadius: 24,
      padding: pad('lg'),
      w: 'md',
      alignSelfX: 'center',
    },
  );
  const root = await pageStack(trx, 'Trang giới thiệu Trung Thu', [
    banner,
    story,
    milestones,
    contact,
  ]);
  await insertPage(trx, releaseId, 'ABOUT_US', 'Về chúng tôi', 'about', root);
}

/** A CUSTOM page (shows in the store header): a mooncake guide. */
async function midAutumnGuide(trx: Trx, releaseId: string, imageUrl: ImageUrl) {
  const banner = await hero(
    trx,
    'Banner cẩm nang',
    {
      image: 'recipe-banh-trung-thu-dau-xanh',
      alt: 'Bánh trung thu nhân đậu xanh cắt đôi',
      eyebrow: 'CẨM NANG',
      title: 'Làm bánh nướng lần đầu',
      subtitle: 'Bốn việc cần nhớ để vỏ bánh lên màu đẹp và không bị nứt.',
      position: 'top-center',
      mobilePosition: 'top-center',
      size: 'medium',
      aspect: { desktop: '21:9', tablet: '16:9', mobile: '4:5' },
      textColor: 'colorTextPrimary',
      eyebrowColor: 'colorPrimary',
      overlay: { type: 'solid', color: 'colorBackground', opacity: 60 },
      primary: {
        label: 'Mua đủ bộ',
        url: '/products?tags=trung-thu',
        style: 'solid',
        surfaceTheme: { backgroundColor: 'colorPrimary' },
      },
      secondary: {
        label: 'Xem dụng cụ',
        url: '/products?tags=dung-cu',
        style: 'ghost',
        surfaceTheme: { backgroundColor: 'colorSecondary' },
      },
      ctaPosition: 'bottom-center',
    },
    imageUrl,
  );
  const steps = await gridOf(
    trx,
    'Bốn bước',
    [
      await richText(
        trx,
        'Bước 1',
        '<h1>01</h1><h4>Ủ vỏ đủ 4 giờ</h4><p>Nước đường, nước tro tàu và dầu trộn đều rồi mới cho bột, ủ kín để vỏ mềm dẻo.</p>',
        tile({ backgroundColor: 'colorSurface' }, 20),
      ),
      await richText(
        trx,
        'Bước 2',
        '<h1>02</h1><h4>Nhân khô vừa</h4><p>Nhân đậu xanh sên đến khi vo viên không dính tay.</p>',
        tile({ backgroundColor: 'colorSurface' }, 20),
      ),
      await richText(
        trx,
        'Bước 3',
        '<h1>03</h1><h4>Phun sương trước khi nướng</h4><p>Giúp bánh không nứt khi vào lò lần đầu.</p>',
        tile({ backgroundColor: 'colorSurface' }, 20),
      ),
      await richText(
        trx,
        'Bước 4',
        '<h1>04</h1><h4>Quét trứng mỏng</h4><p>Dùng cọ silicone, quét hai lần mỏng thay vì một lần dày.</p>',
        tile({ backgroundColor: 'colorPrimary' }, 20),
      ),
    ],
    {
      cols: { desktop: 4, tablet: 2, mobile: 1 },
      rows: { desktop: 1, tablet: 2, mobile: 4 },
      rowHeight: AUTO_ROWS,
      gap: { desktop: 20, tablet: 16, mobile: 12 },
      padding: pad('none', 'lg'),
    },
  );
  const recipeSplit = await gridOf(
    trx,
    'Công thức nhân',
    [
      await richText(
        trx,
        'Nhân đậu xanh',
        '<h3>Nhân đậu xanh cổ truyền</h3><p>500g đậu xanh cà vỏ, 250g đường, 100ml dầu ăn không mùi, 50g bột bánh dẻo. Sên lửa nhỏ khoảng 40 phút.</p>',
        tile({}, 0, { padding: pad('md', 'lg') }),
      ),
      await richText(
        trx,
        'Nhân hạt sen',
        '<h3>Nhân hạt sen trứng muối</h3><p>300g hạt sen khô, 150g đường, 4 lòng đỏ muối nướng sơ. Hạt sen ninh mềm rồi xay mịn trước khi sên.</p>',
        tile({}, 0, { padding: pad('md', 'lg') }),
      ),
    ],
    {
      cols: { desktop: 2, tablet: 2, mobile: 1 },
      rows: { desktop: 1, tablet: 1, mobile: 2 },
      rowHeight: AUTO_ROWS,
      gap: { desktop: 24, tablet: 16, mobile: 0 },
      surface: { backgroundColor: 'colorSurface' },
      radius: 24,
      padding: pad('md'),
      extra: { w: 'lg', alignSelfX: 'center' },
    },
  );
  const shopTitle = await heading(
    trx,
    'Tiêu đề nguyên liệu cẩm nang',
    'CÓ SẴN TẠI TIỆM',
    'Nguyên liệu trong cẩm nang',
    'center',
  );
  const shop = await productGrid(
    trx,
    'Nguyên liệu trong cẩm nang',
    CARD_STORY,
    { type: 'query', tags: ['nguyen-lieu'], sort: 'newest' },
    { type: 'pagination', pageSize: 4 },
    { desktop: 4, tablet: 2, mobile: 1 },
  );
  const root = await pageStack(trx, 'Trang cẩm nang', [
    banner,
    steps,
    recipeSplit,
    shopTitle,
    shop,
  ]);
  await insertPage(
    trx,
    releaseId,
    'CUSTOM',
    'Cẩm nang Trung Thu',
    'cam-nang',
    root,
  );
}

// ---------------------------------------------------------------------------------------------
// v3 · Tết 2027 (draft, not active)
// ---------------------------------------------------------------------------------------------

async function tetHome(trx: Trx, releaseId: string, imageUrl: ImageUrl) {
  const banner = await hero(
    trx,
    'Banner Tết',
    {
      image: 'recipe-banh-bo-nuong-la-dua',
      alt: 'Bánh bò nướng lá dứa rỗ tổ ong',
      eyebrow: 'XUÂN ĐINH MÙI 2027',
      title: 'Bánh nhà làm cho mâm Tết',
      subtitle:
        'Bánh bò nướng, bánh gan, bánh da lợn – nguyên liệu đã chia sẵn theo công thức.',
      position: 'middle-center',
      ctaPosition: 'bottom-center',
      mobilePosition: 'middle-center',
      size: 'large',
      aspect: { desktop: '16:9', tablet: '16:9', mobile: '4:5' },
      textColor: 'colorSecondaryForeground',
      overlay: { type: 'solid', color: 'colorSecondary', opacity: 65 },
      primary: {
        label: 'Sắm Tết',
        url: '/products',
        style: 'solid',
        surfaceTheme: { backgroundColor: 'colorAccent' },
      },
      secondary: {
        label: 'Về tiệm',
        url: '/about',
        style: 'outline',
        surfaceTheme: { backgroundColor: 'colorAccent' },
      },
    },
    imageUrl,
  );
  const trio = await gridOf(
    trx,
    'Ba món Tết',
    [
      await hero(
        trx,
        'Ô Tết: bánh gan',
        {
          image: 'recipe-banh-gan-nuong',
          alt: 'Bánh gan nướng',
          title: 'Bánh gan nướng',
          subtitle: 'Béo mềm, thơm nước cốt dừa',
          position: 'bottom-left',
          mobilePosition: 'bottom-left',
          size: 'compact',
          aspect: same('4:5'),
          textColor: 'colorPrimaryForeground',
          overlay: { type: 'gradient', color: '#18181b', opacity: 85 },
          borderRadius: 4,
          padding: pad('md'),
        },
        imageUrl,
      ),
      await hero(
        trx,
        'Ô Tết: bánh da lợn',
        {
          image: 'recipe-banh-da-lon',
          alt: 'Bánh da lợn nhiều lớp',
          title: 'Bánh da lợn',
          subtitle: 'Chín lớp lá dứa – đậu xanh',
          position: 'bottom-left',
          mobilePosition: 'bottom-left',
          size: 'compact',
          aspect: same('4:5'),
          textColor: 'colorPrimaryForeground',
          overlay: { type: 'gradient', color: '#18181b', opacity: 85 },
          borderRadius: 4,
          padding: pad('md'),
        },
        imageUrl,
      ),
      await hero(
        trx,
        'Ô Tết: bánh khoai mì',
        {
          image: 'recipe-banh-khoai-mi-nuong',
          alt: 'Bánh khoai mì nướng vàng mặt',
          title: 'Bánh khoai mì nướng',
          subtitle: 'Dẻo, cháy cạnh',
          position: 'bottom-left',
          mobilePosition: 'bottom-left',
          size: 'compact',
          aspect: same('4:5'),
          textColor: 'colorPrimaryForeground',
          overlay: { type: 'gradient', color: '#18181b', opacity: 85 },
          borderRadius: 4,
          padding: pad('md'),
        },
        imageUrl,
      ),
    ],
    {
      cols: { desktop: 3, tablet: 3, mobile: 1 },
      rows: { desktop: 1, tablet: 1, mobile: 3 },
      rowHeight: AUTO_ROWS,
      gap: { desktop: 16, tablet: 12, mobile: 12 },
      padding: pad('none', 'lg'),
    },
  );
  const quote = await richText(
    trx,
    'Lời chúc',
    '<h2 style="text-align: center;"><em>“Bánh ngọt nhà làm, Tết thêm tròn vị”</em></h2>',
    { surfaceTheme: { backgroundColor: 'colorPrimary' }, padding: pad('lg') },
  );
  const allTitle = await heading(
    trx,
    'Tiêu đề hàng mới Tết',
    'HÀNG MỚI',
    'Vừa về kho',
    'center',
  );
  const all = await productGrid(
    trx,
    'Hàng mới về Tết',
    {
      ratio: '4:3',
      radius: 4,
      surface: { backgroundColor: 'colorSurface' },
      titleAlign: 'center',
      separator: '/',
    },
    { type: 'preset', preset: 'new_arrivals' },
    { type: 'pagination', pageSize: 8 },
    { desktop: 4, tablet: 3, mobile: 2 },
  );
  const root = await pageStack(trx, 'Trang chủ Tết', [
    banner,
    trio,
    quote,
    allTitle,
    all,
  ]);
  await insertPage(trx, releaseId, 'HOME', 'Trang chủ', 'home', root);
}

async function tetCollection(trx: Trx, releaseId: string) {
  const intro = await richText(
    trx,
    'Giới thiệu danh mục Tết',
    '<h1>Sắm Tết</h1><p>Lọc theo nhu cầu hoặc xem toàn bộ nguyên liệu, dụng cụ của tiệm.</p>',
    { padding: pad('lg', 'lg', 'none') },
  );
  const list = await productGrid(
    trx,
    'Danh sách sản phẩm Tết',
    {
      ratio: '4:3',
      radius: 4,
      surface: { backgroundColor: 'colorSurface' },
      titleAlign: 'center',
      separator: '/',
    },
    { type: 'route', mode: 'route_query' },
    { type: 'pagination', pageSize: 12 },
    { desktop: 4, tablet: 3, mobile: 2 },
  );
  const root = await pageStack(trx, 'Trang danh mục Tết', [intro, list]);
  await insertPage(
    trx,
    releaseId,
    'COLLECTION',
    'Sản phẩm',
    'collections',
    root,
  );
}

async function tetProduct(trx: Trx, releaseId: string) {
  const details = ProductDetailsConfigSchema.parse({
    h: 'auto',
    w: 'full',
    alignSelfX: 'stretch',
    alignSelfY: 'top',
    padding: pad('lg'),
    surfaceTheme: { backgroundColor: 'colorSurface' },
    borderRadius: 4,
    layout: { desktop: 'split', tablet: 'split', mobile: 'stacked' },
    mediaPosition: 'left',
    splitRatio: { desktop: '60:40', tablet: '50:50', mobile: '50:50' },
    gap: { desktop: 40, tablet: 24, mobile: 16 },
    stickyDetails: true,
    gallery: {
      aspectRatio: same('1:1'),
      fit: 'contain',
      thumbnailPosition: { desktop: 'left', tablet: 'left', mobile: 'bottom' },
      enableZoom: false,
      borderRadius: 4,
    },
    content: {
      title: style('colorSecondary', 'bold'),
      brand: { show: false, style: style('colorTextSecondary') },
      price: {
        format: { showUnit: true, showCurrency: true, unitSeparator: '/' },
        style: {
          color: style('colorPrimary', 'bold'),
          unitColor: style('colorTextSecondary'),
        },
      },
      ratings: { show: false, ratingType: 'stars', color: 'colorAccent' },
      stock: { show: true, showExactCount: true },
      expirationDate: { show: false, style: style('colorTextSecondary') },
      description: { show: true, style: style('colorTextPrimary') },
      notes: {
        show: true,
        layout: 'accordion',
        heading: 'Lưu ý',
        style: style('colorTextPrimary', 'semibold'),
      },
      showTags: true,
      showCollections: false,
    },
    actions: {
      showQuantitySelector: true,
      itemNote: { show: true, placeholder: 'Ví dụ: gói quà Tết' },
      addToCartButton: {
        label: 'Thêm vào giỏ Tết',
        style: 'solid',
        surfaceTheme: { backgroundColor: 'colorPrimary' },
        padding: pad('sm', 'lg'),
        border: 'none',
        borderRadius: 'md',
        size: same('lg'),
      },
    },
  });
  const detailsId = await insertComponent(
    trx,
    'commerce',
    'PRODUCT_DETAILS',
    'Chi tiết sản phẩm Tết',
    details,
  );
  const root = await pageStack(
    trx,
    'Trang sản phẩm Tết',
    [detailsId],
    pad('lg', 'md'),
  );
  await insertPage(
    trx,
    releaseId,
    'PRODUCT',
    'Chi tiết sản phẩm',
    'products',
    root,
  );
}

async function tetAbout(trx: Trx, releaseId: string) {
  const about = await richText(
    trx,
    'Giới thiệu Tết',
    '<h1>Hoa Sen Bakery</h1><p>Tết này tiệm chuẩn bị sẵn các gói nguyên liệu chia theo công thức: chỉ cần trộn, hấp hoặc nướng.</p><p>Nhận đơn đến 25 tháng Chạp, giao trước 28 Tết.</p>',
    {
      w: 'lg',
      alignSelfX: 'center',
      surfaceTheme: { backgroundColor: 'colorSurface' },
      borderRadius: 4,
      padding: pad('lg'),
    },
  );
  const root = await pageStack(
    trx,
    'Trang giới thiệu Tết',
    [about],
    pad('lg', 'md'),
  );
  await insertPage(trx, releaseId, 'ABOUT_US', 'Về chúng tôi', 'about', root);
}

// ---------------------------------------------------------------------------------------------

async function insertRelease(
  trx: Trx,
  storefrontId: string,
  version: number,
  name: string,
  isActive: boolean,
  palette: Palette,
  fonts: Typography,
) {
  const [release] = await trx('storefront_releases')
    .insert({
      storefront_id: storefrontId,
      version,
      display_name: name,
      is_active: isActive,
    })
    .returning(['id']);
  await seedThemeSettings(trx, release.id, { palette, typography: fonts });
  return release.id as string;
}

/**
 * Adds the v2 (live) and v3 (draft) releases to Hoa Sen's storefront. The base seed's release
 * stays as an older version.
 */
export async function seedHoaSenStorefront(
  trx: Trx,
  storefrontId: string,
  imageUrl: ImageUrl,
) {
  const latest = await trx('storefront_releases')
    .where({ storefront_id: storefrontId })
    .max('version as max')
    .first();
  const nextVersion = Number(latest?.max ?? 0) + 1;

  await trx('storefront_releases')
    .where({ storefront_id: storefrontId })
    .update({ is_active: false });

  const live = await insertRelease(
    trx,
    storefrontId,
    nextVersion,
    'Mùa Trung Thu 2026',
    true,
    MID_AUTUMN_PALETTE,
    typography('Newsreader', 'Lexend', 700, -0.02),
  );
  await midAutumnHome(trx, live, imageUrl);
  await midAutumnCollection(trx, live, imageUrl);
  await midAutumnProduct(trx, live);
  await midAutumnAbout(trx, live, imageUrl);
  await midAutumnGuide(trx, live, imageUrl);

  const draft = await insertRelease(
    trx,
    storefrontId,
    nextVersion + 1,
    'Tết 2027 (bản nháp)',
    false,
    TET_PALETTE,
    typography('Merriweather', 'Open Sans', 900, 0),
  );
  await tetHome(trx, draft, imageUrl);
  await tetCollection(trx, draft);
  await tetProduct(trx, draft);
  await tetAbout(trx, draft);
}
