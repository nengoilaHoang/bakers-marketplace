import { useTranslations } from 'next-intl';
import Link from 'next/link';
import { useEffect, useState } from 'react';

import Panel, { PanelSkeleton } from '@/components/dashboard/Panel';
import Badge from '@/components/ui/Badge';
import { ButtonLink } from '@/components/ui/Button';
import { ErrorState } from '@/components/ui/ErrorState';
import Icon from '@/components/ui/Icon';
import { useApiData } from '@/hooks/useApiData';
import { getVendorOrders } from '@/services/orders';
import { getVendorPreOrders } from '@/services/preOrders';
import { useFormat } from '@/utils/format';

import { formatTimeLeft, mergePending } from './pendingOrders';

// Số việc hiện trên trang Tổng quan; còn lại xem ở trang Đơn hàng / Đặt định kỳ.
const PENDING_LIMIT = 5;
// Lấy một lần đủ nhiều để xếp đúng theo hạn duyệt (BE trả theo ngày đặt, tối đa 100 một trang).
const FETCH_SIZE = 100;
// Dưới mốc này thì hạn duyệt hiện màu đỏ.
const URGENT_MS = 60 * 60 * 1000;

const ORDERS_AWAITING_HREF = '/vendors/orders?view=awaiting';
const PRE_ORDERS_AWAITING_HREF = '/vendors/pre-orders?view=awaiting';

function capitalize(text: string): string {
  return text.charAt(0).toUpperCase() + text.slice(1);
}

// Đơn hàng và đặt định kỳ đang chờ tiệm duyệt, hạn gần nhất lên trước (trang Tổng quan của vendor).
export default function PendingOrdersPanel() {
  const t = useTranslations('vendor.home.pending');
  const { formatMoney } = useFormat();
  const orders = useApiData(
    (signal) => getVendorOrders({ awaiting: true, pageSize: FETCH_SIZE }, { signal }),
    'vendor-home-orders',
  );
  const preOrders = useApiData(
    (signal) => getVendorPreOrders({ awaiting: true, pageSize: FETCH_SIZE }, { signal }),
    'vendor-home-pre-orders',
  );

  // Đếm ngược theo phút, không cần chạy từng giây.
  const [now, setNow] = useState(() => Date.now());
  useEffect(() => {
    const timer = window.setInterval(() => setNow(Date.now()), 30_000);
    return () => window.clearInterval(timer);
  }, []);

  if (orders.isLoading || preOrders.isLoading) return <PanelSkeleton className='h-40' />;

  if (orders.error || preOrders.error || !orders.data || !preOrders.data) {
    return (
      <ErrorState
        title={t('loadError')}
        message={orders.error ?? preOrders.error ?? t('genericError')}
        onRetry={() => {
          orders.reload();
          preOrders.reload();
        }}
      />
    );
  }

  const orderCount = orders.data.pagination.total;
  const preOrderCount = preOrders.data.pagination.total;
  const entries = mergePending(orders.data.data, preOrders.data.data, t);
  const hidden = orderCount + preOrderCount - Math.min(entries.length, PENDING_LIMIT);

  return (
    <Panel
      tourId='vendor-pending-orders'
      title={t('title')}
      description={t('description')}
      actions={
        <ButtonLink href={ORDERS_AWAITING_HREF} variant='ghost' size='sm'>
          {t('viewOrders')}
          <Icon name='chevron-right' className='size-4' />
        </ButtonLink>
      }
    >
      {entries.length === 0 ? (
        <p className='flex items-center gap-2 text-body-sm text-success-strong'>
          <Icon name='circle-check' className='size-5' />
          {t('empty')}
        </p>
      ) : (
        <>
          <ul className='flex flex-col'>
            {entries.slice(0, PENDING_LIMIT).map((entry) => {
              const msLeft = entry.deadline ? Date.parse(entry.deadline) - now : null;

              return (
                <li
                  key={`${entry.kind}-${entry.id}`}
                  className='flex flex-wrap items-center justify-between gap-3 border-b border-line py-3 first:pt-0 last:border-b-0 last:pb-0'
                >
                  <div className='min-w-0'>
                    <Link href={entry.href} className='font-medium text-ink hover:underline'>
                      {entry.label}
                    </Link>
                    <p className='text-body-sm text-ink-muted'>
                      {entry.customerName ?? t('deletedAccount')} · {t('items', { count: entry.itemCount })} ·{' '}
                      {formatMoney(entry.amount, entry.currency)}
                      {entry.kind === 'pre-order' && ` ${t('perCycle')}`}
                    </p>
                  </div>
                  <span className='flex items-center gap-3'>
                    {entry.deadline && msLeft !== null && (
                      <Badge tone={msLeft < URGENT_MS ? 'danger' : 'warning'} casing='sentence'>
                        <Icon name='timer' className='mr-1 size-3.5' />
                        {capitalize(formatTimeLeft(entry.deadline, now, t))}
                      </Badge>
                    )}
                    <ButtonLink href={entry.href} variant='ghost' size='sm'>
                      {t('approve')}
                      <Icon name='chevron-right' className='size-4' />
                    </ButtonLink>
                  </span>
                </li>
              );
            })}
          </ul>
          {hidden > 0 && (
            <p className='mt-4 flex flex-wrap items-center gap-x-4 gap-y-1 border-t border-line pt-3 text-body-sm text-ink-muted'>
              <span>{t('more', { count: hidden })}</span>
              {orderCount > 0 && (
                <Link href={ORDERS_AWAITING_HREF} className='font-medium text-ink hover:underline'>
                  {t('ordersAwaiting', { count: orderCount })}
                </Link>
              )}
              {preOrderCount > 0 && (
                <Link href={PRE_ORDERS_AWAITING_HREF} className='font-medium text-ink hover:underline'>
                  {t('preOrdersAwaiting', { count: preOrderCount })}
                </Link>
              )}
            </p>
          )}
        </>
      )}
    </Panel>
  );
}
