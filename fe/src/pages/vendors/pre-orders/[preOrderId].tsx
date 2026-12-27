import { useTranslations } from 'next-intl';
import { useRouter } from 'next/router';
import { useState } from 'react';

import ApiErrorAlert from '@/components/dashboard/ApiErrorAlert';
import DashboardPage from '@/components/dashboard/DashboardPage';
import Panel, { PanelSkeleton } from '@/components/dashboard/Panel';
import ReasonForm from '@/components/dashboard/ReasonForm';
import VendorLayout from '@/components/layout/VendorLayout';
import VendorScope from '@/components/layout/VendorScope';
import ApprovalCountdown from '@/components/orders/ApprovalCountdown';
import OrderItemRow from '@/components/orders/OrderItemRow';
import { StatusBadge, useStatusLabel, VENDOR_PART_STATUS } from '@/components/orders/OrderStatus';
import Timeline from '@/components/orders/Timeline';
import PreOrderCycleList from '@/components/pre-orders/PreOrderCycleList';
import {
  formatPlainDate,
  PRE_ORDER_STATUS,
  preOrderCode,
  PreOrderStatusBadge,
  useDescribeSchedule,
} from '@/components/pre-orders/PreOrderStatus';
import Alert from '@/components/ui/Alert';
import Button from '@/components/ui/Button';
import { ErrorState } from '@/components/ui/ErrorState';
import { useApiData } from '@/hooks/useApiData';
import { readString } from '@/hooks/useUrlFilters';
import { ApiError } from '@/lib/api';
import type { NextPageWithLayout } from '@/pages/_app';
import { approveVendorPreOrder, declineVendorPreOrder, getVendorPreOrder } from '@/services/preOrders';
import { useFormat } from '@/utils/format';

type T = ReturnType<typeof useTranslations<'vendor.preOrders.detail'>>;

function getActionError(error: unknown, t: T): unknown {
  if (error instanceof ApiError && error.code === 'PRE_ORDER_NOT_PENDING') {
    return new Error(t('errors.notPending'));
  }
  if (error instanceof ApiError && error.code === 'APPROVAL_EXPIRED') {
    return new Error(t('errors.expired'));
  }
  if (error instanceof ApiError && error.code === 'ALREADY_ANSWERED') {
    return new Error(t('errors.alreadyAnswered'));
  }
  return error;
}

