// components/storefront/ConfigSidebar.tsx
import useStorefrontCanvasContext from '@/hooks/storefront/useStorefrontCanvasContext';
import { FlattenComponent } from '@/utils/flattenLayout';
import { useMemo, useState } from 'react';
import Icon from '../ui/Icon';
import BaseLayoutSections from './config-sections/BaseLayoutSections';
import { InspectorFilterContext } from './config-sections/InspectorFilterContext';
import { CollectionGridSectionId } from './inspectors/CollectionGridInspector';
import { GridSectionId } from './inspectors/GridInspector';
import { HeroBannerSectionId } from './inspectors/HeroBannerInspector';
import { ProductCardSectionId } from './inspectors/ProductCardInspector';
import { ProductDetailsSectionId } from './inspectors/ProductDetailsInspector';
import { COMPONENT_INSPECTORS } from './inspectors/registry';

export type SectionId =
  | 'dimensions'
  | 'alignment'
  | 'padding'
  | 'theme'
  | 'bento'
  | HeroBannerSectionId
  | GridSectionId
  | CollectionGridSectionId
  | ProductCardSectionId
  | ProductDetailsSectionId;

type ComponentInspectorProps = {
  isOpen: boolean;
  toggleConfig: () => void;
  component: FlattenComponent;
  onUpdate: (pathname: string, value: unknown) => void;
};

