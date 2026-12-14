// components/storefront/config-sections/BaseLayoutSections.tsx
import { DeviceBreakpoint } from '@/types/canvas';
import { useTranslations } from 'next-intl';
import { resolveResponsiveValue } from '@/utils/layoutClasses';
import { BaseLayoutComponentConfig } from '@/types/layout-component';
import { SectionId } from '../ComponentInspector';
import AlignmentSection from './AlignmentSection';
import BentoSection from './BentoSection';
import BoxStyleConfigSection from './BoxStyleConfigSection';
import DimensionSection from './DimensionSection';

type BaseLayoutSectionsProps = {
  config: BaseLayoutComponentConfig<unknown>;
  openSections: Record<string, boolean | undefined>;
  toggleSection: (id: SectionId) => void;
  onUpdate: (pathname: string, value: unknown, bp?: DeviceBreakpoint) => void;
  onActiveSectionChange: (id: SectionId | null) => void;
  getSectionZIndex: (id: SectionId) => number;
  currentBp: DeviceBreakpoint;
};

const BaseLayoutSections = ({
  config,
  openSections,
  toggleSection,
  onUpdate,
  onActiveSectionChange,
  getSectionZIndex,
  currentBp,
}: BaseLayoutSectionsProps) => {
  const t = useTranslations('storefront.sections.dimensions');
  const hasPadding = 'padding' in config && config.padding !== undefined;
  const hasSurfaceTheme =
    'surfaceTheme' in config && config.surfaceTheme !== undefined;
  const hasBoxStyle =
    hasPadding ||
    hasSurfaceTheme ||
    'border' in config ||
    'borderRadius' in config;
  const colSpan = config.colSpan?.[currentBp];
  const rowSpan = config.rowSpan?.[currentBp];
  const hasBentoConfig = colSpan !== undefined && rowSpan !== undefined;

  // A hero banner with a fixed aspect ratio takes its height from the ratio
  const aspect =
    'aspect' in config && config.aspect && typeof config.aspect === 'object'
      ? resolveResponsiveValue(
          config.aspect as Partial<Record<DeviceBreakpoint, unknown>>,
          currentBp,
        )
      : undefined;
  const heightNote =
    aspect !== undefined && aspect !== 'auto' ? t('heightNote') : undefined;

  return (
    <>
      <DimensionSection
        isOpen={Boolean(openSections.dimensions)}
        toggleSection={() => toggleSection('dimensions')}
        dimensions={{ w: config.w, h: 'h' in config ? config.h : undefined }}
        onUpdate={onUpdate}
        onActiveSectionChange={(active) =>
          onActiveSectionChange(active ? 'dimensions' : null)
        }
        zIndex={getSectionZIndex('dimensions')}
        isBento={hasBentoConfig}
        heightNote={heightNote}
      />

      <AlignmentSection
        isOpen={Boolean(openSections.alignment)}
        toggleSection={() => toggleSection('alignment')}
        alignment={{
          horizontal: config.alignSelfX,
          vertical: config.alignSelfY,
        }}
        onUpdate={onUpdate}
        onActiveSectionChange={(active) =>
          onActiveSectionChange(active ? 'alignment' : null)
        }
        zIndex={getSectionZIndex('alignment')}
      />

      {hasBoxStyle && (
        <BoxStyleConfigSection
          isOpen={Boolean(openSections['box-style'])}
          toggleSection={() => toggleSection('box-style')}
          padding={hasPadding ? config.padding : undefined}
          surfaceTheme={hasSurfaceTheme ? config.surfaceTheme : undefined}
          border={'border' in config ? config.border : undefined}
          borderRadius={
            'borderRadius' in config ? config.borderRadius : undefined
          }
          onUpdate={onUpdate}
          onActiveSectionChange={(active) =>
            onActiveSectionChange(active ? 'box-style' : null)
          }
          zIndex={getSectionZIndex('box-style')}
        />
      )}

      {hasBentoConfig && (
        <BentoSection
          isOpen={Boolean(openSections.bento)}
          toggleSection={() => toggleSection('bento')}
          span={{
            col: colSpan,
            row: rowSpan,
          }}
          onUpdate={(pathname, value) => onUpdate(pathname, value, currentBp)}
          onActiveSectionChange={(active) =>
            onActiveSectionChange(active ? 'bento' : null)
          }
          zIndex={getSectionZIndex('bento')}
          currentBp={currentBp}
        />
      )}
    </>
  );
};

export default BaseLayoutSections;