const VendorPreOrderDetailPage: NextPageWithLayout = () => {
  const t = useTranslations('vendor.preOrders.detail');
  const statusLabel = useStatusLabel();
  const describeSchedule = useDescribeSchedule();
  const { formatDateTime, formatMoney } = useFormat();
  const router = useRouter();
  // Không đặt tên `id`: VendorScope coi `query.id` của mọi trang /vendors là id bản phát hành storefront.
  const id = readString(router.query.preOrderId);
  const { data, isLoading, error, reload, setData } = useApiData(
    (signal) => getVendorPreOrder(id!, { signal }).then((response) => response.data),
    id ?? '',
    Boolean(id),
  );
  const [notice, setNotice] = useState<string | null>(null);
  const [actionError, setActionError] = useState<unknown>(null);
  const [isApproving, setIsApproving] = useState(false);

  const code = data ? preOrderCode(data.id) : null;
  const breadcrumb = [{ label: t('breadcrumb'), href: '/vendors/pre-orders' }, { label: code ?? t('detailBreadcrumb') }];

  async function approve() {
    if (!data) return;
    setIsApproving(true);
    setActionError(null);

    try {
      const { data: updated } = await approveVendorPreOrder(data.id);
      setData(updated);
      setNotice(t('approved'));
    } catch (requestError) {
      setActionError(getActionError(requestError, t));
      reload();
    } finally {
      setIsApproving(false);
    }
  }

  if (!id || isLoading) {
    return (
      <DashboardPage title={t('breadcrumb')} breadcrumb={breadcrumb}>
        <PanelSkeleton className='h-80' />
      </DashboardPage>
    );
  }

  if (error || !data) {
    return (
      <DashboardPage title={t('breadcrumb')} breadcrumb={breadcrumb}>
        <ErrorState
          title={t('loadError')}
          message={error ?? t('genericError')}
          onRetry={reload}
        />
      </DashboardPage>
    );
  }

  const canAnswer = data.currentStatus === 'PENDING' && data.myStatus === 'PENDING';
  const trackStock = ['PENDING', 'APPROVED', 'ACTIVE'].includes(data.currentStatus);
  const remainingCycles =
    data.currentStatus === 'PENDING'
      ? data.cycleCount
      : data.cycles.filter((c) => c.currentStatus === 'SCHEDULED').length;
  const activeItems = data.items.filter(
    (item) => item.status === 'PENDING' || item.status === 'APPROVED',
  );
  const hasCycleShortage =
    trackStock &&
    activeItems.some((item) => {
      const avail = (item.currentStock ?? 0) - item.reservedPreOrderStock;
      return avail < item.quantity;
    });
  const hasTotalShortage =
    trackStock &&
    !hasCycleShortage &&
    remainingCycles > 1 &&
    activeItems.some((item) => {
      const avail = (item.currentStock ?? 0) - item.reservedPreOrderStock;
      return avail < item.quantity * remainingCycles;
    });

  return (
    <DashboardPage
      title={t('title', { code: code ?? '' })}
      heading={
        <span className='flex flex-wrap items-center gap-3'>
          {t('title', { code: code ?? '' })}
          <PreOrderStatusBadge status={data.currentStatus} />
        </span>
      }
      description={t('sentAt', {
        time: formatDateTime(data.requestedAt) ?? '',
        customer: data.customer?.displayName ?? t('deletedAccount'),
      })}
      breadcrumb={breadcrumb}
    >
      {notice && <Alert tone='success'>{notice}</Alert>}
      {actionError !== null && <ApiErrorAlert error={actionError} />}
      {hasCycleShortage && (
        <Alert tone='warning'>{t('items.warningCycle')}</Alert>
      )}
      {hasTotalShortage && (
        <Alert tone='info'>{t('items.warningTotal')}</Alert>
      )}

      <div className='grid items-start gap-6 lg:grid-cols-3'>
        <div className='flex flex-col gap-6 lg:col-span-2'>
          <Panel
            title={t('items.title', { count: data.items.length })}
            description={
              data.otherVendorItemCount > 0
                ? t('items.otherVendors', { count: data.otherVendorItemCount })
                : undefined
            }
            actions={<StatusBadge style={VENDOR_PART_STATUS[data.myStatus]} />}
          >
            <ul className='flex flex-col divide-y divide-line'>
              {data.items.map((item) => {
                const showStock =
                  trackStock &&
                  (item.status === 'PENDING' || item.status === 'APPROVED');
                const available =
                  (item.currentStock ?? 0) - item.reservedPreOrderStock;
                const totalNeeded = item.quantity * remainingCycles;
                const cycleShort = available < item.quantity;
                const totalShort =
                  !cycleShort && remainingCycles > 1 && available < totalNeeded;

                return (
                  <OrderItemRow
                    key={item.id}
                    item={item}
                    currency={data.currency}
                    showDecision={data.currentStatus === 'PENDING'}
                    footer={
                      showStock ? (
                        <div className='flex flex-col gap-0.5 text-caption'>
                          {item.currentStock === null ? (
                            <span className='text-danger'>
                              {t('items.stockUnavailable')}
                            </span>
                          ) : (
                            <>
                              <span className='text-ink-muted'>
                                {t('items.stockAvailable', {
                                  available,
                                  stock: item.currentStock,
                                  reserved: item.reservedPreOrderStock,
                                })}
                              </span>
                              {cycleShort && (
                                <span className='font-medium text-danger'>
                                  {t('items.stockCycleShort', {
                                    need: item.quantity,
                                    available,
                                  })}
                                </span>
                              )}
                              {totalShort && (
                                <span className='text-warning-strong'>
                                  {t('items.stockTotalShort', {
                                    available,
                                    total: totalNeeded,
                                    cycles: remainingCycles,
                                  })}
                                </span>
                              )}
                            </>
                          )}
                        </div>
                      ) : undefined
                    }
                  />
                );
              })}
            </ul>
            <p className='mt-4 flex justify-between border-t border-line pt-4 text-body-sm'>
              <span className='text-ink-muted'>{t('items.subtotal')}</span>
              <span className='font-semibold text-ink'>{formatMoney(data.mySubtotal, data.currency)}</span>
            </p>
          </Panel>

          <Panel
            title={t('schedule.title')}
            description={t('schedule.description', {
              schedule: describeSchedule(data),
              start: formatPlainDate(data.startDate),
              end: formatPlainDate(data.endDate),
            })}
          >
            <PreOrderCycleList cycles={data.cycles} orderHref={(orderId) => `/vendors/orders/${orderId}`} />
          </Panel>

          <Panel title={t('history')}>
            <Timeline
              highlightFirst
              entries={[...data.statusHistory].reverse().map((entry) => ({
                id: entry.id,
                title: statusLabel(PRE_ORDER_STATUS[entry.status]),
                description: [entry.note, entry.actor?.displayName && t('by', { name: entry.actor.displayName })]
                  .filter(Boolean)
                  .join(' · '),
                timestamp: entry.timestamp,
              }))}
            />
          </Panel>
        </div>

        <div className='flex flex-col gap-6'>
          {canAnswer ? (
            <>
              <Panel
                title={t('approve.title')}
                description={t('approve.description', { count: data.cycleCount })}
              >
                {data.approvalDeadline && (
                  <ApprovalCountdown
                    deadline={data.approvalDeadline}
                    onExpire={reload}
                    hint={t('approve.hint')}
                    className='mb-4'
                  />
                )}
                <Button block disabled={isApproving} onClick={() => void approve()}>
                  {isApproving ? t('approve.approving') : t('approve.submit')}
                </Button>
              </Panel>
              <ReasonForm
                title={t('decline.title')}
                description={t('decline.description')}
                label={t('decline.reason')}
                placeholder={t('decline.placeholder')}
                submitLabel={t('decline.submit')}
                variant='danger'
                onSubmit={async (reason) => {
                  try {
                    const { data: updated } = await declineVendorPreOrder(data.id, reason);
                    setData(updated);
                    setActionError(null);
                    setNotice(t('declined'));
                  } catch (requestError) {
                    reload();
                    throw getActionError(requestError, t);
                  }
                }}
              />
            </>
          ) : data.myStatus === 'EXPIRED' ? (
            <Alert tone='warning'>{t('expiredNotice')}</Alert>
          ) : (
            data.currentStatus === 'PENDING' && (
              <Alert tone='info'>{t('waitingOthers')}</Alert>
            )
          )}

          <Panel title={t('shipTo')}>
            <div className='flex flex-col gap-1 text-body-sm'>
              <p className='font-medium text-ink'>{data.shippingAddress.recipientName}</p>
              <p className='text-ink'>{data.shippingAddress.phone}</p>
              <p className='text-ink-muted'>
                {data.shippingAddress.streetAddress}, {data.shippingAddress.ward},{' '}
                {data.shippingAddress.province}
              </p>
              {data.shippingAddress.note && (
                <p className='mt-1 font-light text-ink-muted'>{t('note', { note: data.shippingAddress.note })}</p>
              )}
            </div>
          </Panel>
        </div>
      </div>
    </DashboardPage>
  );
};

VendorPreOrderDetailPage.getLayout = function getLayout(page: React.ReactElement) {
  return (
    <VendorScope>
      <VendorLayout>{page}</VendorLayout>
    </VendorScope>
  );
};

export default VendorPreOrderDetailPage;
