import type { Knex } from 'knex';
// Load the layout model graph from its entry first (as the app does): the schemas import each
// other in a cycle, and starting from a leaf module hits it before it is initialised.
import '../../models/layout-components/layout-components.model.js';
import { HeroBannerConfigSchema } from '../../models/layout-components/commerce/hero-banner-commerce-components.model.js';
import { ProductCardConfigSchema } from '../../models/layout-components/commerce/product-card-commerce-components.model.js';
import { ProductDetailsConfigSchema } from '../../models/layout-components/commerce/product-details-commerce-components.model.js';
import { GridConfigSchema } from '../../models/layout-components/composite/grid-composite-components.model.js';
import { RichTextConfigSchema } from '../../models/layout-components/leaf/rich-text-leaf-components.model.js';
import { CollectionGridConfigSchema } from '../../models/layout-components/repeater/collection-grid-repeater-components.mode.js';

// Storefront seed: one published release per shop with Home, Collection, Product and About pages.
// Every config is parsed with the same zod schema the editor saves with, so a seeded page can be
// opened in the storefront editor and saved again without a validation error.

const BREAKPOINTS = ['mobile', 'tablet', 'desktop'] as const;

export type Position =
  | 'top-left'
  | 'top-center'
  | 'top-right'
  | 'middle-left'
  | 'middle-center'
  | 'middle-right'
  | 'bottom-left'
  | 'bottom-center'
  | 'bottom-right';
export type Surface = {
  backgroundColor?:
    | 'colorBackground'
    | 'colorSurface'
    | 'colorPrimary'
    | 'colorSecondary'
    | 'colorAccent';
  foregroundColor?:
    | 'colorTextPrimary'
    | 'colorTextSecondary'
    | 'colorPrimary'
    | 'colorSecondary'
    | 'colorAccent'
    | 'colorPrimaryForeground'
    | 'colorSecondaryForeground'
    | 'colorAccentForeground';
};

export type StorefrontPalette = {
  background: string;
  surface: string;
  border: string;
  textPrimary: string;
  textSecondary: string;
  primary: string;
  primaryForeground: string;
  secondary: string;
  secondaryForeground: string;
  accent: string;
  accentForeground: string;
};

export type StorefrontTypography = {
  headingFont: string;
  bodyFont: string;
  headingWeight: number;
  bodyWeight: number;
  headingLineHeight: number;
  bodyLineHeight: number;
  headingLetterSpacing: number;
  bodyLetterSpacing: number;
};

export type StorefrontFeature = {
  /** Text tile (used when the feature has no image) */
  html: string;
  surface: Surface;
  /** Photo tile: a picture with the title and text laid over it */
  image?: string;
  alt?: string;
  title?: string;
  text?: string;
  /** Bento only */
  colSpan?: number;
  rowSpan?: number;
};

export type StorefrontSeed = {
  /** Fixed ids keep links stable between re-seeds (optional). */
  storefrontId?: string;
  releaseId?: string;
  releaseName: string;
  palette: StorefrontPalette;
  typography: StorefrontTypography;
  hero: {
    image: string;
    alt: string;
    eyebrow: string;
    title: string;
    subtitle: string;
    position: Position;
    /** Defaults to the bottom of the same column, so the buttons never cover the text. */
    ctaPosition?: Position;
    contentSize: 'compact' | 'medium' | 'large' | 'impact';
    aspect: '16:9' | '21:9' | '4:3';
    /** Palette token or hex for the title/subtitle colour. */
    textColor: string;
    overlay:
      | { type: 'none' }
      | { type: 'solid' | 'gradient'; color: string; opacity: number };
    primaryLabel: string;
    secondaryLabel?: string;
  };
  intro: string;
  featureLayout: 'UNIFORM' | 'BENTO';
  features: StorefrontFeature[];
  homeFeed: { title: string; preset: 'best_sellers' | 'new_arrivals' };
  card: {
    ratio: '1:1' | '4:5' | '4:3';
    radius: number;
    surface: Surface;
    showSubtitle: boolean;
    unitSeparator: '/' | 'per' | '.';
  };
  collectionIntro: string;
  about: string;

  // Optional sections. A shop that fills them gets a full page with pictures; leaving them out
  // keeps the short page (used by the base seed's extra pages).
  /** Thin strip above the home banner */
  announcement?: string;
  /** Home: a picture next to a story panel */
  story?: StorefrontPhoto & { html: string; label: string; url: string };
  /** Home: a second product row with small square cards */
  secondFeed?: {
    eyebrow: string;
    title: string;
    preset: 'best_sellers' | 'new_arrivals';
  };
  /** Home and About: short promises of the shop */
  perks?: Array<{ title: string; text: string }>;
  /** Home: the last banner before the footer */
  closing?: StorefrontPhoto & { label: string };
  /** Collection page banner */
  collectionHero?: StorefrontPhoto;
  /** About page banner */
  aboutHero?: StorefrontPhoto & { eyebrow: string };
  /** About page: a row of pictures */
  gallery?: StorefrontPhoto[];
  /** About page: how to reach the shop */
  contact?: string;
};

