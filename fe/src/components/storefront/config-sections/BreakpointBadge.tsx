import { DeviceBreakpoint } from '@/types/canvas';

const BreakpointBadge = ({ breakpoint }: { breakpoint: DeviceBreakpoint }) => {
  return (
    <span className='rounded border border-line/80 bg-surface px-1.5 py-0.5 font-mono text-[10px] uppercase text-ink-muted'>
      {breakpoint}
    </span>
  );
};

export default BreakpointBadge;
