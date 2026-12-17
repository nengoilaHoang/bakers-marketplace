import { cn } from '@/lib/cn';
import { DeviceBreakpoint } from '@/types/canvas';
import {
  CONTENT_POSITION_GRID,
  HeroBannerContentPosition,
} from '@/types/layout-component/commerce-component';
import { useTranslations } from 'next-intl';
import ConfigLabel from './ConfigLabel';

type PositionConfigProps = {
  label: string;
  forId: string;
  onClick: (position: HeroBannerContentPosition) => void;
  position: HeroBannerContentPosition;
  breakpoint?: DeviceBreakpoint;
  /** Start of each button's accessible name, e.g. "Align content". */
  ariaLabel?: string;
};

const PositionConfig = ({
  label,
  forId,
  onClick,
  position,
  breakpoint,
  ariaLabel,
}: PositionConfigProps) => {
  const t = useTranslations('storefront.positions');
  const action = ariaLabel ?? t('align');
  return (
    <div className='flex flex-col gap-1.5'>
      <ConfigLabel label={label} forId={forId} breakpoint={breakpoint} />
      <div className='grid grid-cols-3 items-center justify-items-center gap-1.5 rounded-lg border border-line bg-highlight-soft p-1.5'>
        {CONTENT_POSITION_GRID.flat().map((pos) => (
          <button
            key={pos}
            type='button'
            aria-label={t('aria', { action, position: t(pos) })}
            aria-pressed={position === pos}
            onClick={() => onClick(pos)}
            className={cn(
              'flex h-7 w-7 items-center justify-center rounded border transition-colors',
              position === pos
                ? 'border-ink bg-ink text-white'
                : 'border-line bg-surface text-ink-muted hover:bg-surface-soft',
            )}
          >
            <span className='font-mono text-[9px] leading-none'>
              {pos
                .split('-')
                .map((p) => p[0].toUpperCase())
                .join('')}
            </span>
          </button>
        ))}
      </div>
    </div>
  );
};

export default PositionConfig;