export type StorefrontPhoto = {
  image: string;
  alt: string;
  title: string;
  subtitle: string;
};

export type Trx = Knex.Transaction;

export async function insertComponent(
  trx: Trx,
  kind: 'composite' | 'leaf' | 'commerce' | 'repeater',
  componentType: string,
  name: string,
  config: unknown,
  extra: Record<string, unknown> = {},
): Promise<string> {
  const [row] = await trx('layout_components')
    .insert({ name, description: name, config: JSON.stringify(config) })
    .returning(['id']);
  await trx(`${kind}_components`).insert({
    id: row.id,
    component_type: componentType,
    ...extra,
  });
  return row.id as string;
}

export async function placeChildren(
  trx: Trx,
  compositeId: string,
  childIds: string[],
  slotsByBreakpoint?: Partial<
    Record<(typeof BREAKPOINTS)[number], number[]>
  >,
) {
  await trx('composite_component_children').insert(
    BREAKPOINTS.flatMap((breakpoint) =>
      childIds.map((childId, index) => ({
        composite_id: compositeId,
        child_id: childId,
        breakpoint,
        sort_order: slotsByBreakpoint?.[breakpoint]?.[index] ?? index + 1,
      })),
    ),
  );
}

export const text = (
  value: string,
  textColor: string,
  fontWeight: number | 'normal' | 'bold' | 'semibold' | 'extrabold' = 400,
  textAlign: 'left' | 'center' | 'right' = 'left',
) => ({
  value,
  textColor,
  fontWeight,
  textAlign,
  decoration: 'none',
  fontStyle: 'normal',
});

export const style = (
  textColor: string,
  fontWeight: number | 'normal' | 'bold' | 'semibold' | 'extrabold' = 400,
) => ({
  textColor,
  fontWeight,
  textAlign: 'left',
  decoration: 'none',
  fontStyle: 'normal',
});

export function grid(name: string, config: Record<string, unknown>) {
  return GridConfigSchema.parse({
    h: 'auto',
    w: 'full',
    alignSelfX: 'stretch',
    alignSelfY: 'top',
    surfaceTheme: {},
    densePacking: false,
    borderRadius: 0,
    rowHeight: {
      desktop: { mode: 'auto', minHeightPx: 80 },
      tablet: { mode: 'auto', minHeightPx: 80 },
      mobile: { mode: 'auto', minHeightPx: 80 },
    },
    ...config,
  });
}

export async function richText(
  trx: Trx,
  name: string,
  body: string,
  extra: Record<string, unknown> = {},
) {
  const config = RichTextConfigSchema.parse({
    h: 'auto',
    w: 'full',
    alignSelfX: 'stretch',
    alignSelfY: 'top',
    padding: { top: 'md', bottom: 'md', left: 'md', right: 'md' },
    surfaceTheme: {},
    content: { body, format: 'html' },
    ...extra,
  });
  return insertComponent(trx, 'leaf', 'RICH_TEXT', name, config);
}

const PAD_LG = { top: 'lg', bottom: 'lg', left: 'lg', right: 'lg' };
const AUTO_ROWS = {
  desktop: { mode: 'auto', minHeightPx: 0 },
  tablet: { mode: 'auto', minHeightPx: 0 },
  mobile: { mode: 'auto', minHeightPx: 0 },
};

