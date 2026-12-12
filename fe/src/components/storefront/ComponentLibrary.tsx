// components/storefront/ComponentLibrary.tsx
import getUnplacedComponents from '@/hooks/storefront/getUnplacedComponents';
import { GrabOffsetModifier } from '@/hooks/storefront/useLayoutComponent';
import useStorefrontCanvasContext from '@/hooks/storefront/useStorefrontCanvasContext';
import useStorefrontLayoutContext from '@/hooks/storefront/useStorefrontLayoutContext';
import useVendorStorefrontContext from '@/hooks/storefront/useVendorStorefrontContext';
import { ComponentType } from '@/types/layout-component';
import {
  HeroBannerCommerceComponent,
  ProductCardCommerceComponent,
  ProductDetailsCommerceComponent,
} from '@/types/layout-component/commerce-component';
import { RichTextLeafComponent } from '@/types/layout-component/leaf-component';
import { buildThemeStyle } from '@/utils/buildThemeStyle';
import {
  FlattenComponent,
  FlattenCompositeComponent,
  FlattenRepeaterComponent,
} from '@/utils/flattenLayout';
import { useDraggable } from '@dnd-kit/react';
import { useEffect, useMemo, useRef, useState } from 'react';
import Icon from '../ui/Icon';
import NodeRenderer, { NodeRendererMode } from './NodeRenderer';

type ComponentLibraryProps = {
  isOpen: boolean;
  toggleConfig: () => void;
};

type ComponentPreviewMeta = {
  category: string;
  description: string;
  previewHeightClass?: string;
};

const HERO_PLACEHOLDER_SVG = `data:image/svg+xml;utf8,${encodeURIComponent(
  `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 800 450" fill="none">
    <defs>
      <linearGradient id="bg" x1="0" y1="0" x2="800" y2="450" gradientUnits="userSpaceOnUse">
        <stop offset="0%" stop-color="#78350F"/>
        <stop offset="50%" stop-color="#92400E"/>
        <stop offset="100%" stop-color="#451A03"/>
      </linearGradient>
      <radialGradient id="glow" cx="0.5" cy="0.4" r="0.6">
        <stop offset="0%" stop-color="#FDE68A" stop-opacity="0.35"/>
        <stop offset="100%" stop-color="#FDE68A" stop-opacity="0"/>
      </radialGradient>
    </defs>
    <rect width="800" height="450" fill="url(#bg)"/>
    <rect width="800" height="450" fill="url(#glow)"/>
    <circle cx="140" cy="90" r="120" fill="#F59E0B" fill-opacity="0.12"/>
    <circle cx="680" cy="370" r="150" fill="#FBBF24" fill-opacity="0.1"/>
  </svg>`,
)}`;

// 1. COMPOSITE: GRID
export const DEFAULT_GRID_PREVIEW: FlattenCompositeComponent = {
  id: 'preview-grid',
  name: 'Grid Layout',
  type: 'COMPOSITE',
  componentType: 'GRID',
  children: [],
  slots: {
    desktop: {},
    tablet: {},
    mobile: {},
  },
  config: {
    w: 'full',
    alignSelfX: 'stretch',
    alignSelfY: 'stretch',
    padding: { top: 'none', bottom: 'none', left: 'none', right: 'none' },
    surfaceTheme: { backgroundColor: 'transparent' },
    layout: 'UNIFORM',
    cols: { desktop: 2, tablet: 2, mobile: 1 },
    rows: { desktop: 1, tablet: 1, mobile: 2 },
    gap: { desktop: 12, tablet: 10, mobile: 8 },
    borderRadius: 8,
    densePacking: false,
    rowHeight: {
      desktop: { mode: 'auto', minHeightPx: 96 },
      tablet: { mode: 'auto', minHeightPx: 96 },
      mobile: { mode: 'auto', minHeightPx: 88 },
    },
  },
};

