import Link from 'next/link';
import { useTranslations } from 'next-intl';

import CoverImage from '@/components/ui/CoverImage';
import Icon from '@/components/ui/Icon';
import type { PreOrderListItem } from '@/types/preOrder';
import { useFormat } from '@/utils/format';

import { useStatusLabel } from '@/components/orders/OrderStatus';
import { PRE_ORDER_STATUS_ICONS, StatusChip } from '@/components/orders/SiteOrderStatus';

import { PRE_ORDER_STATUS, preOrderCode, useDescribeSchedule } from './PreOrderStatus';

const PREVIEW_COUNT = 3;

// Một yêu cầu trong "Đặt định kỳ của tôi": mã, lịch giao, kỳ tới, vài món đầu, tiền mỗi kỳ. Cả thẻ bấm được.
export default function PreOrderCard({ preOrder }: { preOrder: PreOrderListItem }) {
  const t = useTranslations('shop.preOrderCard');
  const statusLabel = useStatusLabel();
  const describeSchedule = useDescribeSchedule();
  const { formatDate, formatMoney } = useFormat();
  const [first, ...rest] = preOrder.items;

  return (
    <article className='relative flex flex-col gap-4 rounded-card bg-card px-5 py-5 shadow-rest transition duration-200 ease-out focus-within:ring-2 focus-within:ring-accent hover:-translate-y-0.5 hover:shadow-lift motion-reduce:transition-none motion-reduce:hover:translate-y-0 sm:px-6'>
      <div className='flex flex-wrap items-center justify-between gap-2'>
        <div>
          <h2 className='font-semibold text-ink'>
            <Link href={`/pre-orders/${preOrder.id}`} className='outline-none after:absolute after:inset-0'>
              {t('title', { code: preOrderCode(preOrder.id) })}
            </Link>
          </h2>
          <p className='flex items-center gap-1.5 text-caption text-ink-muted'>
            <Icon name='repeat' className='size-3.5' />
            {describeSchedule(preOrder)}
          </p>
        </div>
        <StatusChip
          label={statusLabel(PRE_ORDER_STATUS[preOrder.currentStatus])}
          tone={PRE_ORDER_STATUS[preOrder.currentStatus].tone}
          icon={PRE_ORDER_STATUS_ICONS[preOrder.currentStatus]}
        />
      </div>

      <div className='flex items-center gap-4'>
        <ul className='flex shrink-0 -space-x-3' aria-hidden>
          {preOrder.items.slice(0, PREVIEW_COUNT).map((item) => (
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
          {rest.length > 0 && <span className='text-ink-muted'>{t('moreItems', { count: rest.length })}</span>}
        </p>
      </div>

      <div className='flex flex-wrap items-baseline justify-between gap-3 border-t border-dashed border-border-soft pt-3'>
        <p className='flex items-center gap-1.5 text-body-sm text-ink-muted'>
          <Icon name='calendar' className='size-4' />
          {preOrder.nextCycleAt
            ? t('nextCycle', { date: formatDate(preOrder.nextCycleAt) ?? '' })
            : t('noUpcoming')}
        </p>
        <p className='text-lead font-bold text-primary-strong tabular-nums'>
          {formatMoney(preOrder.cycleSubtotal, preOrder.currency)}
          <span className='text-body-sm font-normal text-ink-muted'> {t('perCycle')}</span>
        </p>
      </div>
    </article>
  );
}
