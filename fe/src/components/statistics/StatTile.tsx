import type { ReactNode } from 'react';

import { cn } from '@/lib/cn';

type StatTileProps = Readonly<{
  label: string;
  value: ReactNode;
  // Dòng giải thích nhỏ dưới số
  note?: ReactNode;
  // Ô số chính (to hơn, nền đậm hơn)
  emphasis?: boolean;
  className?: string;
}>;

// Ô số liệu cho trang thống kê phía khách hàng (thẻ trắng, số lớn; ô chính nền peach).
export default function StatTile({ label, value, note, emphasis = false, className }: StatTileProps) {
  return (
    <div
      className={cn(
        'flex flex-col gap-1 rounded-card px-5 py-4 shadow-rest',
        emphasis ? 'bg-peach-100' : 'bg-card',
        className,
      )}
    >
      <span className='text-caption font-medium text-ink-muted'>{label}</span>
      <span
        className={cn(
          'font-bold tabular-nums',
          emphasis ? 'text-h2 text-primary-deep' : 'text-h4 text-ink',
        )}
      >
        {value}
      </span>
      {note && <span className='text-caption text-ink-muted'>{note}</span>}
    </div>
  );
}