// 2. COMMERCE: HERO_BANNER
export const DEFAULT_HERO_BANNER_PREVIEW: HeroBannerCommerceComponent = {
  id: 'preview-hero-banner',
  name: 'Hero Banner',
  type: 'COMMERCE',
  componentType: 'HERO_BANNER',
  config: {
    w: 'full',
    alignSelfX: 'stretch',
    alignSelfY: 'stretch',
    // Chữ và nút cách mép banner (ảnh nền vẫn tràn sát mép); chỉnh ở mục Box Style
    padding: { top: 'lg', bottom: 'lg', left: 'lg', right: 'lg' },
    surfaceTheme: { backgroundColor: 'transparent' },
    mediaType: 'image',
    desktopMediaUrl: HERO_PLACEHOLDER_SVG,
    mobileMediaUrl: null,
    altText: 'Artisan Breads & Pastries',
    aspect: { desktop: '16:9', tablet: '16:9', mobile: '4:3' },
    fit: 'cover',
    focalPoint: { x: 0.5, y: 0.5 },
    overlay: { type: 'gradient', color: '#18181B', opacity: 55 },
    contentPosition: {
      desktop: 'middle-center',
      tablet: 'middle-center',
      mobile: 'middle-center',
    },
    contentSize: 'compact',
    eyebrow: {
      value: 'HANDCRAFTED DAILY',
      textColor: '#FDE68A',
      textAlign: { desktop: 'center', tablet: 'center', mobile: 'center' },
      fontWeight: 'semibold',
      fontStyle: 'normal',
      decoration: 'none',
    },
    title: {
      value: 'Artisan Bakery',
      textColor: '#FFFFFF',
      textAlign: { desktop: 'center', tablet: 'center', mobile: 'center' },
      fontWeight: 'bold',
      fontStyle: 'normal',
      decoration: 'none',
    },
    subtitle: {
      value:
        'Freshly baked sourdough and pastries made with local ingredients.',
      textColor: '#E4E4E7',
      textAlign: { desktop: 'center', tablet: 'center', mobile: 'center' },
      fontWeight: 400,
      fontStyle: 'normal',
      decoration: 'none',
    },
  },
};

// 3. COMMERCE: PRODUCT_CARD
export const DEFAULT_PRODUCT_CARD_PREVIEW: ProductCardCommerceComponent = {
  id: 'preview-product-card',
  name: 'Product Card',
  type: 'COMMERCE',
  componentType: 'PRODUCT_CARD',
  config: {
    w: 'full',
    alignSelfX: 'stretch',
    alignSelfY: 'stretch',
    padding: { top: 'sm', bottom: 'sm', left: 'sm', right: 'sm' },
    surfaceTheme: { backgroundColor: 'colorSurface', foregroundColor: 'colorTextPrimary' },
    thumbnail: {
      url: '{{ product.media.0.url }}',
      ratio: '1:1',
      fit: 'cover',
    },
    content: {
      layout: 'simple',
      header: {
        title: {
          value: 'Classic Butter Croissant',
          textColor: '#18181B',
          textAlign: { desktop: 'left', tablet: 'left', mobile: 'left' },
          fontWeight: 'bold',
          fontStyle: 'normal',
          decoration: 'none',
        },
        subtitle: {
          value: 'Flaky layers with French butter',
          textColor: '#71717A',
          textAlign: { desktop: 'left', tablet: 'left', mobile: 'left' },
          fontWeight: 400,
          fontStyle: 'normal',
          decoration: 'none',
        },
      },
      body: [
        {
          type: 'priceTag',
          value: '45.000',
          currency: 'VND',
          unit: 'cái',
          format: {
            showUnit: true,
            showCurrency: true,
            unitSeparator: '/',
          },
        },
        {
          type: 'ratings',
          value: '4.9',
          ratingType: 'stars',
          color: '#EAB308',
        },
      ],
    },
  },
};

// What a dropped Product Card starts with: the preview's sample text replaced by the fields of the
// product it repeats, sized for a grid cell
const PRODUCT_CARD_BLUEPRINT: ProductCardCommerceComponent = {
  ...DEFAULT_PRODUCT_CARD_PREVIEW,
  config: {
    ...DEFAULT_PRODUCT_CARD_PREVIEW.config,
    content: {
      layout: 'simple',
      header: {
        title: {
          ...DEFAULT_PRODUCT_CARD_PREVIEW.config.content.header.title,
          variant: 'body',
          textColor: 'colorTextPrimary',
          fontWeight: 'semibold',
          value: '{{product.title}}',
        },
      },
      body: [
        {
          type: 'priceTag',
          value: '{{product.unitPrice}}',
          currency: '{{product.currency}}',
          unit: '{{product.unit}}',
          format: { showUnit: true, showCurrency: true, unitSeparator: '/' },
        },
      ],
    },
  },
};

// 4. LEAF: RICH_TEXT
export const DEFAULT_RICH_TEXT_PREVIEW: RichTextLeafComponent = {
  id: 'preview-rich-text',
  name: 'Rich Text Block',
  type: 'LEAF',
  componentType: 'RICH_TEXT',
  config: {
    w: 'full',
    alignSelfX: 'stretch',
    alignSelfY: 'stretch',
    padding: { top: 'sm', bottom: 'sm', left: 'sm', right: 'sm' },
    surfaceTheme: { backgroundColor: 'colorSurface', foregroundColor: 'colorTextPrimary' },
    content: {
      body: '<h3 style="font-size: 15px; font-weight: 700; color: #18181b; margin-bottom: 4px;">Our Baking Philosophy</h3><p style="font-size: 12px; color: #52525b; line-height: 1.45;">Every batch is naturally fermented for 24 hours to develop rich flavor, crisp crust, and an open crumb.</p>',
      format: 'html',
    },
  },
};

