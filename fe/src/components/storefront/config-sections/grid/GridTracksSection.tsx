import { DeviceBreakpoint } from '@/types/canvas';
import { ResponsiveProp } from '@/types/layout-component';
import { RowHeightMode } from '@/types/layout-component/composite-component';
import { SectionId } from '../../ComponentInspector';
import BreakpointContainer from '../BreakpointContainer';
import ConfigInput from '../ConfigInput';
import ConfigLabel from '../ConfigLabel';
import ConfigSectionWrapper from '../ConfigSectionWrapper';

type GridTracksSectionProps = {
  isOpen: boolean;
  toggleSection: () => void;
  rowHeight: ResponsiveProp<RowHeightMode>;
  gap: ResponsiveProp<number>;
  onUpdate: (pathname: string, value: unknown, bp?: string) => void;
  onActiveSectionChange: (isActive: boolean) => void;
  zIndex: number;
  currentBp: DeviceBreakpoint;
};

const ROW_HEIGHT_MODE_OPTIONS = {
  auto: 'Auto (Min Height)',
  fixed: 'Fixed (Base Height)',
} as const;

const clampPx = (raw: number, fallback: number): number => {
  if (Number.isNaN(raw)) return fallback;
  return Math.max(0, Math.round(raw));
};

// The backend accepts a fixed row height between 60 and 600 px.
const clampFixedPx = (px: number): number => Math.min(600, Math.max(60, px));

const GridTrackSection = ({
  isOpen,
  toggleSection,
  rowHeight,
  gap,
  onUpdate,
  onActiveSectionChange,
  zIndex,
  currentBp,
}: GridTracksSectionProps) => {
  const id: SectionId = 'grid-tracks';
  const activeRowCfg: RowHeightMode = rowHeight[currentBp] ??
    rowHeight.desktop ?? { mode: 'auto', minHeightPx: 96 };
  const activeGap = gap[currentBp] ?? gap.desktop ?? 0;

  let activeHeightPx = 120;
  if (activeRowCfg.mode === 'fixed') activeHeightPx = activeRowCfg.baseHeightPx;
  else if (activeRowCfg.mode === 'auto') activeHeightPx = activeRowCfg.minHeightPx;

  const handleRowModeChange = (nextMode: string | number) => {
    if (nextMode !== 'fixed' && nextMode !== 'auto') return;
    onUpdate(
      'rowHeight',
      nextMode === 'fixed'
        ? {
            mode: nextMode,
            baseHeightPx: clampFixedPx(activeHeightPx),
          }
        : { mode: nextMode, minHeightPx: activeHeightPx },
      currentBp,
    );
  };

  const handleRowHeightPxChange = (raw: number) => {
    const nextPx = clampPx(raw, activeHeightPx);
    const mode = activeRowCfg.mode === 'fixed' ? 'fixed' : 'auto';
    onUpdate(
      'rowHeight',
      mode === 'fixed'
        ? { mode, baseHeightPx: clampFixedPx(nextPx) }
        : { mode, minHeightPx: nextPx },
      currentBp,
    );
  };

  return (
    <ConfigSectionWrapper
      id={id}
      title='Sizing & Spacing'
      description='Adjust row heights, cell gaps, and container corner radius.'
      isOpen={isOpen}
      onToggle={toggleSection}
      zIndex={zIndex}
    >
      <div className='flex flex-col gap-3'>
        {/* Row Height Group */}
        <BreakpointContainer label='Row Height' breakpoint={currentBp}>
          {/* Row Height Mode */}
          <div className='flex flex-col gap-1.5'>
            <ConfigLabel label='Sizing Mode' forId='grid-row-height-mode' />
            <ConfigInput
              id='grid-row-height-mode'
              name='rowHeight.mode'
              inputType='select'
              selectOptions={ROW_HEIGHT_MODE_OPTIONS}
              currentValue={activeRowCfg.mode}
              onValueChange={handleRowModeChange}
              onOpenStateChange={onActiveSectionChange}
            />
          </div>

          <div className='flex flex-col gap-1.5'>
            <ConfigLabel
              label={
                activeRowCfg.mode === 'fixed' ? 'Base Height' : 'Min Height'
              }
              forId='grid-row-height-px'
            />
            <div className='relative flex items-center'>
              <ConfigInput
                id='grid-row-height-px'
                name='rowHeight'
                inputType='number'
                min={activeRowCfg.mode === 'fixed' ? 60 : 0}
                max={activeRowCfg.mode === 'fixed' ? 600 : undefined}
                step={4}
                currentValue={activeHeightPx}
                onValueChange={handleRowHeightPxChange}
                onOpenStateChange={onActiveSectionChange}
              />
              <span className='pointer-events-none absolute right-2.5 text-[11px] text-ink-subtle'>
                px
              </span>
            </div>
          </div>
        </BreakpointContainer>

        {/* Gap */}
        <div className='flex flex-row justify-between items-center gap-1.5'>
          <ConfigLabel label='Gap' forId='grid-gap' breakpoint={currentBp} />
          <div className='relative flex items-center'>
            <ConfigInput
              id='grid-gap'
              name='gap'
              inputType='number'
              min={0}
              step={2}
              currentValue={activeGap}
              onValueChange={(val) =>
                onUpdate('gap', clampPx(val, activeGap), currentBp)
              }
              onOpenStateChange={onActiveSectionChange}
            />
            <span className='pointer-events-none absolute right-2.5 text-[11px] text-ink-subtle'>
              px
            </span>
          </div>
        </div>
      </div>
    </ConfigSectionWrapper>
  );
};

export default GridTrackSection;