/** A picture with its title laid over the bottom, as a hero banner (the editor's image block). */
async function photoCard(
  trx: Trx,
  name: string,
  photo: StorefrontPhoto,
  imageUrl: (key: string) => string,
  o: {
    aspect: { desktop: string; tablet: string; mobile: string };
    radius: number;
    size?: 'compact' | 'medium' | 'large' | 'impact';
    position?: Position;
    overlay?: { type: 'solid' | 'gradient'; color: string; opacity: number };
    eyebrow?: string;
    cta?: { label: string; url: string };
  },
) {
  const position = o.position ?? 'bottom-left';
  const [row, column] = position.split('-') as [
    'top' | 'middle' | 'bottom',
    'left' | 'center' | 'right',
  ];
  // Text at the bottom: the button sits in the other bottom corner (on phones, at the top)
  const ctaPosition = (
    row === 'bottom' ? `bottom-${column === 'right' ? 'left' : 'right'}` : `bottom-${column}`
  ) as Position;
  const ctaMobile = (row === 'bottom' ? `top-${column}` : ctaPosition) as Position;
  const config = HeroBannerConfigSchema.parse({
    h: 'auto',
    w: 'full',
    alignSelfX: 'stretch',
    alignSelfY: 'top',
    padding: { top: 'md', bottom: 'md', left: 'md', right: 'md' },
    surfaceTheme: {},
    borderRadius: o.radius,
    aspect: o.aspect,
    fit: 'cover',
    mediaType: 'image',
    desktopMediaUrl: imageUrl(photo.image),
    mobileMediaUrl: null,
    altText: photo.alt,
    ...(o.eyebrow
      ? { eyebrow: text(o.eyebrow, 'colorAccent', 'semibold', column) }
      : {}),
    title: text(photo.title, '#ffffff', 'bold', column),
    subtitle: text(photo.subtitle, '#ffffff', 'normal', column),
    contentPosition: { desktop: position, tablet: position, mobile: position },
    contentSize: o.size ?? 'compact',
    overlay: o.overlay ?? { type: 'gradient', color: '#18181b', opacity: 75 },
    ...(o.cta
      ? {
          primaryCta: {
            label: o.cta.label,
            url: o.cta.url,
            style: 'solid',
            surfaceTheme: { backgroundColor: 'colorPrimary' },
            padding: { top: 'sm', bottom: 'sm', left: 'lg', right: 'lg' },
            border: 'none',
            borderRadius: 'md',
            size: { desktop: 'md', tablet: 'md', mobile: 'sm' },
            target: '_self',
          },
          ctaPosition: {
            desktop: ctaPosition,
            tablet: ctaPosition,
            mobile: ctaMobile,
          },
        }
      : {}),
  });
  return insertComponent(trx, 'commerce', 'HERO_BANNER', name, config);
}

/** Cards of the same kind side by side: n per row on desktop, 2 on tablet, 1 on phones. */
async function rowOf(trx: Trx, name: string, childIds: string[], perRow: number) {
  const tabletCols = Math.min(2, perRow);
  const id = await insertComponent(
    trx,
    'composite',
    'GRID',
    name,
    grid(name, {
      layout: 'UNIFORM',
      padding: { top: 'none', bottom: 'none', left: 'lg', right: 'lg' },
      cols: { desktop: perRow, tablet: tabletCols, mobile: 1 },
      rows: {
        desktop: Math.ceil(childIds.length / perRow),
        tablet: Math.ceil(childIds.length / tabletCols),
        mobile: childIds.length,
      },
      rowHeight: AUTO_ROWS,
      gap: { desktop: 20, tablet: 16, mobile: 12 },
    }),
  );
  await placeChildren(trx, id, childIds);
  return id;
}

/** Short promises of the shop as small tiles in one row. */
async function perkTiles(trx: Trx, seed: StorefrontSeed) {
  const ids: string[] = [];
  for (const [index, perk] of (seed.perks ?? []).entries()) {
    ids.push(
      await richText(
        trx,
        `Cam kết ${index + 1}`,
        `<h4>${perk.title}</h4><p>${perk.text}</p>`,
        {
          h: 'full',
          alignSelfY: 'stretch',
          surfaceTheme: { backgroundColor: 'colorSurface' },
          borderRadius: 16,
          padding: { top: 'md', bottom: 'md', left: 'lg', right: 'lg' },
        },
      ),
    );
  }
  return rowOf(trx, 'Cam kết của tiệm', ids, ids.length);
}

const sectionTitle = (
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
    { padding: { top: 'md', bottom: 'none', left: 'lg', right: 'lg' } },
  );

async function productCard(
  trx: Trx,
  seed: StorefrontSeed,
  name: string,
  variant: 'default' | 'mini' = 'default',
) {
  const isMini = variant === 'mini';
  const config = ProductCardConfigSchema.parse({
    h: 'auto',
    w: 'full',
    alignSelfX: 'stretch',
    alignSelfY: 'top',
    padding: { top: 'sm', bottom: 'md', left: 'sm', right: 'sm' },
    surfaceTheme: isMini ? {} : seed.card.surface,
    borderRadius: seed.card.radius,
    thumbnail: {
      url: '{{product.media.0.url}}',
      ratio: isMini ? '1:1' : seed.card.ratio,
      fit: 'cover',
    },
    content: {
      layout: 'simple',
      header: {
        title: text('{{product.title}}', 'colorTextPrimary', 'semibold'),
        ...(seed.card.showSubtitle
          ? {
              subtitle: text(
                '{{product.brand.name}}',
                'colorTextSecondary',
                'normal',
              ),
            }
          : {}),
      },
      body: [
        {
          type: 'priceTag',
          value: '{{product.unitPrice}}',
          currency: '{{product.currency}}',
          unit: '{{product.unit}}',
          format: {
            showUnit: true,
            showCurrency: true,
            unitSeparator: seed.card.unitSeparator,
          },
          style: {
            color: style('colorPrimary', 'bold'),
            unitColor: style('colorTextSecondary', 'normal'),
          },
        },
      ],
    },
  });
  return insertComponent(trx, 'commerce', 'PRODUCT_CARD', name, config);
}

