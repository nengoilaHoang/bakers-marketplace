import { useTranslations } from 'next-intl';
import type { ReactNode } from 'react';

import { cn } from '@/lib/cn';

export type BreakdownItem = {
  key: string;
  label: ReactNode;
  value: number;
  // Chữ hiện bên phải (mặc định là số + phần trăm)
  display?: ReactNode;
};

type BreakdownListProps = Readonly<{
  items: BreakdownItem[];
  // Có thì mỗi dòng bấm được (ví dụ lọc danh sách bên dưới theo dòng đó)
  onSelect?: (key: string) => void;
  selectedKey?: string | null;
  // Mẫu số cho phần trăm và độ dài thanh; mặc định là tổng các dòng
  total?: number;
  emptyText?: string;
}>;

// Danh sách chia phần: mỗi dòng một nhãn, một thanh ngang theo tỉ lệ (một màu) và con số.
export default function BreakdownList({
  items,
  total,
  emptyText,
  onSelect,
  selectedKey = null,
}: BreakdownListProps) {
  const t = useTranslations('vendor.statsShared');
  const sum = total ?? items.reduce((acc, item) => acc + item.value, 0);

  if (items.length === 0 || sum === 0) {
    return <p className='text-body-sm text-ink-muted'>{emptyText ?? t('noData')}</p>;
  }

  return (
    <ul className='flex flex-col gap-3'>
      {items.map((item) => {
        const percent = sum > 0 ? Math.round((item.value / sum) * 100) : 0;
        const content = (
          <>
            <div className='flex items-baseline justify-between gap-3 text-body-sm'>
              <span className='min-w-0 truncate text-ink'>{item.label}</span>
              <span className='shrink-0 font-medium text-ink'>{item.display ?? `${item.value} · ${percent}%`}</span>
            </div>
            <div aria-hidden className='h-2 overflow-hidden rounded-full bg-surface-soft'>
              {/* Độ dài tính lúc chạy theo số liệu (ngoại lệ được phép của design system) */}
              <div className='h-full rounded-full bg-primary' style={{ width: `${Math.max(percent, item.value > 0 ? 2 : 0)}%` }} />
            </div>
          </>
        );

        return (
          <li key={item.key}>
            {onSelect ? (
              <button
                type='button'
                aria-pressed={selectedKey === item.key}
                onClick={() => onSelect(item.key)}
                className={cn(
                  'flex w-full flex-col gap-1 rounded-box px-2 py-1 text-left outline-none transition-colors hover:bg-surface-soft focus-visible:ring-2 focus-visible:ring-accent',
                  selectedKey === item.key && 'bg-surface-soft ring-1 ring-ink',
                )}
              >
                {content}
              </button>
            ) : (
              <div className='flex flex-col gap-1'>{content}</div>
            )}
          </li>
        );
      })}
    </ul>
  );
}