// 5. REPEATER: COLLECTION_GRID
export const DEFAULT_COLLECTION_GRID_PREVIEW: FlattenRepeaterComponent = {
  id: 'preview-collection-grid',
  name: 'Collection Grid',
  type: 'REPEATER',
  componentType: 'COLLECTION_GRID',
  itemTemplate: null,
  config: {
    w: 'full',
    alignSelfX: 'stretch',
    alignSelfY: 'stretch',
    padding: { top: 'none', bottom: 'none', left: 'none', right: 'none' },
    surfaceTheme: { backgroundColor: 'transparent' },
    cols: { desktop: 4, tablet: 2, mobile: 1 },
    gap: { desktop: 16, tablet: 16, mobile: 12 },
    dataSource: {
      type: 'preset',
      preset: 'best_sellers',
    },
    layout: 'pagination',
    pageSize: 8,
  },
};

export const DEFAULT_PRODUCT_DETAILS_PREVIEW: ProductDetailsCommerceComponent =
  {
    id: 'preview-product-details',
    name: 'Product Details',
    type: 'COMMERCE',
    componentType: 'PRODUCT_DETAILS',
    config: {
      w: 'full',
      alignSelfX: 'stretch',
      alignSelfY: 'stretch',
      padding: { top: 'md', bottom: 'md', left: 'md', right: 'md' },
      surfaceTheme: { backgroundColor: 'colorSurface', foregroundColor: 'colorTextPrimary' },
      layout: { desktop: 'stacked', tablet: 'stacked', mobile: 'stacked' },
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
        borderRadius: 8,
      },
      content: {
        title: {
          textColor: '#18181b',
          textAlign: { desktop: 'left', tablet: 'left', mobile: 'left' },
          fontWeight: 700,
          fontStyle: 'normal',
          decoration: 'none',
        },
        brand: {
          show: true,
          style: {
            textColor: '#71717a',
            textAlign: { desktop: 'left', tablet: 'left', mobile: 'left' },
            fontWeight: 500,
            fontStyle: 'normal',
            decoration: 'none',
          },
        },
        price: {
          format: {
            showUnit: true,
            showCurrency: true,
            unitSeparator: '/',
          },
        },
        ratings: {
          show: true,
          ratingType: 'stars',
          color: 'colorAccent',
        },
        stock: {
          show: true,
          showExactCount: false,
        },
        expirationDate: {
          show: true,
          style: {
            textColor: '#71717a',
            textAlign: { desktop: 'left', tablet: 'left', mobile: 'left' },
            fontWeight: 400,
            fontStyle: 'normal',
            decoration: 'none',
          },
        },
        description: {
          show: true,
          style: {
            textColor: '#3f3f46',
            textAlign: { desktop: 'left', tablet: 'left', mobile: 'left' },
            fontWeight: 400,
            fontStyle: 'normal',
            decoration: 'none',
          },
        },
        notes: {
          show: true,
          layout: 'accordion',
          heading: 'Notes',
          style: {
            textColor: '#18181b',
            textAlign: { desktop: 'left', tablet: 'left', mobile: 'left' },
            fontWeight: 500,
            fontStyle: 'normal',
            decoration: 'none',
          },
        },
        showTags: true,
        showCollections: false,
      },
      actions: {
        showQuantitySelector: true,
        itemNote: {
          show: true,
          placeholder: 'Ghi chú cho món hàng…',
        },
        addToCartButton: {
          label: 'Thêm vào giỏ hàng',
          style: 'solid',
          surfaceTheme: {
            backgroundColor: 'colorPrimary',
            foregroundColor: 'colorPrimaryForeground',
          },
          padding: { top: 'sm', bottom: 'sm', left: 'md', right: 'md' },
          borderRadius: 'md',
          size: { desktop: 'md', tablet: 'md', mobile: 'md' },
        },
      },
    },
  };

export const COMPONENT_PREVIEWS: FlattenComponent[] = [
  DEFAULT_GRID_PREVIEW,
  DEFAULT_HERO_BANNER_PREVIEW,
  DEFAULT_PRODUCT_CARD_PREVIEW,
  DEFAULT_PRODUCT_DETAILS_PREVIEW,
  DEFAULT_RICH_TEXT_PREVIEW,
  DEFAULT_COLLECTION_GRID_PREVIEW,
];