async function collectionGrid(
  trx: Trx,
  seed: StorefrontSeed,
  name: string,
  dataSource: Record<string, unknown>,
  layout:
    | { type: 'pagination'; pageSize: number }
    | { type: 'infinite_scroll' },
  cols = { desktop: 4, tablet: 3, mobile: 2 },
  variant: 'default' | 'mini' = 'default',
) {
  const templateId = await productCard(
    trx,
    seed,
    `${name} · thẻ sản phẩm`,
    variant,
  );
  const config = CollectionGridConfigSchema.parse({
    h: 'auto',
    w: 'full',
    alignSelfX: 'stretch',
    alignSelfY: 'top',
    padding: { top: 'none', bottom: 'md', left: 'md', right: 'md' },
    surfaceTheme: {},
    cols,
    gap: { desktop: 20, tablet: 16, mobile: 12 },
    dataSource,
    layout: layout.type,
    ...(layout.type === 'pagination' ? { pageSize: layout.pageSize } : {}),
  });
  return insertComponent(trx, 'repeater', 'COLLECTION_GRID', name, config, {
    item_template_id: templateId,
  });
}

export async function insertPage(
  trx: Trx,
  releaseId: string,
  type: 'HOME' | 'COLLECTION' | 'PRODUCT' | 'ABOUT_US' | 'CUSTOM',
  name: string,
  slug: string,
  rootId: string,
) {
  await trx('page_layouts').insert({
    storefront_release_id: releaseId,
    type,
    name,
    slug,
    root_component_id: rootId,
  });
}

export async function seedThemeSettings(
  trx: Trx,
  releaseId: string,
  seed: Pick<StorefrontSeed, 'palette' | 'typography'>,
) {
  const { palette, typography } = seed;
  await trx('theme_settings').insert({ id: releaseId });
  await trx('color_palettes').insert({
    id: releaseId,
    color_background: palette.background,
    color_surface: palette.surface,
    color_border: palette.border,
    color_text_primary: palette.textPrimary,
    color_text_secondary: palette.textSecondary,
    color_primary: palette.primary,
    color_primary_foreground: palette.primaryForeground,
    color_secondary: palette.secondary,
    color_secondary_foreground: palette.secondaryForeground,
    color_accent: palette.accent,
    color_accent_foreground: palette.accentForeground,
  });
  await trx('typography').insert({
    id: releaseId,
    heading_font: typography.headingFont,
    body_font: typography.bodyFont,
    heading_weight: typography.headingWeight,
    body_weight: typography.bodyWeight,
    heading_line_height: typography.headingLineHeight,
    body_line_height: typography.bodyLineHeight,
    heading_letter_spacing: typography.headingLetterSpacing,
    body_letter_spacing: typography.bodyLetterSpacing,
  });
}

