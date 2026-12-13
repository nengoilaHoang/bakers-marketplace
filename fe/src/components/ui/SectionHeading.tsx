import { useTranslations } from 'next-intl';
import Link from 'next/link';
import type { ReactNode } from 'react';

import { cn } from '@/lib/cn';

import Icon from './Icon';

type SeeMoreLinkProps = Readonly<{
  href: string;
  label?: string;
  className?: string;
}>;

// Link "Xem thêm ›" cạnh tiêu đề section (chữ thường, đậm vừa — không viết hoa nhãn).
export function SeeMoreLink({ href, label, className }: SeeMoreLinkProps) {
  const t = useTranslations('common.actions');
  return (
    <Link
      href={href}
      className={cn(
        'inline-flex shrink-0 items-center gap-1.5 pb-1 text-body-sm font-semibold text-primary-deep underline-offset-4 hover:underline',
        className,
      )}
    >
      {label ?? t('seeMore')}
      <Icon name='chevron-right' className='size-4' />
    </Link>
  );
}

type SectionHeadingProps = Readonly<{
  title: ReactNode;
  // Link "Xem thêm ›" bên phải tiêu đề.
  actionHref?: string;
  actionLabel?: string;
  as?: 'h1' | 'h2' | 'h3';
  className?: string;
}>;

// Tiêu đề section kiểu tạp chí: serif Playfair + link xem thêm.
export default function SectionHeading({
  title,
  actionHref,
  actionLabel,
  as: Heading = 'h2',
  className,
}: SectionHeadingProps) {
  return (
    <div className={cn('flex items-end justify-between gap-4', className)}>
      <Heading className='min-w-0 font-heading text-h2 font-semibold wrap-break-word text-ink'>
        {title}
      </Heading>
      {actionHref && <SeeMoreLink href={actionHref} label={actionLabel} />}
    </div>
  );
}
