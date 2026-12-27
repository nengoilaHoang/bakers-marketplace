import { useTranslations } from 'next-intl';
import Link from 'next/link';

import DashboardPage from '@/components/dashboard/DashboardPage';
import { PanelSkeleton } from '@/components/dashboard/Panel';
import VendorLayout from '@/components/layout/VendorLayout';
import VendorScope from '@/components/layout/VendorScope';
import { StatusBadge, VENDOR_PART_STATUS } from '@/components/orders/OrderStatus';
import { preOrderCode, PreOrderStatusBadge, useDescribeSchedule } from '@/components/pre-orders/PreOrderStatus';
import Badge from '@/components/ui/Badge';
import EmptyState from '@/components/ui/EmptyState';
import { ErrorState } from '@/components/ui/ErrorState';
import Pagination from '@/components/ui/Pagination';
import Select from '@/components/ui/Select';
import Table, { Td, Th } from '@/components/ui/Table';
import RowAction from '@/components/vendor/RowAction';
import { useApiData } from '@/hooks/useApiData';
import { readEnum, readPage, useUrlFilters } from '@/hooks/useUrlFilters';
import type { NextPageWithLayout } from '@/pages/_app';
import { getVendorPreOrders, type VendorPreOrderQuery } from '@/services/preOrders';
import { useFormat } from '@/utils/format';

const VIEWS = [
  'all',
  'awaiting',
  'APPROVED',
  'ACTIVE',
  'COMPLETED',
  'DECLINED',
  'EXPIRED',
  'CANCELLED',
] as const;
type View = (typeof VIEWS)[number];

// Nhãn từng bộ lọc: vendor.preOrders.list.views.<bộ lọc>

function toQuery(view: View): VendorPreOrderQuery {
  if (view === 'all') return {};
  if (view === 'awaiting') return { awaiting: true };
  return { status: view };
}

// Yêu cầu đặt định kỳ có sản phẩm của tiệm. Tiệm duyệt một lần, sau đó mỗi kỳ hệ thống tự tạo đơn (hiện ở mục Đơn hàng).
const VendorPreOrdersPage: NextPageWithLayout = () => {
  const t = useTranslations('vendor.preOrders.list');
  const describeSchedule = useDescribeSchedule();
  const { formatDate, formatDateTime, formatMoney } = useFormat();
  const { query, isReady, update } = useUrlFilters();
  const view = readEnum(query.view, VIEWS) ?? 'all';
  const page = readPage(query.page);

  const { data, isLoading, error, reload } = useApiData(
    (signal) => getVendorPreOrders({ ...toQuery(view), page }, { signal }),
    `${view}|${page}`,
    isReady,
  );

  return (
    <DashboardPage
      title={t('title')}
      description={t('description')}
    >
      <div className='flex flex-wrap items-center gap-3'>
        <Select
          data-tour='pre-order-filter'
          wrapperClassName='max-sm:w-full'
          aria-label={t('filter')}
          value={view}
          onChange={(event) => update({ view: event.target.value })}
        >
          {VIEWS.map((item) => (
            <option key={item} value={item}>
              {t(`views.${item}`)}
            </option>
          ))}
        </Select>
      </div>

      {isLoading ? (
        <PanelSkeleton className='h-80' />
      ) : error || !data ? (
        <ErrorState
          title={t('loadError')}
          message={error ?? t('genericError')}
          onRetry={reload}
        />
      ) : data.data.length === 0 ? (
        <EmptyState
          icon='repeat'
          title={
            view === 'awaiting' ? t('emptyAwaiting') : t('empty')
          }
        />
      ) : (
        <>
          <Table caption={t('caption')} stack>
            <thead>
              <tr>
                <Th>{t('columns.request')}</Th>
                <Th>{t('columns.customer')}</Th>
                <Th>{t('columns.myPart')}</Th>
                <Th>{t('columns.status')}</Th>
                <Th>{t('columns.perCycle')}</Th>
                <Th>{t('columns.nextCycle')}</Th>
                <Th>
                  <span className='sr-only'>{t('details')}</span>
                </Th>
              </tr>
            </thead>
            <tbody>
              {data.data.map((preOrder) => {
                const href = `/vendors/pre-orders/${preOrder.id}`;
                const needsAnswer = preOrder.currentStatus === 'PENDING' && preOrder.myStatus === 'PENDING';

                return (
                  <tr key={preOrder.id} className='hover:bg-surface-soft/60'>
                    <Td>
                      <Link href={href} className='font-medium text-ink hover:underline max-lg:text-body max-lg:font-semibold'>
                        {preOrderCode(preOrder.id)}
                      </Link>
                      <p className='text-ink-muted'>{describeSchedule(preOrder)}</p>
                    </Td>
                    <Td label={t('columns.customer')}>
                      {preOrder.customer?.displayName ?? (
                        <span className='text-ink-subtle'>{t('deletedAccount')}</span>
                      )}
                    </Td>
                    <Td label={t('columns.myPart')}>
                      <div>
                        <span className='flex items-center gap-2 max-lg:justify-end'>
                          <StatusBadge style={VENDOR_PART_STATUS[preOrder.myStatus]} />
                          <span className='text-ink-muted'>{t('items', { count: preOrder.myItemCount })}</span>
                          {preOrder.hasStockWarning && (
                            <Badge tone='warning'>{t('lowStock')}</Badge>
                          )}
                        </span>
                        {needsAnswer && preOrder.approvalDeadline && (
                          <p className='mt-1 text-ink-muted'>
                            {t('deadline', { time: formatDateTime(preOrder.approvalDeadline) ?? '' })}
                          </p>
                        )}
                      </div>
                    </Td>
                    <Td label={t('columns.status')}>
                      <PreOrderStatusBadge status={preOrder.currentStatus} />
                    </Td>
                    <Td label={t('columns.perCycle')} className='whitespace-nowrap'>
                      {formatMoney(preOrder.mySubtotal, preOrder.currency)}
                    </Td>
                    <Td label={t('columns.nextCycle')} className='whitespace-nowrap text-ink-muted'>
                      {preOrder.nextCycleAt ? formatDate(preOrder.nextCycleAt) : '—'}
                    </Td>
                    <Td align='right'>
                      <RowAction href={href}>{needsAnswer ? t('approve') : t('details')}</RowAction>
                    </Td>
                  </tr>
                );
              })}
            </tbody>
          </Table>
          <Pagination pagination={data.pagination} onPageChange={(next) => update({ page: next })} />
        </>
      )}
    </DashboardPage>
  );
};

VendorPreOrdersPage.getLayout = function getLayout(page: React.ReactElement) {
  return (
    <VendorScope>
      <VendorLayout>{page}</VendorLayout>
    </VendorScope>
  );
};

export default VendorPreOrdersPage;
