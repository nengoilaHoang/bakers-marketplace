import { LazyMotion, m } from 'motion/react';
import Link from 'next/link';
import { useId } from 'react';

import { SPRINGS } from '@/components/mascot/springs';
import { cn } from '@/lib/cn';

export type PillTab = { label: string; href: string; active?: boolean };

type PillTabsProps = Readonly<{
  items: PillTab[];
  label: string;
  className?: string;
}>;

// Thanh chọn trượt giữa các tab cần tính năng layout của motion (domMax): chỉ tải khi có PillTabs.
const loadLayoutFeatures = () => import('./motionLayoutFeatures').then((mod) => mod.default);

// Tab dạng viên thuốc (trang hồ sơ): các tab nằm trong một rãnh, nền tab đang chọn trượt mượt sang tab mới.
export default function PillTabs({ items, label, className }: PillTabsProps) {
  const indicatorId = `pill-tabs-${useId()}`;

  return (
    <LazyMotion features={loadLayoutFeatures}>
      <nav aria-label={label} className={className}>
        <ul className='flex w-full max-w-full gap-1 overflow-x-auto rounded-full bg-plum-50 p-1 [scrollbar-width:none] sm:w-fit'>
          {items.map((item) => (
            <li key={item.href} className='relative flex-1 shrink-0 sm:flex-none'>
              {item.active && (
                <m.span
                  aria-hidden
                  layoutId={indicatorId}
                  transition={SPRINGS.snappy}
                  className='absolute inset-0 rounded-full bg-card shadow-rest'
                />
              )}
              <Link
                href={item.href}
                aria-current={item.active ? 'page' : undefined}
                className={cn(
                  'relative inline-flex h-10 w-full items-center justify-center rounded-full px-2.5 text-body-sm font-semibold whitespace-nowrap transition-colors outline-none focus-visible:ring-2 focus-visible:ring-accent sm:px-6',
                  item.active ? 'text-primary-deep' : 'text-ink-muted hover:text-ink',
                )}
              >
                {item.label}
              </Link>
            </li>
          ))}
        </ul>
      </nav>
    </LazyMotion>
  );
}
