import type { ReactNode } from 'react';

import Mascot, { type MascotProps } from '@/components/mascot/Mascot';
import { cn } from '@/lib/cn';

type KienEmptyProps = Readonly<{
  title: string;
  description?: ReactNode;
  // Câu Kiến nói (bong bóng nhỏ cạnh Kiến). Chữ thật trong DOM; Kiến chỉ trang trí.
  line?: string;
  // Tư thế / đồ cầm của Kiến cho từng ngữ cảnh.
  kien?: Omit<MascotProps, 'size' | 'className' | 'ref'>;
  action?: ReactNode;
  as?: 'h2' | 'h3';
  // card: thẻ trắng có bóng (đứng riêng). plain: không khung (nằm trong thẻ khác).
  surface?: 'card' | 'plain';
  className?: string;
}>;

// Trạng thái rỗng của khu người dùng nhóm B: Kiến + tiêu đề + mô tả + một hướng làm tiếp.
export default function KienEmpty({
  title,
  description,
  line,
  kien,
  action,
  as: Heading = 'h2',
  surface = 'card',
  className,
}: KienEmptyProps) {
  return (
    <section
      className={cn(
        'flex flex-col items-center px-6 text-center',
        surface === 'card' ? 'rounded-card bg-card py-12 shadow-rest' : 'py-8',
        className,
      )}
    >
      <div className='flex items-end gap-1'>
        <Mascot size={128} {...kien} className='h-auto w-28 sm:w-32' />
        {line && (
          <p className='mb-16 max-w-44 rounded-t-card rounded-br-card rounded-bl-tick bg-highlight-soft px-3.5 py-2 text-left text-caption font-medium text-primary-deep'>
            {line}
          </p>
        )}
      </div>
      <Heading className='mt-4 font-heading text-h4 font-semibold text-primary-deep'>{title}</Heading>
      {description && <p className='mt-2 max-w-md text-body-sm text-ink-muted'>{description}</p>}
      {action && <div className='mt-6 flex flex-wrap justify-center gap-3'>{action}</div>}
    </section>
  );
}