export async function seedHomePage(
  trx: Trx,
  releaseId: string,
  seed: StorefrontSeed,
  imageUrl: (key: string) => string,
) {
  const { hero } = seed;
  // Text alignment follows the column of the desktop content position.
  const align = ({ left: 'left', center: 'center', right: 'right' } as const)[
    hero.position.split('-')[1] as 'left' | 'center' | 'right'
  ];
  const ctaPosition =
    hero.ctaPosition ?? (`bottom-${hero.position.split('-')[1]}` as Position);
  const heroConfig = HeroBannerConfigSchema.parse({
    h: 'auto',
    w: 'full',
    alignSelfX: 'stretch',
    alignSelfY: 'top',
    padding: { top: 'lg', bottom: 'lg', left: 'lg', right: 'lg' },
    surfaceTheme: {},
    aspect: { desktop: hero.aspect, tablet: '16:9', mobile: '4:5' },
    fit: 'cover',
    mediaType: 'image',
    desktopMediaUrl: imageUrl(hero.image),
    mobileMediaUrl: null,
    altText: hero.alt,
    eyebrow: text(hero.eyebrow, 'colorAccent', 'semibold', align),
    title: text(hero.title, hero.textColor, 'bold', align),
    subtitle: text(hero.subtitle, hero.textColor, 'normal', align),
    contentPosition: {
      desktop: hero.position,
      tablet: hero.position,
      mobile: 'top-center',
    },
    contentSize: hero.contentSize,
    overlay: hero.overlay,
    primaryCta: {
      label: hero.primaryLabel,
      url: '/products',
      style: 'solid',
      surfaceTheme: { backgroundColor: 'colorPrimary' },
      padding: { top: 'sm', bottom: 'sm', left: 'lg', right: 'lg' },
      border: 'none',
      borderRadius: 'md',
      size: { desktop: 'lg', tablet: 'md', mobile: 'md' },
      target: '_self',
    },
    ...(hero.secondaryLabel
      ? {
          secondaryCta: {
            label: hero.secondaryLabel,
            url: '/about',
            style: 'solid',
            surfaceTheme: { backgroundColor: 'colorSurface' },
            padding: { top: 'sm', bottom: 'sm', left: 'lg', right: 'lg' },
            border: 'none',
            borderRadius: 'md',
            size: { desktop: 'lg', tablet: 'md', mobile: 'md' },
            target: '_self',
          },
        }
      : {}),
    ctaPosition: {
      desktop: ctaPosition,
      tablet: ctaPosition,
      mobile: 'bottom-center',
    },
  });
  const heroId = await insertComponent(
    trx,
    'commerce',
    'HERO_BANNER',
    'Banner trang chủ',
    heroConfig,
  );

  const introId = await richText(trx, 'Lời chào', seed.intro, {
    padding: { top: 'lg', bottom: 'sm', left: 'lg', right: 'lg' },
  });

  // Feature cards: photo tiles when every feature has a picture, else a bento mosaic or an even row
  const isPhotoRow =
    seed.features.length > 0 && seed.features.every((feature) => feature.image);
  const isBento = !isPhotoRow && seed.featureLayout === 'BENTO';
  const featureIds: string[] = [];
  for (const [index, feature] of seed.features.entries()) {
    if (isPhotoRow) {
      const perRow = seed.features.length;
      featureIds.push(
        await photoCard(
          trx,
          `Điểm nổi bật ${index + 1}`,
          {
            image: feature.image as string,
            alt: feature.alt ?? feature.title ?? '',
            title: feature.title ?? '',
            subtitle: feature.text ?? '',
          },
          imageUrl,
          {
            aspect: {
              desktop: perRow >= 4 ? '4:5' : '4:3',
              tablet: '4:3',
              mobile: '16:9',
            },
            radius: Math.max(8, seed.card.radius),
          },
        ),
      );
      continue;
    }
    featureIds.push(
      await richText(trx, `Điểm nổi bật ${index + 1}`, feature.html, {
        h: 'full',
        surfaceTheme: feature.surface,
        borderRadius: 16,
        padding: { top: 'lg', bottom: 'lg', left: 'lg', right: 'lg' },
        alignSelfY: 'stretch',
        ...(isBento
          ? { colSpan: feature.colSpan ?? 1, rowSpan: feature.rowSpan ?? 1 }
          : {}),
      }),
    );
  }
  const featuresGridId = isPhotoRow
    ? await rowOf(trx, 'Khối điểm nổi bật', featureIds, featureIds.length)
    : await insertComponent(
    trx,
    'composite',
    'GRID',
    'Khối điểm nổi bật',
    grid('Khối điểm nổi bật', {
      layout: seed.featureLayout,
      padding: { top: 'sm', bottom: 'sm', left: 'lg', right: 'lg' },
      cols: isBento
        ? { desktop: 4, tablet: 2, mobile: 1 }
        : { desktop: featureIds.length, tablet: featureIds.length, mobile: 1 },
      rows: isBento
        ? { desktop: 2, tablet: 3, mobile: featureIds.length }
        : { desktop: 1, tablet: 1, mobile: featureIds.length },
      rowHeight: {
        desktop: { mode: 'fixed', baseHeightPx: 180 },
        tablet: { mode: 'fixed', baseHeightPx: 160 },
        mobile: { mode: 'auto', minHeightPx: 120 },
      },
      densePacking: isBento,
      gap: { desktop: 20, tablet: 16, mobile: 12 },
    }),
  );
  const bentoSlots = isBento
    ? (() => {
        const computeSlots = (colCount: number) => {
          const occupied = new Set<string>();
          return seed.features.map((feature) => {
            const cSpan = Math.min(colCount, Math.max(1, feature.colSpan ?? 1));
            const rSpan = Math.max(1, feature.rowSpan ?? 1);
            let placedRow = 1;
            let placedCol = 1;
            outer: for (let r = 1; ; r += 1) {
              for (let c = 1; c <= colCount - cSpan + 1; c += 1) {
                let fits = true;
                for (let dr = 0; dr < rSpan && fits; dr += 1) {
                  for (let dc = 0; dc < cSpan; dc += 1) {
                    if (occupied.has(`${r + dr},${c + dc}`)) {
                      fits = false;
                      break;
                    }
                  }
                }
                if (fits) {
                  placedRow = r;
                  placedCol = c;
                  break outer;
                }
              }
            }
            for (let dr = 0; dr < rSpan; dr += 1) {
              for (let dc = 0; dc < cSpan; dc += 1) {
                occupied.add(`${placedRow + dr},${placedCol + dc}`);
              }
            }
            return (placedRow - 1) * colCount + placedCol;
          });
        };
        return {
          desktop: computeSlots(4),
          tablet: computeSlots(2),
          mobile: computeSlots(1),
        };
      })()
    : undefined;

  if (!isPhotoRow) {
    await placeChildren(trx, featuresGridId, featureIds, bentoSlots);
  }

  const feedTitleId = await richText(
    trx,
    'Tiêu đề sản phẩm nổi bật',
    `<h2>${seed.homeFeed.title}</h2>`,
    {
      padding: { top: 'lg', bottom: 'none', left: 'lg', right: 'lg' },
    },
  );
  const feedId = await collectionGrid(
    trx,
    seed,
    'Sản phẩm nổi bật',
    { type: 'preset', preset: seed.homeFeed.preset },
    { type: 'pagination', pageSize: 4 },
  );

  const children = [heroId, introId, featuresGridId, feedTitleId, feedId];

  if (seed.announcement) {
    children.unshift(
      await richText(
        trx,
        'Dải thông báo',
        `<p style="text-align: center;">${seed.announcement}</p>`,
        {
          surfaceTheme: { backgroundColor: 'colorSecondary' },
          padding: { top: 'sm', bottom: 'sm', left: 'md', right: 'md' },
        },
      ),
    );
  }

  // A picture next to a story panel
  if (seed.story) {
    const storyPhoto = await photoCard(
      trx,
      'Ảnh câu chuyện',
      seed.story,
      imageUrl,
      {
        aspect: { desktop: '3:2', tablet: '4:3', mobile: '4:3' },
        radius: 24,
        size: 'medium',
        cta: { label: seed.story.label, url: seed.story.url },
      },
    );
    const storyText = await richText(trx, 'Câu chuyện', seed.story.html, {
      h: 'full',
      surfaceTheme: { backgroundColor: 'colorSurface' },
      borderRadius: 24,
      padding: PAD_LG,
    });
    children.push(await rowOf(trx, 'Khối câu chuyện', [storyPhoto, storyText], 2));
  }

  if (seed.secondFeed) {
    children.push(
      await sectionTitle(
        trx,
        'Tiêu đề hàng thứ hai',
        seed.secondFeed.eyebrow,
        seed.secondFeed.title,
        'center',
      ),
      await collectionGrid(
        trx,
        seed,
        'Sản phẩm hàng thứ hai',
        { type: 'preset', preset: seed.secondFeed.preset },
        { type: 'pagination', pageSize: 6 },
        { desktop: 6, tablet: 3, mobile: 2 },
        'mini',
      ),
    );
  }

  if (seed.perks?.length) {
    children.push(await perkTiles(trx, seed));
  }

  if (seed.closing) {
    children.push(
      await photoCard(trx, 'Banner cuối trang', seed.closing, imageUrl, {
        aspect: { desktop: '21:9', tablet: '16:9', mobile: '4:5' },
        radius: 0,
        size: 'large',
        position: 'middle-center',
        overlay: { type: 'solid', color: '#18181b', opacity: 50 },
        cta: { label: seed.closing.label, url: '/products' },
      }),
    );
  }

  const rootId = await insertComponent(
    trx,
    'composite',
    'GRID',
    'Trang chủ',
    grid('Trang chủ', {
      layout: 'UNIFORM',
      padding: { top: 'none', bottom: 'lg', left: 'none', right: 'none' },
      cols: { desktop: 1, tablet: 1, mobile: 1 },
      rows: {
        desktop: children.length,
        tablet: children.length,
        mobile: children.length,
      },
      rowHeight: AUTO_ROWS,
      gap: { desktop: 32, tablet: 24, mobile: 16 },
    }),
  );
  await placeChildren(trx, rootId, children);
  await insertPage(trx, releaseId, 'HOME', 'Trang chủ', 'home', rootId);
}

