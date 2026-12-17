// components/storefront/config-sections/grid/GridLayoutSection.tsx
import { useOptionalStorefrontLayoutContext } from '@/hooks/storefront/useStorefrontLayoutContext';
import { DeviceBreakpoint } from '@/types/canvas';
import { ResponsiveProp } from '@/types/layout-component';
import { GridLayoutMode } from '@/types/layout-component/composite-component';
import { useTranslations } from 'next-intl';
import { SectionId } from '../../ComponentInspector';
import BreakpointContainer from '../BreakpointContainer';
import ConfigInput from '../ConfigInput';
import ConfigLabel from '../ConfigLabel';
import ConfigSectionWrapper from '../ConfigSectionWrapper';

type GridLayoutSectionProps = {
  isOpen: boolean;
  toggleSection: () => void;
  gridId: string;
  childIds: string[];
  layout: GridLayoutMode;
  cols: ResponsiveProp<number>;
  rows?: ResponsiveProp<number>;
  densePacking: boolean;
  onUpdate: (pathname: string, value: unknown, bp?: DeviceBreakpoint) => void;
  onActiveSectionChange: (isActive: boolean) => void;
  zIndex: number;
  currentBp: DeviceBreakpoint;
};

const clampTrackCount = (
  raw: number,
  fallback: number,
  max: number,
): number => {
  if (Number.isNaN(raw)) return fallback;
  return Math.min(max, Math.max(1, Math.round(raw)));
};

const countSpannedTracks = (
  sizePx: number,
  tracks: number[],
  gap: number,
): number => {
  if (tracks.length === 0 || sizePx <= 0) return 1;
  let accumulated = 0;
  let span = 0;
  for (const track of tracks) {
    accumulated += track + (span > 0 ? gap : 0);
    span += 1;
    // take into account
    if (accumulated >= sizePx - 1) break;
  }
  return Math.min(50, Math.max(1, span));
};

const measureGridChildSpans = (
  gridId: string,
  childIds: string[],
): Record<string, { colSpan: number; rowSpan: number }> | undefined => {
  const iframe = document.getElementById(
    'canvas-iframe',
  ) as HTMLIFrameElement | null;
  const doc = iframe?.contentDocument;
  const gridEl = doc?.getElementById(gridId);
  if (!doc || !gridEl) return undefined;

  const style = getComputedStyle(gridEl);
  const colTracks = style.gridTemplateColumns
    .split(' ')
    .map(Number.parseFloat)
    .filter((n) => Number.isFinite(n) && n > 0);
  const rowTracks = style.gridTemplateRows
    .split(' ')
    .map(Number.parseFloat)
    .filter((n) => Number.isFinite(n) && n > 0);
  const colGap = Number.parseFloat(style.columnGap) || 0;
  const rowGap = Number.parseFloat(style.rowGap) || 0;

  const spans: Record<string, { colSpan: number; rowSpan: number }> = {};
  for (const childId of childIds) {
    const childEl = doc.getElementById(childId);
    if (!childEl) continue;
    spans[childId] = {
      colSpan: countSpannedTracks(childEl.offsetWidth, colTracks, colGap),
      rowSpan: countSpannedTracks(childEl.offsetHeight, rowTracks, rowGap),
    };
  }
  return spans;
};

const GridLayoutSection = ({
  isOpen,
  toggleSection,
  gridId,
  childIds,
  layout,
  cols,
  rows,
  densePacking,
  onUpdate,
  onActiveSectionChange,
  zIndex,
  currentBp,
}: GridLayoutSectionProps) => {
  const layoutCtx = useOptionalStorefrontLayoutContext();
  const t = useTranslations('storefront.sections.gridLayout');
  const layoutModeOptions: Record<GridLayoutMode, string> = {
    UNIFORM: t('uniform'),
    BENTO: t('bento'),
  };
  const id: SectionId = 'grid-layout';
  const activeCols = cols[currentBp] ?? cols.desktop ?? 1;
  const activeRows = rows?.[currentBp] ?? rows?.desktop ?? 1;

  const handleLayoutChange = (nextLayout: GridLayoutMode) => {
    if (layoutCtx) {
      const childSpans =
        nextLayout === 'BENTO'
          ? measureGridChildSpans(gridId, childIds)
          : undefined;
      layoutCtx.switchGridLayout(gridId, nextLayout, currentBp, childSpans);
      return;
    }
    onUpdate('layout', nextLayout);
  };

  return (
    <ConfigSectionWrapper
      id={id}
      title={t('title')}
      description={t('description')}
      isOpen={isOpen}
      onToggle={toggleSection}
      zIndex={zIndex}
    >
      <div className='flex flex-col gap-3'>
        {/* Layout Mode */}
        <div className='flex flex-col gap-1.5'>
          <ConfigLabel label={t('mode')} forId='grid-layout-mode' />
          <ConfigInput
            id='grid-layout-mode'
            name='layout'
            inputType='select'
            selectOptions={layoutModeOptions}
            currentValue={layout ?? 'UNIFORM'}
            onValueChange={(val) => handleLayoutChange(val as GridLayoutMode)}
            onOpenStateChange={onActiveSectionChange}
          />
        </div>

        {/* Responsive Columns & Rows */}
        <BreakpointContainer label={t('columnsRows')} breakpoint={currentBp}>
          <div className='grid grid-cols-2 gap-2'>
            <div className='flex flex-col gap-1.5'>
              <ConfigLabel label={t('columns')} forId='grid-cols' />
              <ConfigInput
                id='grid-cols'
                name='cols'
                inputType='number'
                min={1}
                max={12}
                step={1}
                currentValue={activeCols}
                onValueChange={(val) =>
                  onUpdate(
                    'cols',
                    clampTrackCount(val, activeCols, 12),
                    currentBp,
                  )
                }
                onOpenStateChange={onActiveSectionChange}
              />
            </div>

            <div className='flex flex-col gap-1.5'>
              <ConfigLabel label={t('rows')} forId='grid-rows' />
              <ConfigInput
                id='grid-rows'
                name='rows'
                inputType='number'
                min={1}
                max={24}
                step={1}
                currentValue={activeRows}
                onValueChange={(val) =>
                  onUpdate(
                    'rows',
                    clampTrackCount(val, activeRows, 24),
                    currentBp,
                  )
                }
                onOpenStateChange={onActiveSectionChange}
              />
            </div>
          </div>
        </BreakpointContainer>

        {/* Dense Packing */}
        <div className='flex items-center justify-between'>
          <ConfigLabel label={t('densePacking')} forId='grid-dense-packing' />
          <ConfigInput
            id='grid-dense-packing'
            name='densePacking'
            inputType='switch'
            currentValue={Boolean(densePacking)}
            onValueChange={(val) => onUpdate('densePacking', val)}
          />
        </div>
      </div>
    </ConfigSectionWrapper>
  );
};

export default GridLayoutSection;
