import type { GuideTopic } from '#/models/ai/enums.model.js';
import type { PropType } from '#/models/ai/enums.model.js';
import type { ComponentCategory } from '#/models/layout-components/enums.model.js';
import {
  GoogleFontTypeSchema,
  SystemFontTypeSchema,
} from '#/models/storefronts/typography.model.js';

export type PropDefinitionSeed = {
  key: string;
  dataType: PropType;
  isRequired: boolean;
  defaultValue: string | null;
  enumOptions: string[];
  description: string;
};

export type ComponentSchemaSeed = {
  componentCategory: ComponentCategory;
  typeKey: string;
  displayName: string;
  description: string;
  usageGuidelines: string;
  allowedChildren: string[];
  exampleConfigJson: string;
  props: PropDefinitionSeed[];
};

export type KnowledgeChunkSeed = {
  content: string;
  metadata: Record<string, string>;
};

export type KnowledgeArticleSeed = {
  title: string;
  topic: GuideTopic;
  relatedComponentTypes: string[];
  contentMarkdown: string;
  chunks: KnowledgeChunkSeed[];
};

const BASE_PLACEMENT_PROPS: PropDefinitionSeed[] = [
  {
    key: 'w',
    dataType: 'STRING',
    isRequired: false,
    defaultValue: 'full',
    enumOptions: ['auto', 'sm', 'md', 'lg', 'full'],
    description: 'Component width token or pixel integer.',
  },
  {
    key: 'h',
    dataType: 'STRING',
    isRequired: false,
    defaultValue: 'auto',
    enumOptions: ['auto', 'sm', 'md', 'lg', 'full'],
    description: 'Component height token or pixel integer.',
  },
  {
    key: 'alignSelfX',
    dataType: 'ENUM',
    isRequired: false,
    defaultValue: 'left',
    enumOptions: ['left', 'center', 'right', 'stretch'],
    description: 'Horizontal self-alignment within the parent grid cell.',
  },
  {
    key: 'alignSelfY',
    dataType: 'ENUM',
    isRequired: false,
    defaultValue: 'top',
    enumOptions: ['top', 'center', 'bottom', 'stretch'],
    description: 'Vertical self-alignment within the parent grid cell.',
  },
  {
    key: 'colSpan',
    dataType: 'OBJECT',
    isRequired: false,
    defaultValue: null,
    enumOptions: [],
    description:
      'Responsive column span (1–50) when placed inside a BENTO grid (responsive: pass bp). Supports desktop/tablet/mobile.',
  },
  {
    key: 'rowSpan',
    dataType: 'OBJECT',
    isRequired: false,
    defaultValue: null,
    enumOptions: [],
    description:
      'Responsive row span (1–50) when placed inside a BENTO grid (responsive: pass bp). Supports desktop/tablet/mobile.',
  },
];

const BOX_STYLE_PROPS: PropDefinitionSeed[] = [
  {
    key: 'padding',
    dataType: 'OBJECT',
    isRequired: false,
    defaultValue: '{"top":"none","bottom":"none","left":"none","right":"none"}',
    enumOptions: [],
    description:
      'Container padding for top, bottom, left, right. Each side accepts none, sm, md, lg, or a pixel integer.',
  },
  {
    key: 'surfaceTheme',
    dataType: 'OBJECT',
    isRequired: false,
    defaultValue: '{"backgroundColor":"transparent"}',
    enumOptions: [],
    description:
      'Background and optional foreground color tokens (colorBackground, colorSurface, colorPrimary, colorSecondary, colorAccent, transparent, or hex).',
  },
  {
    key: 'border',
    dataType: 'ENUM',
    isRequired: false,
    defaultValue: 'none',
    enumOptions: ['none', 'default'],
    description:
      'Border style. Setting default applies 1px solid var(--color-border).',
  },
  {
    key: 'borderRadius',
    dataType: 'STRING',
    isRequired: false,
    defaultValue: 'none',
    enumOptions: ['none', 'sm', 'md', 'lg', 'full'],
    description:
      'Corner radius token (none, sm, md, lg, full), pixel integer, or percentage string.',
  },
];

