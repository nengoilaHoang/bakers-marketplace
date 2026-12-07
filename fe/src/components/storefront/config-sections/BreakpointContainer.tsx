import { DeviceBreakpoint } from '@/types/canvas';

const BreakpointContainer = ({
  children,
  label,
  breakpoint,
}: {
  children: React.ReactNode;
  label: string;
  breakpoint: DeviceBreakpoint;
}) => {
  return (
    <div className='flex flex-col gap-2.5 rounded-lg border border-line bg-highlight-soft/60 p-3'>
      <div className='flex items-center justify-between'>
        <span className='text-xs font-semibold uppercase tracking-wide text-ink'>
          {label}
        </span>
        <span className='rounded bg-surface px-1.5 py-0.5 font-mono text-[10px] uppercase text-ink-muted border border-line/80'>
          {breakpoint}
        </span>
      </div>

      {children}
    </div>
  );
};

export default BreakpointContainer;