export async function seedCollectionPage(
  trx: Trx,
  releaseId: string,
  seed: StorefrontSeed,
  imageUrl?: (key: string) => string,
) {
  const bannerId =
    seed.collectionHero && imageUrl
      ? await photoCard(trx, 'Banner danh mục', seed.collectionHero, imageUrl, {
          aspect: { desktop: '3:1', tablet: '21:9', mobile: '16:9' },
          radius: 16,
          size: 'medium',
          position: 'middle-center',
          overlay: { type: 'solid', color: '#18181b', opacity: 50 },
        })
      : null;
  const introId = await richText(
    trx,
    'Giới thiệu danh mục',
    seed.collectionIntro,
    {
      surfaceTheme: { backgroundColor: 'colorSurface' },
      borderRadius: 16,
      padding: { top: 'lg', bottom: 'lg', left: 'lg', right: 'lg' },
    },
  );
  const gridId = await collectionGrid(
    trx,
    seed,
    'Danh sách sản phẩm',
    { type: 'route', mode: 'route_query' },
    { type: 'pagination', pageSize: 8 },
  );
  const rootId = await insertComponent(
    trx,
    'composite',
    'GRID',
    'Trang danh mục',
    grid('Trang danh mục', {
      layout: 'UNIFORM',
      padding: { top: 'md', bottom: 'lg', left: 'md', right: 'md' },
      cols: { desktop: 1, tablet: 1, mobile: 1 },
      rows: {
        desktop: bannerId ? 3 : 2,
        tablet: bannerId ? 3 : 2,
        mobile: bannerId ? 3 : 2,
      },
      rowHeight: AUTO_ROWS,
      gap: { desktop: 24, tablet: 20, mobile: 16 },
    }),
  );
  await placeChildren(
    trx,
    rootId,
    bannerId ? [bannerId, introId, gridId] : [introId, gridId],
  );
  await insertPage(
    trx,
    releaseId,
    'COLLECTION',
    'Sản phẩm',
    'collections',
    rootId,
  );
}

