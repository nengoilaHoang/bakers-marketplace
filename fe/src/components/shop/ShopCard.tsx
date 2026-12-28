import Link from 'next/link';
import { useFormatter, useTranslations } from 'next-intl';

import Badge from '@/components/ui/Badge';
import CoverImage from '@/components/ui/CoverImage';
import Icon from '@/components/ui/Icon';
import { cn } from '@/lib/cn';
import type { Shop } from '@/services/shops';

type ShopCardProps = Readonly<{
  shop: Shop;
  // Hiện dòng "Mở ngày …" (mục Cửa hàng mới mở).
  showOpenedAt?: boolean;
  className?: string;
}>;

const PREVIEW_SLOTS = 3;

// Thẻ tiệm ở trang Cửa hàng: dải 3 ảnh sản phẩm, logo tròn đè lên mép, tên, thành phố, số món.
// Cả thẻ dẫn tới trang cửa hàng của tiệm; tiệm chưa mở trang thì thẻ không bấm được.
// Tiệm mở trong 45 ngày gần đây có nhãn "Mới mở" ở góc ảnh.
export default function ShopCard({ shop, showOpenedAt = false, className }: ShopCardProps) {
  const t = useTranslations('shop.shops.card');
  const format = useFormatter();
  const href = shop.storefrontDomain ? `/store/${encodeURIComponent(shop.storefrontDomain)}` : null;
  const previews = Array.from({ length: PREVIEW_SLOTS }, (_, index) => shop.previewImageUrls[index] ?? null);

  return (
    <article
      className={cn(
        'group relative flex flex-col overflow-hidden rounded-card bg-card shadow-rest',
        href &&
          'transition duration-200 ease-out focus-within:shadow-lift hover:-translate-y-0.5 hover:shadow-lift motion-reduce:transition-none motion-reduce:hover:translate-y-0',
        className,
      )}
    >
      <div className='relative'>
        <div aria-hidden className='grid grid-cols-3 gap-0.5'>
          {previews.map((url, index) => (
            <CoverImage
              key={index}
              src={url}
              alt=''
              iconSize='sm'
              sizes='(min-width: 1024px) 10vw, (min-width: 640px) 16vw, 33vw'
              className='aspect-square w-full'
            />
          ))}
        </div>
        {shop.isNew && (
          <Badge tone='secondary' casing='sentence' className='absolute top-3 left-3 shadow-rest'>
            {t('newBadge')}
          </Badge>
        )}
      </div>

      <div className='flex flex-1 flex-col px-4 pb-5'>
        <div className='-mt-8 size-16 shrink-0 overflow-hidden rounded-full border-4 border-card bg-card shadow-rest'>
          <CoverImage
            src={shop.logoUrl}
            alt={t('logoAlt', { name: shop.name })}
            iconSize='sm'
            sizes='64px'
            className='size-full'
          />
        </div>

        <h2 className='mt-3 line-clamp-2 text-body font-semibold text-ink'>
          {href ? (
            <Link
              href={href}
              className='outline-none after:absolute after:inset-0 after:rounded-card focus-visible:after:ring-2 focus-visible:after:ring-accent'
            >
              {shop.name}
            </Link>
          ) : (
            shop.name
          )}
        </h2>

        <ul className='mt-2 flex flex-col gap-1 text-caption text-ink-muted'>
          {shop.city && (
            <li className='flex items-center gap-1.5'>
              <Icon name='location' className='size-4 shrink-0' />
              <span className='truncate'>{shop.city}</span>
            </li>
          )}
          <li className='flex items-center gap-1.5'>
            <Icon name='package' className='size-4 shrink-0' />
            {t('productCount', { count: shop.productCount })}
          </li>
          {showOpenedAt && shop.openedAt && (
            <li className='flex items-center gap-1.5'>
              <Icon name='calendar' className='size-4 shrink-0' />
              {t('openedOn', {
                date: format.dateTime(new Date(shop.openedAt), { day: '2-digit', month: '2-digit', year: 'numeric' }),
              })}
            </li>
          )}
        </ul>

        <p className='mt-auto pt-4 text-caption font-semibold text-primary-strong'>
          {href ? (
            <span className='inline-flex items-center gap-1'>
              {t('visit')}
              <Icon name='arrow-right' className='size-4 transition-transform group-hover:translate-x-0.5 motion-reduce:transition-none' />
            </span>
          ) : (
            <span className='text-ink-muted'>{t('noStorefront')}</span>
          )}
        </p>
      </div>
    </article>
  );
}

// Khung giữ chỗ khi đang tải, cùng hình khối với thẻ thật.
export function ShopCardSkeleton() {
  return (
    <div aria-hidden className='flex flex-col overflow-hidden rounded-card bg-card shadow-rest'>
      <div className='aspect-3/1 w-full animate-pulse bg-media' />
      <div className='flex flex-col gap-2 px-4 pb-5'>
        <div className='-mt-8 size-16 rounded-full border-4 border-card bg-surface-soft' />
        <div className='mt-1 h-5 w-2/3 animate-pulse rounded-full bg-surface-soft' />
        <div className='h-3 w-1/2 animate-pulse rounded-full bg-surface-soft' />
        <div className='h-3 w-1/3 animate-pulse rounded-full bg-surface-soft' />
      </div>
    </div>
  );
}
