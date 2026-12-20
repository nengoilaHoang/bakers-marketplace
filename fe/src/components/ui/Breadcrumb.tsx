import { useTranslations } from 'next-intl';
import Link from 'next/link';
import { Fragment } from 'react';

import { cn } from '@/lib/cn';

import Icon from './Icon';

export type BreadcrumbItem = { label: string; href?: string };

type BreadcrumbProps = Readonly<{
  items: BreadcrumbItem[];
  // inverse: đặt trên nền tối.
  tone?: 'default' | 'inverse';
  className?: string;
}>;

export default function Breadcrumb({
  items,
  tone = 'default',
  className,
}: BreadcrumbProps) {
  const t = useTranslations('common');
  const color = tone === 'inverse' ? 'text-on-primary/90' : 'text-ink-muted';
  return (
    <nav aria-label={t('breadcrumb')} className={className}>
      {/* Điện thoại: một dòng, mục cuối (trang hiện tại) cắt bằng dấu …, quá dài thì cuộn ngang */}
      <ol
        className={cn(
          'flex flex-wrap items-center text-caption max-sm:flex-nowrap max-sm:overflow-x-auto max-sm:[scrollbar-width:none]',
          color,
        )}
      >
        {items.map((item, index) => {
          const isLast = index === items.length - 1;
          return (
            <Fragment key={`${item.label}-${index}`}>
              <li className={isLast ? 'max-sm:min-w-0' : 'max-sm:shrink-0'}>
                {item.href && !isLast ? (
                  <Link
                    href={item.href}
                    className='inline-block px-2 py-2 hover:underline'
                  >
                    {item.label}
                  </Link>
                ) : (
                  <span
                    aria-current={isLast ? 'page' : undefined}
                    className={cn('inline-block px-2 py-2', isLast && 'max-sm:block max-sm:truncate')}
                  >
                    {item.label}
                  </span>
                )}
              </li>
              {!isLast && (
                <li aria-hidden className='flex max-sm:shrink-0'>
                  <Icon name='chevron-right' className='size-3.5' />
                </li>
              )}
            </Fragment>
          );
        })}
      </ol>
    </nav>
  );
}