const ComponentInspector = ({
  isOpen,
  toggleConfig,
  component,
  onUpdate,
}: ComponentInspectorProps) => {
  const { breakpoint } = useStorefrontCanvasContext();

  const isBentoItem =
    'colSpan' in component.config && 'rowSpan' in component.config;

  const [sections, setSections] = useState<Record<SectionId, boolean>>({
    dimensions: true,
    alignment: true,
    padding: true,
    theme: true,
    ...(component.componentType === 'HERO_BANNER' && {
      'hero-overlay': true,
      'hero-content': true,
      'hero-cta': true,
      'hero-banner-image': true,
    }),
    ...(component.componentType === 'GRID' && {
      'grid-layout': true,
      'grid-tracks': true,
    }),
    ...(component.componentType === 'COLLECTION_GRID' && {
      'collection-grid-data-source': true,
      'collection-grid-layout': true,
    }),
    ...(component.componentType === 'PRODUCT_CARD' && {
      'product-card-thumbnail': true,
      'product-card-header': true,
      'product-card-body': true,
    }),
    ...(component.componentType === 'PRODUCT_DETAILS' && {
      'product-details-layout': true,
      'product-details-gallery': true,
      'product-details-content': true,
      'product-details-actions': true,
    }),
    ...(isBentoItem && { bento: true }),
  } as Record<SectionId, boolean>);

  const [query, setQuery] = useState('');
  const normalizedQuery = query.trim().toLowerCase();

  const [activeSectionId, setActiveSectionId] = useState<SectionId | null>(
    null,
  );

  const toggleSection = (id: SectionId) => {
    setSections((prev) => ({ ...prev, [id]: !prev[id] }));
  };

  const sectionOrder: SectionId[] = useMemo(
    () =>
      [
        'dimensions',
        'alignment',
        'padding',
        'theme',
        'hero-banner-image',
        'hero-overlay',
        'hero-content',
        'hero-cta',
        'grid-layout',
        'grid-tracks',
        'collection-grid-data-source',
        'collection-grid-layout',
        'product-card-thumbnail',
        'product-card-header',
        'product-card-body',
        'product-details-layout',
        'product-details-gallery',
        'product-details-content',
        'product-details-actions',
        'bento',
      ].filter((id) => id in sections) as SectionId[],
    [sections],
  );

  const getSectionZIndex = (id: SectionId) => {
    if (activeSectionId === id) return 100;
    const index = sectionOrder.indexOf(id);
    return index !== -1 ? (sectionOrder.length - index) * 10 : 10;
  };

  // Lookup custom inspector for componentType
  const SpecificInspector = COMPONENT_INSPECTORS[component.componentType];

  return (
    <aside
      aria-label='Configuration Panel'
      className={`absolute top-0 bottom-0 right-0 z-50 min-w-0 w-90 ${
        isOpen ? 'translate-x-0' : 'translate-x-full'
      } bg-white border-l border-zinc-200 transition-transform duration-200 ease-out`}
    >
      <button
        aria-label={
          isOpen
            ? 'Collapse configuration sidebar'
            : 'Expand configuration sidebar'
        }
        className='absolute left-0 top-6 p-1 -translate-x-full flex items-center justify-center rounded-l-md border-l border-y border-zinc-200 bg-white shadow-md text-zinc-600 hover:text-zinc-950'
        onClick={toggleConfig}
      >
        <svg
          xmlns='http://www.w3.org/2000/svg'
          aria-hidden='true'
          width='16'
          height='16'
          fill='currentColor'
          className={`transition-all duration-100 ${isOpen ? 'rotate-180' : ''}`}
          viewBox='0 0 16 16'
        >
          <path d='m3.86 8.753 5.482 4.796c.646.566 1.658.106 1.658-.753V3.204a1 1 0 0 0-1.659-.753l-5.48 4.796a1 1 0 0 0 0 1.506z' />
        </svg>
      </button>

      <div className='flex flex-col h-full min-h-0 gap-3 p-6 flex-1 divide-y divide-zinc-100 overflow-y-auto scroll-smooth scrollbar-thin scrollbar-gutter-both'>
        <div className='pb-2 space-y-2.5'>
          <div>
            <p className='text-[11px] font-bold tracking-wider uppercase text-zinc-400'>
              {component.type} &bull; {component.componentType}
            </p>
            <h2 className='text-sm font-semibold text-zinc-900'>
              {component.name}
            </h2>
          </div>

          <div className='relative'>
            <Icon
              name='search'
              className='pointer-events-none absolute top-1/2 left-2.5 size-3.5 -translate-y-1/2 text-zinc-400'
            />
            <input
              type='text'
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder='Search sections or fields...'
              aria-label='Search inspector settings'
              className='w-full rounded-lg border border-zinc-200 bg-zinc-50/70 py-1.5 pr-7 pl-8 text-xs text-zinc-900 placeholder:text-zinc-400 focus:border-zinc-400 focus:bg-white focus:outline-none'
            />
            {query && (
              <button
                type='button'
                onClick={() => setQuery('')}
                aria-label='Clear search'
                className='absolute top-1/2 right-2 -translate-y-1/2 rounded p-0.5 text-zinc-400 hover:text-zinc-700'
              >
                <Icon name='close' className='size-3' />
              </button>
            )}
          </div>
        </div>

        <InspectorFilterContext.Provider value={normalizedQuery}>
          <div className='flex flex-col h-full min-h-0 gap-3 flex-1 divide-y'>
            {/* 1. Component-Specific Inspector */}
            {SpecificInspector && (
              <SpecificInspector
                component={component}
                openSections={sections}
                toggleSection={toggleSection}
                onUpdate={onUpdate}
                onActiveSectionChange={setActiveSectionId}
                getSectionZIndex={getSectionZIndex}
                currentBp={breakpoint === 'fluid' ? 'desktop' : breakpoint}
              />
            )}

            {/* 2. Shared Base Layout Inspector */}
            <BaseLayoutSections
              config={component.config}
              openSections={sections}
              toggleSection={toggleSection}
              onUpdate={onUpdate}
              onActiveSectionChange={setActiveSectionId}
              getSectionZIndex={getSectionZIndex}
              currentBp={breakpoint === 'fluid' ? 'desktop' : breakpoint}
            />
          </div>
        </InspectorFilterContext.Provider>
      </div>
    </aside>
  );
};

export default ComponentInspector;
