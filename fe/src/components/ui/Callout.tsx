import type { ReactNode } from 'react';

import { cn } from '@/lib/cn';

import Icon from './Icon';

type CalloutProps = Readonly<{
  title: ReactNode;
  children: ReactNode;
  className?: string;
}>;

// Khối mẹo / ghi chú: nền khaki nhạt như tờ giấy ghi chú, icon bóng đèn bên trái.
export default function Callout({ title, children, className }: CalloutProps) {
  return (
    <aside
      className={cn(
        'flex flex-col gap-4 rounded-card border border-surface bg-surface-soft/70 p-5 text-ink sm:flex-row sm:gap-5 sm:p-7',
        className,
      )}
    >
      <span className='grid size-11 shrink-0 place-items-center rounded-full bg-card text-primary shadow-rest'>
        <Icon name='lightbulb' strokeWidth={1.75} className='size-6' />
      </span>
      <div className='min-w-0 flex-1'>
        <p className='font-heading text-h4 font-semibold'>{title}</p>
        <div className='mt-2 text-body text-ink-muted'>{children}</div>
      </div>
    </aside>
  );
}
