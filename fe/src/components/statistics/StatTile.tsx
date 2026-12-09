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

// Ô số liệu cho trang thống kê phía khách hàng (nền surface, số lớn).
export default function StatTile({ label, value, note, emphasis = false, className }: StatTileProps) {
  return (
    <div
      className={cn(
        'flex flex-col gap-1 rounded-panel px-5 py-4',
        emphasis ? 'bg-highlight' : 'bg-surface',
        className,
      )}
    >
      <span className='text-caption text-ink-muted'>{label}</span>
      <span className={cn('font-semibold text-ink', emphasis ? 'text-h3' : 'text-h4')}>{value}</span>
      {note && <span className='text-caption font-light text-ink-muted'>{note}</span>}
    </div>
  );
}
