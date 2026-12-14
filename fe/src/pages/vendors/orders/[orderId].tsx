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
import {
  ORDER_STATUS,
  OrderStatusBadge,
  StatusBadge,
  useShipmentStatusLabel,
  useStatusLabel,
  VENDOR_PART_STATUS,
} from '@/components/orders/OrderStatus';
import Timeline from '@/components/orders/Timeline';
import { preOrderCode } from '@/components/pre-orders/PreOrderStatus';
import Alert from '@/components/ui/Alert';
import Button, { ButtonLink } from '@/components/ui/Button';
import { ErrorState } from '@/components/ui/ErrorState';
import { useApiData } from '@/hooks/useApiData';
import { readString } from '@/hooks/useUrlFilters';
import { ApiError } from '@/lib/api';
import type { NextPageWithLayout } from '@/pages/_app';
import { approveVendorOrder, declineVendorOrder, getVendorOrder } from '@/services/orders';
import { useFormat } from '@/utils/format';

type T = ReturnType<typeof useTranslations<'vendor.orders.detail'>>;

function getActionError(error: unknown, t: T): unknown {
  if (error instanceof ApiError && error.code === 'ORDER_NOT_PENDING') {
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

const VendorOrderDetailPage: NextPageWithLayout = () => {
  const t = useTranslations('vendor.orders.detail');
  const statusLabel = useStatusLabel();
  const shipmentLabel = useShipmentStatusLabel();
  const { formatDateTime, formatMoney } = useFormat();
  const router = useRouter();
  // Tham số tên `orderId` (không phải `id`): VendorScope coi `query.id` của mọi trang /vendors là id bản phát hành storefront.
  const id = readString(router.query.orderId);
  const { data, isLoading, error, reload, setData } = useApiData(
    (signal) => getVendorOrder(id!, { signal }).then((response) => response.data),
    id ?? '',
    Boolean(id),
  );
  const [notice, setNotice] = useState<string | null>(null);
  const [actionError, setActionError] = useState<unknown>(null);
  const [isApproving, setIsApproving] = useState(false);

  const breadcrumb = [
    { label: t('breadcrumb'), href: '/vendors/orders' },
    { label: data ? t('title', { number: data.orderNumber }) : t('detailBreadcrumb') },
  ];

  async function approve() {
    if (!data) return;
    setIsApproving(true);
    setActionError(null);

    try {
      const { data: updated } = await approveVendorOrder(data.id);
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
        <ErrorState title={t('loadError')} message={error ?? t('genericError')} onRetry={reload} />
      </DashboardPage>
    );
  }

  const canAnswer = data.currentStatus === 'PENDING' && data.myStatus === 'PENDING';

  return (
    <DashboardPage
      title={t('title', { number: data.orderNumber })}
      heading={
        <span className='flex flex-wrap items-center gap-3'>
          {t('title', { number: data.orderNumber })}
          <OrderStatusBadge status={data.currentStatus} />
        </span>
      }
      description={t('placedAt', {
        time: formatDateTime(data.placedAt) ?? '',
        customer: data.customer?.displayName ?? t('deletedAccount'),
      })}
      breadcrumb={breadcrumb}
    >
      {data.preOrder && (
        <Alert
          tone='info'
          action={
            <ButtonLink href={`/vendors/pre-orders/${data.preOrder.requestId}`} variant='outline' size='sm'>
              {t('viewPreOrder')}
            </ButtonLink>
          }
        >
          {t('fromPreOrder', {
            number: data.preOrder.cycleNumber,
            count: data.preOrder.cycleCount,
            code: preOrderCode(data.preOrder.requestId),
          })}
        </Alert>
      )}
      {notice && <Alert tone='success'>{notice}</Alert>}
      {actionError !== null && <ApiErrorAlert error={actionError} />}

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
              {data.items.map((item) => (
                <OrderItemRow
                  key={item.id}
                  item={item}
                  currency={data.currency}
                  showDecision={data.currentStatus === 'PENDING'}
                />
              ))}
            </ul>
            <p className='mt-4 flex justify-between border-t border-line pt-4 text-body-sm'>
              <span className='text-ink-muted'>{t('items.subtotal')}</span>
              <span className='font-semibold text-ink'>{formatMoney(data.mySubtotal, data.currency)}</span>
            </p>
          </Panel>

          {data.shipment && (
            <Panel title={t('shipment.title')}>
              <dl className='grid gap-3 text-body-sm sm:grid-cols-3'>
                <div>
                  <dt className='text-ink-muted'>{t('shipment.carrier')}</dt>
                  <dd className='font-medium text-ink'>{data.shipment.carrier}</dd>
                </div>
                <div>
                  <dt className='text-ink-muted'>{t('shipment.tracking')}</dt>
                  <dd className='font-medium text-ink'>{data.shipment.trackingNumber ?? '—'}</dd>
                </div>
                <div>
                  <dt className='text-ink-muted'>{t('shipment.status')}</dt>
                  <dd className='font-medium text-ink'>{shipmentLabel(data.shipment.currentStatus)}</dd>
                </div>
              </dl>
            </Panel>
          )}

          <Panel title={t('history')}>
            <Timeline
              highlightFirst
              entries={[...data.statusHistory].reverse().map((entry) => ({
                id: entry.id,
                title: statusLabel(ORDER_STATUS[entry.status]),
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
                description={t('approve.description')}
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
                    const { data: updated } = await declineVendorOrder(data.id, reason);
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
                {data.shippingAddress.streetAddress}, {data.shippingAddress.ward}, {data.shippingAddress.province}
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

VendorOrderDetailPage.getLayout = function getLayout(page: React.ReactElement) {
  return (
    <VendorScope>
      <VendorLayout>{page}</VendorLayout>
    </VendorScope>
  );
};

export default VendorOrderDetailPage;
