import Link from 'next/link';
import { useTranslations } from 'next-intl';
import type { ReactNode } from 'react';

import Icon from '@/components/ui/Icon';
import { cn } from '@/lib/cn';

type HomeHeadingProps = Readonly<{
  title: string;
  description?: string;
  actionHref?: string;
  actionLabel?: string;
  // Chỗ đặt Kiến ló ra cạnh tiêu đề (tuỳ chọn).
  aside?: ReactNode;
  id?: string;
  className?: string;
}>;

// Tiêu đề mục ở trang chủ hướng B: Playfair đậm màu plum, link rose-700 bên phải (không viết hoa).
export default function HomeHeading({
  title,
  description,
  actionHref,
  actionLabel,
  aside,
  id,
  className,
}: HomeHeadingProps) {
  const t = useTranslations('shop.landing');
  return (
    <div className={cn('flex flex-col items-start gap-x-4 gap-y-2 sm:flex-row sm:items-end sm:justify-between', className)}>
      <div className='flex min-w-0 items-end gap-3'>
        {aside}
        <div className='min-w-0'>
          <h2 id={id} className='font-heading text-h2 font-bold text-primary-deep max-lg:text-balance'>
            {title}
          </h2>
          {description && <p className='mt-1 text-body-sm text-ink-muted'>{description}</p>}
        </div>
      </div>
      {actionHref && (
        <Link
          href={actionHref}
          className='group inline-flex shrink-0 items-center gap-1 rounded-control pb-1 text-body-sm font-semibold text-rose-700 outline-none hover:underline hover:underline-offset-4 focus-visible:ring-2 focus-visible:ring-accent'
        >
          {actionLabel ?? t('seeMore')}
          <Icon name='chevron-right' className='size-4 transition-transform group-hover:translate-x-0.5' />
        </Link>
      )}
    </div>
  );
}