export async function seedProductPage(
  trx: Trx,
  releaseId: string,
  seed: StorefrontSeed,
) {
  const detailsConfig = ProductDetailsConfigSchema.parse({
    h: 'auto',
    w: 'full',
    alignSelfX: 'stretch',
    alignSelfY: 'top',
    padding: { top: 'md', bottom: 'md', left: 'md', right: 'md' },
    surfaceTheme: {},
    borderRadius: 16,
    layout: { desktop: 'split', tablet: 'split', mobile: 'stacked' },
    mediaPosition: 'left',
    splitRatio: { desktop: '50:50', tablet: '50:50', mobile: '50:50' },
    gap: { desktop: 40, tablet: 24, mobile: 16 },
    stickyDetails: true,
    gallery: {
      aspectRatio: { desktop: '1:1', tablet: '1:1', mobile: '1:1' },
      fit: 'cover',
      thumbnailPosition: {
        desktop: 'left',
        tablet: 'bottom',
        mobile: 'bottom',
      },
      enableZoom: true,
      borderRadius: seed.card.radius,
    },
    content: {
      title: style('colorTextPrimary', 'bold'),
      brand: { show: true, style: style('colorTextSecondary', 'semibold') },
      price: {
        format: {
          showUnit: true,
          showCurrency: true,
          unitSeparator: seed.card.unitSeparator,
        },
        style: {
          color: style('colorPrimary', 'bold'),
          unitColor: style('colorTextSecondary'),
        },
      },
      ratings: { show: true, ratingType: 'stars', color: 'colorAccent' },
      stock: { show: true, showExactCount: true },
      expirationDate: { show: true, style: style('colorTextSecondary') },
      description: { show: true, style: style('colorTextPrimary') },
      notes: {
        show: true,
        layout: 'accordion',
        heading: 'Lưu ý khi dùng',
        style: style('colorTextPrimary', 'semibold'),
      },
      showTags: true,
      showCollections: true,
    },
    actions: {
      showQuantitySelector: true,
      itemNote: { show: true, placeholder: 'Ghi chú cho món hàng…' },
      addToCartButton: {
        label: 'Thêm vào giỏ hàng',
        style: 'solid',
        surfaceTheme: { backgroundColor: 'colorPrimary' },
        padding: { top: 'sm', bottom: 'sm', left: 'lg', right: 'lg' },
        border: 'none',
        borderRadius: 'md',
        size: { desktop: 'lg', tablet: 'md', mobile: 'md' },
      },
    },
  });
  const detailsId = await insertComponent(
    trx,
    'commerce',
    'PRODUCT_DETAILS',
    'Chi tiết sản phẩm',
    detailsConfig,
  );

  const relatedTitleId = await richText(
    trx,
    'Tiêu đề sản phẩm mới',
    '<h3>Sản phẩm mới của tiệm</h3>',
    {
      padding: { top: 'md', bottom: 'none', left: 'md', right: 'md' },
    },
  );
  const relatedId = await collectionGrid(
    trx,
    seed,
    'Sản phẩm mới',
    { type: 'preset', preset: 'new_arrivals' },
    { type: 'pagination', pageSize: 4 },
  );
  const rootId = await insertComponent(
    trx,
    'composite',
    'GRID',
    'Trang sản phẩm',
    grid('Trang sản phẩm', {
      layout: 'UNIFORM',
      padding: { top: 'lg', bottom: 'lg', left: 'md', right: 'md' },
      cols: { desktop: 1, tablet: 1, mobile: 1 },
      rows: { desktop: 3, tablet: 3, mobile: 3 },
      gap: { desktop: 24, tablet: 20, mobile: 16 },
    }),
  );
  await placeChildren(trx, rootId, [detailsId, relatedTitleId, relatedId]);
  await insertPage(
    trx,
    releaseId,
    'PRODUCT',
    'Chi tiết sản phẩm',
    'products',
    rootId,
  );
}