/** The component a library card adds when dropped (its preview, unless it has a blueprint). */
export const getComponentBlueprint = (previewId: string) =>
  previewId === PRODUCT_CARD_BLUEPRINT.id
    ? PRODUCT_CARD_BLUEPRINT
    : COMPONENT_PREVIEWS.find((c) => c.id === previewId);

const COMPONENT_META: Record<string, ComponentPreviewMeta> = {
  'preview-grid': {
    category: 'Layout',
    description:
      'Multi-column container for organizing nested components into responsive rows and slots.',
    previewHeightClass: 'h-30',
  },
  'preview-hero-banner': {
    category: 'Commerce',
    description:
      'Full-width focal banner with background media, tinted overlay, and aligned headline copy.',
    previewHeightClass: 'h-38',
  },
  'preview-product-card': {
    category: 'Commerce',
    description:
      'Merchandising card displaying product thumbnail, title, pricing, and customer rating.',
    previewHeightClass: 'flex-1 min-h-0',
  },
  'preview-product-details': {
    category: 'Commerce',
    description:
      'Full product details section with image gallery, pricing, stock, notes, and cart actions.',
    previewHeightClass: 'flex-1 min-h-0',
  },
  'preview-rich-text': {
    category: 'Content',
    description:
      'Formatted editorial text block supporting headings, paragraphs, and inline styles.',
    previewHeightClass: 'h-28',
  },
  'preview-collection-grid': {
    category: 'Repeater',
    description:
      'Dynamic paginated grid that automatically repeats a template across storefront items.',
    previewHeightClass: 'h-36',
  },
};

const ComponentLibraryCard = ({ c }: { c: FlattenComponent }) => {
  const meta = COMPONENT_META[c.id];
  const containerRef = useRef<HTMLDivElement>(null);
  const contentRef = useRef<HTMLDivElement>(null);
  const { currentRelease } = useVendorStorefrontContext();
  const themeStyle = useMemo(
    () => buildThemeStyle(currentRelease?.themeSettings),
    [currentRelease?.themeSettings],
  );

  const { ref: dragRef } = useDraggable({
    id: c.id,
    type: c.type,
    data: {
      componentId: c.id,
      isPreview: true,
    },
    modifiers: [GrabOffsetModifier],
  });

  useEffect(() => {
    const container = containerRef.current;
    const content = contentRef.current;
    if (!container || !content) return;

    const updateScale = () => {
      const availableHeight = container.clientHeight;
      const contentHeight = content.scrollHeight;

      if (contentHeight > availableHeight && availableHeight > 0) {
        content.style.transform = `scale(${availableHeight / contentHeight})`;
      } else {
        content.style.transform = '';
      }
    };

    updateScale();

    const observer = new ResizeObserver(updateScale);
    observer.observe(container);
    observer.observe(content);
    return () => observer.disconnect();
  }, [c.id]);

  return (
    <div
      ref={dragRef}
      data-preview='true'
      className='group flex flex-col shrink-0 max-h-100 overflow-hidden rounded-xl border border-line/90 bg-surface p-3.5 shadow-2xs transition-all hover:border-border hover:shadow-sm cursor-grab active:cursor-grabbing select-none'
    >
      <div className='flex flex-col gap-2 min-h-0 flex-1 overflow-hidden pointer-events-none'>
        {/* Top: Component Name & Category */}
        <div className='flex shrink-0 items-center justify-between gap-2'>
          <div className='flex items-center gap-1.5 min-w-0'>
            <Icon
              name='grip-vertical'
              width={14}
              height={14}
              className='shrink-0 text-ink-subtle transition-colors group-hover:text-ink-muted'
            />
            <span className='truncate text-xs font-semibold text-ink'>
              {c.name}
            </span>
          </div>
          <span className='shrink-0 rounded-full bg-surface-soft px-2 py-0.5 text-[10px] font-medium text-ink-muted'>
            {meta?.category ?? c.type}
          </span>
        </div>

        {/* Middle: Framed Live Preview */}
        <div
          className={`relative w-full ${meta?.previewHeightClass ?? 'aspect-video'} overflow-hidden rounded-lg border border-line/80 bg-highlight-soft p-2`}
          style={{
            backgroundImage:
              'radial-gradient(#d4d4d8 0.75px, transparent 0.75px)',
            backgroundSize: '10px 10px',
          }}
        >
          <div
            ref={containerRef}
            className='relative h-full w-full overflow-hidden rounded-md'
          >
            <div
              ref={contentRef}
              data-storefront-view
              data-storefront-theme
              style={themeStyle}
              className='w-full origin-top bg-(--color-background,var(--color-page)) text-(--color-text-primary,var(--color-ink))'
            >
              <NodeRenderer component={c} mode={NodeRendererMode.Preview} />
            </div>
          </div>
        </div>

        {/* Bottom: Description */}
        {meta?.description && (
          <p className='shrink-0 text-[11px] leading-relaxed text-ink-muted'>
            {meta.description}
          </p>
        )}
      </div>
    </div>
  );
};

