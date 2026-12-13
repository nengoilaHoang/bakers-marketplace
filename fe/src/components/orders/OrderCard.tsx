import Link from 'next/link';
import { useTranslations } from 'next-intl';

import CoverImage from '@/components/ui/CoverImage';
import type { OrderListItem } from '@/types/order';
import { useFormat } from '@/utils/format';

import { OrderStatusChip } from './SiteOrderStatus';

const PREVIEW_COUNT = 3;

// Một đơn trong "Đơn hàng của tôi": mã đơn, ngày đặt, trạng thái, vài món đầu, tổng tiền. Cả thẻ bấm được.
export default function OrderCard({
  order,
}: Readonly<{ order: OrderListItem }>) {
  const t = useTranslations('shop.orderCard');
  const { formatDateTime, formatMoney } = useFormat();
  const [first, ...rest] = order.items;
  const quantity = order.items.reduce((sum, item) => sum + item.quantity, 0);

  return (
    <article className='relative flex flex-col gap-4 rounded-card bg-card px-5 py-5 shadow-rest transition duration-200 ease-out focus-within:ring-2 focus-within:ring-accent hover:-translate-y-0.5 hover:shadow-lift motion-reduce:transition-none motion-reduce:hover:translate-y-0 sm:px-6'>
      <div className='flex flex-wrap items-center justify-between gap-2'>
        <div>
          <h2 className='font-semibold text-ink'>
            <Link
              href={`/orders/${order.id}`}
              className='outline-none after:absolute after:inset-0'
            >
              {t('title', { number: order.orderNumber })}
            </Link>
          </h2>
          <p className='text-caption text-ink-muted'>
            {t('placedAt', { time: formatDateTime(order.placedAt) ?? '' })}
          </p>
        </div>
        <OrderStatusChip status={order.currentStatus} />
      </div>

      <div className='flex items-center gap-4'>
        <ul className='flex shrink-0 -space-x-3' aria-hidden>
          {order.items.slice(0, PREVIEW_COUNT).map((item) => (
            <li key={item.id}>
              <CoverImage
                src={item.imageUrl}
                alt=''
                sizes='56px'
                iconSize='none'
                className='size-14 rounded-box ring-2 ring-card'
              />
            </li>
          ))}
        </ul>
        <p className='min-w-0 flex-1 text-body-sm text-ink'>
          <span className='line-clamp-1'>{first?.productTitle}</span>
          {rest.length > 0 && (
            <span className='text-ink-muted'>{t('moreItems', { count: rest.length })}</span>
          )}
        </p>
      </div>

      <div className='flex items-baseline justify-between gap-3 border-t border-dashed border-border-soft pt-3'>
        <p className='text-body-sm text-ink-muted'>{t('quantity', { count: quantity })}</p>
        <p className='text-lead font-bold text-primary-strong tabular-nums'>
          {formatMoney(order.totalAmount, order.currency)}
        </p>
      </div>
    </article>
  );
}