export async function seedAboutPage(
  trx: Trx,
  releaseId: string,
  seed: StorefrontSeed,
  imageUrl?: (key: string) => string,
) {
  const children: string[] = [];
  if (seed.aboutHero && imageUrl) {
    children.push(
      await photoCard(trx, 'Banner giới thiệu', seed.aboutHero, imageUrl, {
        aspect: { desktop: '21:9', tablet: '16:9', mobile: '4:5' },
        radius: 0,
        size: 'large',
        eyebrow: seed.aboutHero.eyebrow,
      }),
    );
  }
  children.push(
    await richText(trx, 'Về chúng tôi', seed.about, {
      w: 'lg',
      alignSelfX: 'center',
      padding: PAD_LG,
    }),
  );
  if (seed.gallery?.length && imageUrl) {
    const photoIds: string[] = [];
    for (const [index, photo] of seed.gallery.entries()) {
      photoIds.push(
        await photoCard(trx, `Ảnh tiệm ${index + 1}`, photo, imageUrl, {
          aspect: { desktop: '4:5', tablet: '4:3', mobile: '4:3' },
          radius: Math.max(8, seed.card.radius),
        }),
      );
    }
    children.push(await rowOf(trx, 'Ảnh của tiệm', photoIds, photoIds.length));
  }
  if (seed.perks?.length) {
    children.push(await perkTiles(trx, seed));
  }
  if (seed.contact) {
    children.push(
      await richText(trx, 'Liên hệ', seed.contact, {
        w: 'md',
        alignSelfX: 'center',
        surfaceTheme: { backgroundColor: 'colorAccent' },
        borderRadius: 24,
        padding: PAD_LG,
      }),
    );
  }
  const rootId = await insertComponent(
    trx,
    'composite',
    'GRID',
    'Trang giới thiệu',
    grid('Trang giới thiệu', {
      layout: 'UNIFORM',
      padding: {
        top: seed.aboutHero ? 'none' : 'lg',
        bottom: 'lg',
        left: 'none',
        right: 'none',
      },
      cols: { desktop: 1, tablet: 1, mobile: 1 },
      rows: {
        desktop: children.length,
        tablet: children.length,
        mobile: children.length,
      },
      rowHeight: AUTO_ROWS,
      gap: { desktop: 32, tablet: 24, mobile: 16 },
    }),
  );
  await placeChildren(trx, rootId, children);
  await insertPage(trx, releaseId, 'ABOUT_US', 'Về chúng tôi', 'about', rootId);
}

/** A storefront with one active release and its Home, Collection, Product and About pages. */
export async function seedStorefront(
  trx: Trx,
  brandId: string,
  seed: StorefrontSeed,
  imageUrl: (key: string) => string,
): Promise<{ storefrontId: string; releaseId: string }> {
  const [storefront] = await trx('storefronts')
    .insert({
      ...(seed.storefrontId ? { id: seed.storefrontId } : {}),
      brand_id: brandId,
    })
    .returning(['id']);
  const [release] = await trx('storefront_releases')
    .insert({
      ...(seed.releaseId ? { id: seed.releaseId } : {}),
      storefront_id: storefront.id,
      version: 1,
      display_name: seed.releaseName,
      is_active: true,
    })
    .returning(['id']);

  await seedThemeSettings(trx, release.id, seed);
  await seedHomePage(trx, release.id, seed, imageUrl);
  await seedCollectionPage(trx, release.id, seed, imageUrl);
  await seedProductPage(trx, release.id, seed);
  await seedAboutPage(trx, release.id, seed, imageUrl);
  return { storefrontId: storefront.id, releaseId: release.id };
}