export const COMPONENT_SCHEMAS: ComponentSchemaSeed[] = [
  {
    componentCategory: 'COMPOSITE',
    typeKey: 'GRID',
    displayName: 'Grid Container',
    description:
      'Responsive layout container that arranges child components in either a UNIFORM grid or a BENTO grid with per-breakpoint slots.',
    usageGuidelines:
      'Every page root must be a GRID. Use UNIFORM for balanced rows/columns (sections, feature cards, page stacks). Use BENTO for asymmetric editorial layouts where children set colSpan/rowSpan. Avoid nesting grids more than 3 levels deep.',
    allowedChildren: [
      'GRID',
      'COLLECTION_GRID',
      'RICH_TEXT',
      'BUTTON',
      'HERO_BANNER',
      'PRODUCT_CARD',
      'PRODUCT_DETAILS',
    ],
    exampleConfigJson: JSON.stringify({
      w: 'full',
      h: 'auto',
      alignSelfX: 'left',
      alignSelfY: 'top',
      padding: { top: 'md', bottom: 'md', left: 'md', right: 'md' },
      surfaceTheme: { backgroundColor: 'transparent' },
      border: 'none',
      borderRadius: 'none',
      layout: 'UNIFORM',
      cols: { desktop: 3, tablet: 2, mobile: 1 },
      rowHeight: {
        desktop: { mode: 'auto', minHeightPx: 120 },
        tablet: { mode: 'auto', minHeightPx: 120 },
        mobile: { mode: 'auto', minHeightPx: 120 },
      },
      densePacking: true,
      gap: { desktop: 16, tablet: 16, mobile: 12 },
    }),
    props: [
      ...BASE_PLACEMENT_PROPS,
      ...BOX_STYLE_PROPS,
      {
        key: 'layout',
        dataType: 'ENUM',
        isRequired: true,
        defaultValue: 'UNIFORM',
        enumOptions: ['UNIFORM', 'BENTO'],
        description:
          'Grid layout mode. UNIFORM gives equal cells; BENTO supports custom colSpan/rowSpan on children.',
      },
      {
        key: 'cols',
        dataType: 'OBJECT',
        isRequired: true,
        defaultValue: '{"desktop":1,"tablet":1,"mobile":1}',
        enumOptions: [],
        description:
          'Responsive column count (1–12) for desktop, tablet, and mobile (responsive: pass bp).',
      },
      {
        key: 'rows',
        dataType: 'OBJECT',
        isRequired: false,
        defaultValue: null,
        enumOptions: [],
        description:
          'Optional responsive row count (1–50) for desktop, tablet, and mobile (responsive: pass bp).',
      },
      {
        key: 'rowHeight',
        dataType: 'OBJECT',
        isRequired: false,
        defaultValue:
          '{"desktop":{"mode":"fixed","baseHeightPx":180},"tablet":{"mode":"fixed","baseHeightPx":160},"mobile":{"mode":"auto","minHeightPx":120}}',
        enumOptions: [],
        description:
          'Responsive row sizing mode: fixed (baseHeightPx 60–600), aspect_ratio (1:1, 4:3, 16:9), or auto (minHeightPx >= 0).',
      },
      {
        key: 'densePacking',
        dataType: 'BOOLEAN',
        isRequired: false,
        defaultValue: 'true',
        enumOptions: [],
        description: 'Enables CSS grid-auto-flow: dense for filling gaps.',
      },
      {
        key: 'gap',
        dataType: 'OBJECT',
        isRequired: true,
        defaultValue: '{"desktop":16,"tablet":16,"mobile":12}',
        enumOptions: [],
        description:
          'Responsive spacing between grid cells in pixels (>= 0).',
      },
    ],
  },
  {
    componentCategory: 'REPEATER',
    typeKey: 'COLLECTION_GRID',
    displayName: 'Collection Grid',
    description:
      'Repeater block that fetches a dynamic list of products from a dataSource and renders its itemTemplate (usually PRODUCT_CARD) in a responsive uniform grid.',
    usageGuidelines:
      'Use COLLECTION_GRID for product catalogs, best sellers, new arrivals, or related products. Always pair it with a PRODUCT_CARD itemTemplate. Use pagination for catalog/search pages and infinite_scroll or small pageSize for home sections. Always call test_data_source before proposing type "collection" or "query" to verify matching collections/products exist.',
    allowedChildren: ['PRODUCT_CARD'],
    exampleConfigJson: JSON.stringify({
      w: 'full',
      h: 'auto',
      alignSelfX: 'left',
      alignSelfY: 'top',
      padding: { top: 'md', bottom: 'md', left: 'none', right: 'none' },
      surfaceTheme: { backgroundColor: 'transparent' },
      border: 'none',
      borderRadius: 'none',
      dataSource: { type: 'preset', preset: 'best_sellers' },
      cols: { desktop: 4, tablet: 2, mobile: 1 },
      gap: { desktop: 16, tablet: 16, mobile: 12 },
      layout: 'pagination',
      pageSize: 8,
    }),
    props: [
      ...BASE_PLACEMENT_PROPS,
      ...BOX_STYLE_PROPS,
      {
        key: 'dataSource',
        dataType: 'JSON',
        isRequired: true,
        defaultValue: null,
        enumOptions: [],
        description:
          'Product source object discriminated by type: route (mode: route_query | related_products), preset (best_sellers | new_arrivals), collection (collectionSlug), or query (tags, minPrice, maxPrice, sort, inStockOnly).',
      },
      {
        key: 'cols',
        dataType: 'OBJECT',
        isRequired: false,
        defaultValue: '{"desktop":4,"tablet":2,"mobile":1}',
        enumOptions: [],
        description:
          'Responsive product columns (1–12) for desktop, tablet, and mobile (responsive: pass bp).',
      },
      {
        key: 'gap',
        dataType: 'OBJECT',
        isRequired: false,
        defaultValue: '{"desktop":16,"tablet":16,"mobile":12}',
        enumOptions: [],
        description:
          'Responsive gap between product cards in pixels >= 0 (responsive: pass bp).',
      },
      {
        key: 'layout',
        dataType: 'ENUM',
        isRequired: true,
        defaultValue: 'pagination',
        enumOptions: ['infinite_scroll', 'pagination'],
        description: 'How additional products are loaded.',
      },
      {
        key: 'pageSize',
        dataType: 'NUMBER',
        isRequired: false,
        defaultValue: null,
        enumOptions: [],
        description:
          'Required when layout is pagination. Number of products per page (>= 1).',
      },
    ],
  },
  {
    componentCategory: 'LEAF',
    typeKey: 'RICH_TEXT',
    displayName: 'Rich Text',
    description:
      'Leaf content block supporting HTML, Markdown, or JSON rich text, with optional interpolation tokens and box styling.',
    usageGuidelines:
      'Use RICH_TEXT for headings, shop introductions, promotional callouts, story sections, and editorial cards. Update text via config.content.body (never set config.content to a string, and omit bp). Keep body HTML clean and semantic (h2, h3, p, ul, strong). Pair surfaceTheme backgroundColor with readable foregroundColor tokens.',
    allowedChildren: [],
    exampleConfigJson: JSON.stringify({
      w: 'full',
      h: 'auto',
      alignSelfX: 'left',
      alignSelfY: 'top',
      padding: { top: 'md', bottom: 'md', left: 'md', right: 'md' },
      surfaceTheme: { backgroundColor: 'colorSurface' },
      border: 'none',
      borderRadius: 'md',
      content: {
        body: '<h2>Freshly Baked Daily</h2><p>Crafted with local ingredients every morning.</p>',
        format: 'html',
      },
    }),
    props: [
      ...BASE_PLACEMENT_PROPS,
      ...BOX_STYLE_PROPS,
      {
        key: 'content.body',
        dataType: 'STRING',
        isRequired: true,
        defaultValue: null,
        enumOptions: [],
        description:
          'Rich text content as HTML string, Markdown string, JSON object, or interpolated string without URLs. Always update via pathname config.content.body, never config.content (non-responsive: omit bp).',
      },
      {
        key: 'content.format',
        dataType: 'ENUM',
        isRequired: false,
        defaultValue: 'html',
        enumOptions: ['html', 'markdown', 'json'],
        description: 'Format used to interpret content.body (non-responsive: omit bp).',
      },
    ],
  },
  {
    componentCategory: 'LEAF',
    typeKey: 'BUTTON',
    displayName: 'Button',
    description:
      'Leaf call-to-action link button with solid, outline, or ghost styling and responsive sizing.',
    usageGuidelines:
      'Use BUTTON for standalone CTAs linking to internal storefront paths (e.g. /products, /about) or external URLs. Avoid placing too many solid primary buttons in the same section; use outline or ghost for secondary actions.',
    allowedChildren: [],
    exampleConfigJson: JSON.stringify({
      padding: { top: 'sm', bottom: 'sm', left: 'md', right: 'md' },
      surfaceTheme: { backgroundColor: 'colorPrimary' },
      border: 'none',
      borderRadius: 'md',
      label: 'Shop All Pastries',
      url: '/products',
      style: 'solid',
      size: { desktop: 'md', tablet: 'md', mobile: 'md' },
      target: '_self',
    }),
    props: [
      ...BOX_STYLE_PROPS,
      {
        key: 'label',
        dataType: 'STRING',
        isRequired: true,
        defaultValue: null,
        enumOptions: [],
        description:
          'Button text label. Supports interpolated placeholders without URLs (non-responsive: omit bp).',
      },
      {
        key: 'url',
        dataType: 'URL',
        isRequired: true,
        defaultValue: null,
        enumOptions: [],
        description:
          'Destination URL: full http(s) URL, relative path starting with / or #, or interpolated string (non-responsive: omit bp).',
      },
      {
        key: 'style',
        dataType: 'ENUM',
        isRequired: false,
        defaultValue: 'solid',
        enumOptions: ['solid', 'outline', 'ghost'],
        description: 'Visual button variant (non-responsive: omit bp).',
      },
      {
        key: 'size',
        dataType: 'OBJECT',
        isRequired: false,
        defaultValue: '{"desktop":"md","tablet":"md","mobile":"md"}',
        enumOptions: [],
        description: 'Responsive button size: sm, md, lg (responsive: pass bp).',
      },
      {
        key: 'target',
        dataType: 'ENUM',
        isRequired: false,
        defaultValue: '_self',
        enumOptions: ['_self', '_blank'],
        description: 'Link target window (non-responsive: omit bp).',
      },
    ],
  },
  {
    componentCategory: 'COMMERCE',
    typeKey: 'HERO_BANNER',
    displayName: 'Hero Banner',
    description:
      'Full-width visual banner with image or video media, overlay, positioned eyebrow/title/subtitle text, and optional primary/secondary CTAs.',
    usageGuidelines:
      'Place HERO_BANNER at the top of the HOME page to highlight seasonal collections or brand identity. Use a solid or gradient overlay (opacity 40–70) whenever placing light text over busy photos. Keep title concise and set ctaPosition below or aligned cleanly with contentPosition.',
    allowedChildren: [],
    exampleConfigJson: JSON.stringify({
      w: 'full',
      alignSelfX: 'center',
      alignSelfY: 'top',
      padding: { top: 'none', bottom: 'none', left: 'none', right: 'none' },
      surfaceTheme: { backgroundColor: 'transparent' },
      border: 'none',
      borderRadius: 'none',
      aspect: { desktop: '16:9', tablet: '16:9', mobile: '4:3' },
      fit: 'cover',
      focalPoint: null,
      mediaType: 'image',
      desktopMediaUrl: 'https://example.com/hero.jpg',
      mobileMediaUrl: null,
      altText: 'Artisan pastries on a wooden table',
      overlay: { type: 'solid', color: '#18181b', opacity: 50 },
      title: {
        value: 'Seasonal Bakery Favorites',
        textAlign: { desktop: 'center', tablet: 'center', mobile: 'center' },
        decoration: 'none',
        textColor: '#ffffff',
        fontStyle: 'normal',
      },
      subtitle: {
        value: 'Handcrafted loaves, tarts, and cakes baked fresh every day.',
        textAlign: { desktop: 'center', tablet: 'center', mobile: 'center' },
        decoration: 'none',
        textColor: '#ffffff',
        fontStyle: 'normal',
      },
      contentPosition: {
        desktop: 'middle-center',
        tablet: 'middle-center',
        mobile: 'middle-center',
      },
      contentSize: 'large',
    }),
    props: [
      {
        key: 'w',
        dataType: 'STRING',
        isRequired: false,
        defaultValue: 'full',
        enumOptions: ['auto', 'sm', 'md', 'lg', 'full'],
        description: 'Banner width token or pixel integer.',
      },
      {
        key: 'alignSelfX',
        dataType: 'ENUM',
        isRequired: false,
        defaultValue: 'left',
        enumOptions: ['left', 'center', 'right', 'stretch'],
        description: 'Horizontal self-alignment.',
      },
      {
        key: 'alignSelfY',
        dataType: 'ENUM',
        isRequired: false,
        defaultValue: 'top',
        enumOptions: ['top', 'center', 'bottom', 'stretch'],
        description: 'Vertical self-alignment.',
      },
      ...BOX_STYLE_PROPS,
      {
        key: 'aspect',
        dataType: 'OBJECT',
        isRequired: false,
        defaultValue: '{"desktop":"16:9","tablet":"16:9","mobile":"16:9"}',
        enumOptions: [],
        description: 'Responsive aspect ratio for the banner media.',
      },
      {
        key: 'fit',
        dataType: 'ENUM',
        isRequired: true,
        defaultValue: 'cover',
        enumOptions: ['cover', 'contain', 'fill', 'none', 'scale-down'],
        description: 'Object-fit mode for the banner media.',
      },
      {
        key: 'focalPoint',
        dataType: 'OBJECT',
        isRequired: false,
        defaultValue: null,
        enumOptions: [],
        description: 'Optional focal point coordinates for cropping media.',
      },
      {
        key: 'mediaType',
        dataType: 'ENUM',
        isRequired: true,
        defaultValue: 'image',
        enumOptions: ['image', 'video'],
        description: 'Whether the banner renders an image or video.',
      },
      {
        key: 'desktopMediaUrl',
        dataType: 'IMAGE',
        isRequired: true,
        defaultValue: null,
        enumOptions: [],
        description: 'Desktop image or video URL (non-responsive: omit bp).',
      },
      {
        key: 'mobileMediaUrl',
        dataType: 'IMAGE',
        isRequired: false,
        defaultValue: null,
        enumOptions: [],
        description: 'Optional mobile-specific media URL (non-responsive: omit bp).',
      },
      {
        key: 'altText',
        dataType: 'STRING',
        isRequired: true,
        defaultValue: null,
        enumOptions: [],
        description:
          'Accessible alternative text describing the banner (non-responsive: omit bp).',
      },
      {
        key: 'overlay',
        dataType: 'JSON',
        isRequired: false,
        defaultValue: '{"type":"none"}',
        enumOptions: [],
        description:
          'Overlay config discriminated by type: none, solid (color, opacity 0–100), or gradient (color, opacity 0–100).',
      },
      {
        key: 'eyebrow',
        dataType: 'OBJECT',
        isRequired: false,
        defaultValue: null,
        enumOptions: [],
        description:
          'Optional small label object with value and TextConfig style props; update text via config.eyebrow.value (no bp).',
      },
      {
        key: 'title',
        dataType: 'OBJECT',
        isRequired: true,
        defaultValue: null,
        enumOptions: [],
        description:
          'Headline text object with value and TextConfig props; update text via config.title.value (no bp).',
      },
      {
        key: 'subtitle',
        dataType: 'OBJECT',
        isRequired: true,
        defaultValue: null,
        enumOptions: [],
        description:
          'Supporting text object with value and TextConfig props; update text via config.subtitle.value (no bp).',
      },
      {
        key: 'contentPosition',
        dataType: 'OBJECT',
        isRequired: false,
        defaultValue:
          '{"desktop":"middle-center","tablet":"middle-center","mobile":"middle-center"}',
        enumOptions: [
          'top-left',
          'top-center',
          'top-right',
          'middle-left',
          'middle-center',
          'middle-right',
          'bottom-left',
          'bottom-center',
          'bottom-right',
        ],
        description:
          'Responsive 9-point placement string for text content. Always update with bp (desktop/tablet/mobile) and one of the 9 position strings (e.g. middle-right).',
      },
      {
        key: 'contentSize',
        dataType: 'ENUM',
        isRequired: false,
        defaultValue: 'large',
        enumOptions: ['compact', 'medium', 'large', 'impact'],
        description: 'Scale of the banner typography.',
      },
      {
        key: 'primaryCta',
        dataType: 'OBJECT',
        isRequired: false,
        defaultValue: null,
        enumOptions: [],
        description:
          'Optional primary button object: { label: string, url: string ("/..." or "https://..."), style?: "solid"|"outline"|"ghost", size?: { desktop: "md", tablet: "md", mobile: "md" }, target?: "_self"|"_blank" } (defaults to colorPrimary surface). Never nest url inside an action object.',
      },
      {
        key: 'secondaryCta',
        dataType: 'OBJECT',
        isRequired: false,
        defaultValue: null,
        enumOptions: [],
        description:
          'Optional secondary button object: { label: string, url: string ("/..." or "https://..."), style?: "solid"|"outline"|"ghost", size?: { desktop: "md", tablet: "md", mobile: "md" }, target?: "_self"|"_blank" } (defaults to colorSecondary surface). Never nest url inside an action object.',
      },
      {
        key: 'ctaPosition',
        dataType: 'OBJECT',
        isRequired: false,
        defaultValue: null,
        enumOptions: [
          'top-left',
          'top-center',
          'top-right',
          'middle-left',
          'middle-center',
          'middle-right',
          'bottom-left',
          'bottom-center',
          'bottom-right',
        ],
        description:
          'Optional responsive 9-point placement string for CTA buttons. Always update config.ctaPosition with bp (desktop/tablet/mobile) and a position string like middle-right or bottom-right (not an object, and not alignSelfX).',
      },
      {
        key: 'posterMediaUrl',
        dataType: 'IMAGE',
        isRequired: false,
        defaultValue: null,
        enumOptions: [],
        description: 'Optional fallback poster image URL for video banners.',
      },
      {
        key: 'videoAutoplay',
        dataType: 'BOOLEAN',
        isRequired: false,
        defaultValue: 'false',
        enumOptions: [],
        description: 'Whether video banners autoplay.',
      },
    ],
  },
  {
    componentCategory: 'COMMERCE',
    typeKey: 'PRODUCT_CARD',
    displayName: 'Product Card',
    description:
      'Card component displaying a product thumbnail, title, optional subtitle, and body items (description, ratings, priceTag) using dynamic placeholder tokens.',
    usageGuidelines:
      'Use PRODUCT_CARD as the itemTemplate inside a COLLECTION_GRID. Always bind dynamic fields with interpolation placeholders like {{product.title}}, {{product.thumbnailUrl}}, {{product.price}}, {{product.currency}}, {{product.unit}}. Do not duplicate the same body item type in a card.',
    allowedChildren: [],
    exampleConfigJson: JSON.stringify({
      w: 'full',
      h: 'auto',
      alignSelfX: 'left',
      alignSelfY: 'top',
      padding: { top: 'sm', bottom: 'sm', left: 'sm', right: 'sm' },
      surfaceTheme: { backgroundColor: 'colorSurface' },
      border: 'default',
      borderRadius: 'md',
      thumbnail: {
        url: '{{product.thumbnailUrl}}',
        ratio: '1:1',
        fit: 'cover',
      },
      content: {
        layout: 'simple',
        header: {
          title: {
            value: '{{product.title}}',
            variant: 'h4',
            textAlign: { desktop: 'left', tablet: 'left', mobile: 'left' },
            decoration: 'none',
            textColor: 'colorTextPrimary',
            fontStyle: 'normal',
          },
        },
        body: [
          {
            type: 'priceTag',
            value: '{{product.price}}',
            currency: '{{product.currency}}',
            unit: '{{product.unit}}',
            format: {
              showUnit: true,
              showCurrency: true,
              unitSeparator: '/',
            },
          },
        ],
      },
    }),
    props: [
      ...BASE_PLACEMENT_PROPS,
      ...BOX_STYLE_PROPS,
      {
        key: 'thumbnail',
        dataType: 'OBJECT',
        isRequired: true,
        defaultValue: null,
        enumOptions: [],
        description:
          'Thumbnail object with url (URL or interpolated placeholder), ratio (standard aspect ratio like 1:1, 4:5, 4:3), and fit.',
      },
      {
        key: 'content',
        dataType: 'JSON',
        isRequired: true,
        defaultValue: null,
        enumOptions: [],
        description:
          'Card content object with layout ("simple"), header (title and optional subtitle with interpolated values + TextConfig), and body array (unique items of type description, ratings, or priceTag).',
      },
    ],
  },
  {
    componentCategory: 'COMMERCE',
    typeKey: 'PRODUCT_DETAILS',
    displayName: 'Product Details',
    description:
      'Full product detail view with responsive split/stacked layout, image gallery, product metadata (title, brand, price, ratings, stock, expirationDate, description, notes, tags, collections), and purchase actions.',
    usageGuidelines:
      'Place PRODUCT_DETAILS as the primary block on the PRODUCT page. Use split layout (50:50 or 60:40) on desktop/tablet and stacked on mobile. Enable stickyDetails for long descriptions or note lists.',
    allowedChildren: [],
    exampleConfigJson: JSON.stringify({
      w: 'full',
      h: 'auto',
      alignSelfX: 'left',
      alignSelfY: 'top',
      padding: { top: 'md', bottom: 'md', left: 'md', right: 'md' },
      surfaceTheme: { backgroundColor: 'transparent' },
      border: 'none',
      borderRadius: 'none',
      layout: { desktop: 'split', tablet: 'split', mobile: 'stacked' },
      mediaPosition: 'left',
      splitRatio: { desktop: '50:50', tablet: '50:50', mobile: '50:50' },
      gap: { desktop: 32, tablet: 24, mobile: 16 },
      stickyDetails: true,
      gallery: {
        aspectRatio: { desktop: '1:1', tablet: '1:1', mobile: '1:1' },
        fit: 'cover',
        thumbnailPosition: {
          desktop: 'bottom',
          tablet: 'bottom',
          mobile: 'bottom',
        },
        enableZoom: true,
      },
    }),
    props: [
      ...BASE_PLACEMENT_PROPS,
      ...BOX_STYLE_PROPS,
      {
        key: 'layout',
        dataType: 'OBJECT',
        isRequired: false,
        defaultValue: '{"desktop":"split","tablet":"split","mobile":"stacked"}',
        enumOptions: [],
        description:
          'Responsive layout mode: split (side-by-side) or stacked (vertical).',
      },
      {
        key: 'mediaPosition',
        dataType: 'ENUM',
        isRequired: false,
        defaultValue: 'left',
        enumOptions: ['left', 'right'],
        description: 'Gallery placement in split mode.',
      },
      {
        key: 'splitRatio',
        dataType: 'OBJECT',
        isRequired: false,
        defaultValue: '{"desktop":"50:50","tablet":"50:50","mobile":"50:50"}',
        enumOptions: [],
        description: 'Responsive gallery-to-details ratio (40:60, 50:50, 60:40).',
      },
      {
        key: 'gap',
        dataType: 'OBJECT',
        isRequired: false,
        defaultValue: '{"desktop":32,"tablet":24,"mobile":16}',
        enumOptions: [],
        description: 'Responsive gap between gallery and details in pixels.',
      },
      {
        key: 'stickyDetails',
        dataType: 'BOOLEAN',
        isRequired: false,
        defaultValue: 'true',
        enumOptions: [],
        description: 'Keeps product details sticky while scrolling gallery.',
      },
      {
        key: 'gallery',
        dataType: 'OBJECT',
        isRequired: true,
        defaultValue: null,
        enumOptions: [],
        description:
          'Gallery config: aspectRatio (responsive), fit, thumbnailPosition (bottom, left, none), enableZoom, optional borderRadius (px).',
      },
      {
        key: 'content',
        dataType: 'JSON',
        isRequired: true,
        defaultValue: null,
        enumOptions: [],
        description:
          'Controls visibility and styling for title, brand, price, ratings, stock, expirationDate, description, notes (list | accordion), showTags, and showCollections.',
      },
      {
        key: 'actions',
        dataType: 'JSON',
        isRequired: true,
        defaultValue: null,
        enumOptions: [],
        description:
          'Purchase actions: showQuantitySelector, itemNote (show, placeholder), addToCartButton, optional buyNowButton, and optional preOrderButton.',
      },
    ],
  },
];

