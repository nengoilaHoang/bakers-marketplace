import { DeviceBreakpoint } from '@/types/canvas';
import { useTranslations } from 'next-intl';

const BreakpointBadge = ({ breakpoint }: { breakpoint: DeviceBreakpoint }) => {
  const t = useTranslations('storefront.breakpointBadge');
  return (
    <span className='rounded border border-line/80 bg-surface px-1.5 py-0.5 font-mono text-[10px] uppercase text-ink-muted'>
      {t(breakpoint)}
    </span>
  );
};

export default BreakpointBadge;