const COMPONENT_TABS: Array<{
  value: ComponentType | 'ALL' | 'UNPLACED';
  label: string;
}> = [
  { value: 'ALL', label: 'All' },
  { value: 'LEAF', label: 'Leaf' },
  { value: 'COMMERCE', label: 'Commerce' },
  { value: 'COMPOSITE', label: 'Composite' },
  { value: 'REPEATER', label: 'Repeater' },
  { value: 'UNPLACED', label: 'Unplaced' },
];

const ComponentLibrary = ({ isOpen, toggleConfig }: ComponentLibraryProps) => {
  const [type, setType] = useState<ComponentType | 'ALL' | 'UNPLACED'>('ALL');

  const { breakpoint } = useStorefrontCanvasContext();
  const { state } = useStorefrontLayoutContext();
  const components = Object.values(state.components);
  const currentBp = breakpoint === 'fluid' ? 'desktop' : breakpoint;
  const unplacedIds = getUnplacedComponents(components, currentBp);
  const unplacedComponents = [...components].filter((c) =>
    unplacedIds.has(c.id),
  );

  const filteredComponents =
    type === 'UNPLACED'
      ? unplacedComponents
      : COMPONENT_PREVIEWS.filter((c) => {
          if (type === 'ALL') {
            return true;
          }
          return c.type === type;
        });

  return (
    <aside
      aria-label='Component Library'
      className={`absolute top-0 bottom-0 left-0 z-50 flex flex-col min-w-0 w-90 pointer-events-auto ${
        isOpen ? 'translate-x-0' : '-translate-x-full'
      } bg-surface border-r border-line shadow-sm transition-transform duration-200 ease-out`}
    >
      <button
        type='button'
        aria-label={
          isOpen ? 'Collapse component library' : 'Expand component library'
        }
        className='absolute right-0 top-6 p-1 translate-x-full flex items-center justify-center rounded-r-md border-r border-y border-line bg-surface shadow-md text-ink-muted hover:text-ink'
        onClick={toggleConfig}
      >
        <Icon
          name='triangle-left'
          className={`transition-all duration-100 ${isOpen ? '' : 'rotate-180'}`}
        />
      </button>
      {/* Sidebar Header */}
      <div className='shrink-0 border-b border-line px-5 py-4'>
        <h2 className='text-sm font-semibold text-ink'>Components</h2>
        <p className='mt-0.5 text-xs text-ink-muted'>
          Drag a component onto any empty slot in the canvas.
        </p>
      </div>
      {/* Component Cards */}
      <div className='flex flex-col flex-1 min-h-0 gap-4 p-5 overflow-y-auto scroll-smooth scrollbar-thin scrollbar-gutter-both'>
        {filteredComponents.map((c) => {
          return <ComponentLibraryCard key={c.id} c={c} />;
        })}
      </div>

      {/* Tabs */}
      {isOpen && (
        <div
          role='tablist'
          aria-label='Filter components by category'
          aria-orientation='vertical'
          className='absolute right-0 top-18 flex flex-col gap-2 translate-x-full'
        >
          {COMPONENT_TABS.map((tab) => {
            const isActive = type === tab.value;
            const label =
              tab.value === 'UNPLACED'
                ? `${tab.label} (${unplacedComponents.length})`
                : tab.label;
            return (
              <button
                key={tab.value}
                type='button'
                role='tab'
                aria-selected={isActive}
                onClick={() => setType(tab.value)}
                className={`[writing-mode:vertical-rl] rotate-180 rounded-l-lg border border-r-0 px-2 py-2 text-[11px] tracking-wide transition-all cursor-pointer ${
                  isActive
                    ? 'border-line bg-surface font-semibold text-ink shadow-sm'
                    : 'border-line/80 bg-surface-soft/90 font-medium text-ink-muted hover:bg-surface hover:text-ink'
                }`}
              >
                {label}
              </button>
            );
          })}
        </div>
      )}
    </aside>
  );
};

export default ComponentLibrary;