export const KNOWLEDGE_ARTICLES: KnowledgeArticleSeed[] = [
  {
    title: 'Storefront Layout Tree & Flattened State',
    topic: 'LAYOUT_BUILDER',
    relatedComponentTypes: ['GRID', 'COLLECTION_GRID'],
    contentMarkdown: `Every storefront page has a single root \`GRID\` component. The editor stores the page as a flattened map (\`components: Record<id, FlattenComponent>\`) with explicit per-breakpoint slot assignments (\`slots.desktop\`, \`slots.tablet\`, \`slots.mobile\`).`,
    chunks: [
      {
        content:
          'Every storefront page must have a single root GRID component (componentCategory: COMPOSITE, componentType: GRID). Children are placed into 1-indexed numeric slot indices starting at 1 (never 0) per breakpoint: desktop, tablet, and mobile. For a grid with N columns, row 1 is slots 1..N, row 2 is slots N+1..2N, and spanning cards occupy every covered cell (colSpan × rowSpan). When inserting a component, always specify targetParentId, breakpoint, and a 1-indexed integer slot index >= 1.',
        metadata: { section: 'root-and-slots' },
      },
      {
        content:
          'In the flattened layout state, each component is indexed by its UUID in `components`. To update a nested config property use `update_component` with `targetComponentId`, a dot-separated `pathname` (e.g. `config.gap`), `value`, and optional `bp` (`desktop`, `tablet`, or `mobile`). To move a component between slots or parent grids, use `move_component` with `sourceParentId`, `sourceSlot`, `targetParentId`, `targetSlot`, and `breakpoint`.',
        metadata: { section: 'editing-ops' },
      },
    ],
  },
  {
    title: 'Using Uniform and Bento Grids Effectively',
    topic: 'LAYOUT_BUILDER',
    relatedComponentTypes: ['GRID', 'RICH_TEXT', 'BUTTON'],
    contentMarkdown: `Choose \`UNIFORM\` grids for clean rows and symmetric sections. Choose \`BENTO\` grids for editorial feature showcases where children span multiple columns or rows.`,
    chunks: [
      {
        content:
          'Use GRID with layout UNIFORM for vertical page stacks (cols: { desktop: 1, tablet: 1, mobile: 1 }), 3-column feature rows, or balanced two-column sections. Keep gap consistent across a page (typically 16px mobile, 24px tablet, 24–32px desktop).',
        metadata: { section: 'uniform-grid' },
      },
      {
        content:
          'Use GRID with layout BENTO for asymmetric showcase sections. Set densePacking: true so CSS grid fills gaps automatically, and assign responsive colSpan and rowSpan on child components (for example colSpan 2, rowSpan 2 for a featured card next to smaller stacked cards). Always fall back to cols: 1 on mobile so cards stay readable.',
        metadata: { section: 'bento-grid' },
      },
      {
        content:
          'Empty grid slots render differently between modes: in the edit page, empty slots appear as visible dashed dropzones so the user knows they can fill them; in active mode (public view), the dropzone box disappears and a blank space remains. To remove an empty trailing slot or blank space after deleting or moving a child (for example, 2 cards left in a 1-row × 3-column grid), compact any gap with move_component and then reduce config.cols for that breakpoint (or reduce config.rows if an entire row is empty) so the grid tightly fits its remaining children.',
        metadata: { section: 'empty-slots-and-resizing' },
      },
    ],
  },
  {
    title: 'Color Palette Tokens & Contrast Guidelines',
    topic: 'THEME_BRANDING',
    relatedComponentTypes: ['GRID', 'RICH_TEXT', 'BUTTON', 'HERO_BANNER'],
    contentMarkdown: `Always prefer palette tokens over hardcoded hex values so switching a release theme updates the entire storefront automatically.`,
    chunks: [
      {
        content:
          'Storefront color palettes expose 11 camelCase semantic tokens: colorBackground, colorSurface, colorBorder, colorTextPrimary, colorTextSecondary, colorPrimary, colorPrimaryForeground, colorSecondary, colorSecondaryForeground, colorAccent, and colorAccentForeground. On components (such as surfaceTheme), prefer these tokens instead of hardcoded hex codes so theme edits stay coherent. When updating the theme palette itself with propose_theme_patch, use these exact camelCase keys and pass valid hex color values (#RGB, #RRGGBB, or #RRGGBBAA)—never token names or "transparent".',
        metadata: { section: 'palette-tokens' },
      },
      {
        content:
          'When configuring surfaceTheme on a component, setting backgroundColor to colorPrimary, colorSecondary, or colorAccent automatically pairs with the matching foreground token (colorPrimaryForeground, colorSecondaryForeground, colorAccentForeground). For HERO_BANNER text over photos, apply a solid or gradient overlay with opacity between 40 and 70 so headlines remain legible.',
        metadata: { section: 'contrast-and-overlays' },
      },
    ],
  },
  {
    title: 'Typography & Spacing Hierarchy',
    topic: 'THEME_BRANDING',
    relatedComponentTypes: ['RICH_TEXT', 'PRODUCT_CARD', 'PRODUCT_DETAILS'],
    contentMarkdown: `Consistent typography and spacing give bakery storefronts a polished, appetizing look.`,
    chunks: [
      {
        content:
          `Theme typography uses camelCase keys: headingFont, bodyFont, headingWeight (standard CSS integer weights 100–900, e.g. 400, 500, 600, 700), bodyWeight (100–900), headingLineHeight (unitless number 0.8–2.5, e.g. 1.2), bodyLineHeight (unitless number 1.0–2.5, e.g. 1.5), headingLetterSpacing (numeric value in em from -0.1 to 0.5, e.g. -0.02—never pass strings like "0.02em"), and bodyLetterSpacing (numeric value in em from -0.1 to 0.5). Allowed Google fonts: ${GoogleFontTypeSchema.options.join(', ')}. Allowed system fonts: ${SystemFontTypeSchema.options.join(', ')}. Leave component fontWeight unset when you want text to inherit the theme weights automatically.`,
        metadata: { section: 'typography-inheritance' },
      },
      {
        content:
          'Use padding tokens (none, sm, md, lg) for predictable rhythm. Apply padding md to content sections and cards sitting on colorSurface, and padding none on full-bleed HERO_BANNER containers.',
        metadata: { section: 'spacing-rhythm' },
      },
    ],
  },
  {
    title: 'Styling Rich Text Components (HTML & Lexical Compatibility)',
    topic: 'LAYOUT_BUILDER',
    relatedComponentTypes: ['RICH_TEXT'],
    contentMarkdown: `RICH_TEXT renders \`config.content.body\` inside a \`.rich-text-content\` wrapper under \`[data-storefront-theme]\` and edits it with Lexical. Use semantic HTML tags and compatible inline styles—never Tailwind utility classes inside the HTML body.`,
    chunks: [
      {
        content:
          'RICH_TEXT renders config.content.body inside `<div class="rich-text-content max-h-full max-w-full wrap-break-word whitespace-pre-wrap overflow-hidden">` under `[data-storefront-theme]`. Do NOT put class attributes (like Tailwind classes) in saved HTML because the Lexical editor strips `class` attributes on export (`removeClassesExportDOM`). Use semantic tags instead: `<h1>`–`<h4>` for headings (automatically styled by `[data-storefront-theme]` with `--font-heading`, `--font-heading-weight`, `--font-heading-line-height`, `--font-heading-letter-spacing`, and `--text-h1`..`--text-h4`), `<p>` for paragraphs, `<strong>` for bold, `<em>` for italic, `<u>` for underline, and `<s>` for strikethrough.',
        metadata: { section: 'rich-text-tags-and-classes' },
      },
      {
        content:
          'For inline text styles in RICH_TEXT, wrap text in `<span style="...">` inside `<p>` or `<h1>`–`<h4>`. Allowed font-size values are pixel numbers from 8px to 72px (e.g. `style="font-size: 16px;"`); globals.css automatically applies `line-height: 1` on `p:has(> span[style*=\'font-size\'])` and `line-height: var(--font-body-line-height)` on the inner span. For `color` and `background-color`, prefer `rgb(r, g, b)` format (matching `parseAllowedColor` in RichTextEditor so styles survive when a user double-clicks to re-open the Lexical editor). Use `style="text-align: center;"` (or left/right/justify) directly on `<p>` or `<h1>`–`<h4>`.',
        metadata: { section: 'rich-text-inline-styles' },
      },
      {
        content:
          'Keep container styling on the RICH_TEXT component `config` (`surfaceTheme`, `padding`, `border`, `borderRadius`), not inside `config.content.body`. Leave `color` unset on headings and paragraphs when you want them to inherit the component `surfaceTheme.foregroundColor` automatically. Example body: `<h3><strong>Nguyên liệu tuyển chọn</strong></h3><p><span style="font-size: 15px;">Bột bánh dẻo, hạt sen thông tim.</span></p>`.',
        metadata: { section: 'rich-text-example' },
      },
    ],
  },
  {
    title: 'Configuring Hero Banners for Bakery Storefronts',
    topic: 'COMMERCE_BLOCKS',
    relatedComponentTypes: ['HERO_BANNER'],
    contentMarkdown: `Best practices for hero banners on HOME and seasonal campaign pages.`,
    chunks: [
      {
        content:
          'Place HERO_BANNER in slot 1 (grids are 1-indexed, starting at 1) of the HOME page root grid. Choose aspect 16:9 or 21:9 on desktop and 4:3 on mobile with fit: cover. Note that title, subtitle, and eyebrow are objects—update their text via config.title.value, config.subtitle.value, or config.eyebrow.value (without bp). Provide meaningful altText and reuse existing desktopMediaUrl / mobileMediaUrl values from the storefront context when needed (never pass file upload fields).',
        metadata: { section: 'hero-placement' },
      },
      {
        content:
          'Keep hero eyebrow short (2–4 words), title punchy (3–7 words), and subtitle concise (1 sentence). If both primaryCta and secondaryCta are enabled, set config.ctaPosition with bp (desktop/tablet/mobile) to one of the 9-point strings (top-left, top-center, top-right, middle-left, middle-center, middle-right, bottom-left, bottom-center, bottom-right) so buttons sit where requested (e.g. middle-right or bottom-right) and never overlap text.',
        metadata: { section: 'hero-copy-and-ctas' },
      },
    ],
  },
  {
    title: 'Building Product Catalogs with Collection Grid & Product Card',
    topic: 'COMMERCE_BLOCKS',
    relatedComponentTypes: ['COLLECTION_GRID', 'PRODUCT_CARD'],
    contentMarkdown: `How to wire dynamic product data sources and card templates correctly.`,
    chunks: [
      {
        content:
          'COLLECTION_GRID is a REPEATER that requires a dataSource object and a single itemTemplate (PRODUCT_CARD). Supported dataSource types are: preset (best_sellers or new_arrivals), collection (collectionSlug), query (tags, minPrice, maxPrice, sort, inStockOnly), and route (route_query or related_products).',
        metadata: { section: 'data-sources' },
      },
      {
        content:
          'Inside PRODUCT_CARD, always use interpolated placeholder strings for dynamic product fields (such as {{product.thumbnailUrl}}, {{product.title}}, {{product.price}}, {{product.currency}}, {{product.unit}}). Do not include URLs inside interpolated strings, and do not repeat the same body item type (description, ratings, priceTag) twice in one card.',
        metadata: { section: 'card-placeholders' },
      },
    ],
  },
  {
    title: 'Designing Product Detail Pages',
    topic: 'COMMERCE_BLOCKS',
    relatedComponentTypes: ['PRODUCT_DETAILS', 'COLLECTION_GRID'],
    contentMarkdown: `Recommended structure and options for the PRODUCT page.`,
    chunks: [
      {
        content:
          'Use PRODUCT_DETAILS as the main block on the PRODUCT page with layout split (50:50 or 60:40) on desktop/tablet and stacked on mobile. Enable stickyDetails: true when showing full descriptions, expirationDate, or accordion notes.',
        metadata: { section: 'pdp-layout' },
      },
      {
        content:
          'Follow PRODUCT_DETAILS with a COLLECTION_GRID using dataSource { type: "route", mode: "related_products" } to encourage cross-selling without leaving the product page.',
        metadata: { section: 'related-products' },
      },
    ],
  },
  {
    title: 'Page Types, Slugs & Publishing Releases',
    topic: 'PUBLISHING',
    relatedComponentTypes: ['GRID', 'HERO_BANNER', 'COLLECTION_GRID', 'PRODUCT_DETAILS'],
    contentMarkdown: `How storefront releases, page types, slugs, and publishing work safely.`,
    chunks: [
      {
        content:
          'Supported page types are HOME, COLLECTION, PRODUCT, ABOUT_US, COLLECTION_LIST, SEARCH, and CUSTOM. Slugs must be lowercase alphanumeric words separated by single hyphens (matching /^[a-z0-9]+(-[a-z0-9]+)*$/). Avoid changing the HOME page slug.',
        metadata: { section: 'page-types-and-slugs' },
      },
      {
        content:
          'Vendors edit draft or inactive storefront releases before activating them. All AI layout suggestions are returned as proposed patches that must be explicitly accepted/applied in the editor and saved by the vendor — changes are never published automatically.',
        metadata: { section: 'release-workflow' },
      },
    ],
  },
];
