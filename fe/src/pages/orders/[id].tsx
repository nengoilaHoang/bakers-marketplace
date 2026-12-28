import { loadStripe } from '@stripe/stripe-js';
import { useLocale, useTranslations } from 'next-intl';
import { useRouter } from 'next/router';
import { useEffect, useState } from 'react';

import AppLayout from '@/components/layout/AppLayout';
import { celebrate } from '@/components/mascot/celebrate';
import ApprovalCountdown from '@/components/orders/ApprovalCountdown';
import CancelOrderModal from '@/components/orders/CancelOrderModal';
import { KIEN_CLOCK, KienPop, ShopEmpty } from '@/components/orders/kienShop';
import OrderCode from '@/components/orders/OrderCode';
import OrderItemRow from '@/components/orders/OrderItemRow';
import {
  ORDER_STATUS,
  useShipmentStatusLabel,
  useStatusLabel,
} from '@/components/orders/OrderStatus';
import OrderTotals from '@/components/orders/OrderTotals';
import RateItemModal from '@/components/orders/RateItemModal';
import {
  ORDER_STATUS_ICONS,
  StatusBand,
} from '@/components/orders/SiteOrderStatus';
import SiteShipmentStepper from '@/components/orders/SiteShipmentStepper';
import Timeline from '@/components/orders/Timeline';
import { preOrderCode } from '@/components/pre-orders/PreOrderStatus';
import Alert from '@/components/ui/Alert';
import Breadcrumb from '@/components/ui/Breadcrumb';
import Button, { ButtonLink } from '@/components/ui/Button';
import Container from '@/components/ui/Container';
import { ErrorState } from '@/components/ui/ErrorState';
import Icon from '@/components/ui/Icon';
import PageTitle from '@/components/ui/PageTitle';
import { useApiData } from '@/hooks/useApiData';
import { addToCart, selectOnly } from '@/hooks/useCart';
import { readString } from '@/hooks/useUrlFilters';
import { ApiError } from '@/lib/api';
import {
  getOrder,
  getReorderItems,
  type OrderDetail,
  type OrderItem,
} from '@/services/orders';
import { getOrderPaymentClientSecret } from '@/services/payments';
import type { OrderStatus } from '@/types/order';
import { useFormat } from '@/utils/format';

type Notice = {
  tone: 'success' | 'warning' | 'danger';
  text: string;
  toCart?: boolean;
};

function Section({
  title,
  children,
}: Readonly<{
  title: string;
  children: React.ReactNode;
}>) {
  return (
    <section className='flex flex-col gap-4'>
      <h2 className='font-heading text-h4 text-primary-deep font-semibold'>
        {title}
      </h2>
      {children}
    </section>
  );
}

function OrderDetailSkeleton() {
  return (
    <div aria-hidden className='mt-6 flex flex-col gap-6'>
      <div className='rounded-card bg-card shadow-rest h-36 animate-pulse' />
      <div className='rounded-card bg-card shadow-rest h-64 animate-pulse' />
    </div>
  );
}

const QUIET_STATUSES: Set<OrderStatus> = new Set([
  'DECLINED',
  'CANCELLED',
  'EXPIRED',
]);

export default function OrderDetailPage() {
  const t = useTranslations('shop.orderDetail');
  const { formatDateTime } = useFormat();
  const locale = useLocale();
  const statusLabel = useStatusLabel();
  const shipmentLabel = useShipmentStatusLabel();
  const router = useRouter();
  const id = readString(router.query.id);
  const justPlaced = router.query.placed === '1';
  // Quay về từ VNPAY sau khi thanh toán thành công
  const justPaidVnpay = justPlaced && router.query.paid === 'vnpay';
  const { data, isLoading, error, reload, setData } = useApiData(
    (signal) =>
      getOrder(id!, { signal })
        .then((response) => response.data)
        .catch((requestError) => {
          if (requestError instanceof ApiError && requestError.status === 404)
            return null;
          throw requestError;
        }),
    id ?? '',
    Boolean(id),
  );
  const [isCancelOpen, setIsCancelOpen] = useState(false);
  const [ratingItem, setRatingItem] = useState<OrderItem | null>(null);
  const [notice, setNotice] = useState<Notice | null>(null);
  const [isReordering, setIsReordering] = useState(false);
  const [paymentClientSecret, setPaymentClientSecret] = useState<string | null>(
    null,
  );
  const [isVerifyingPayment, setIsVerifyingPayment] = useState(false);

  useEffect(() => {
    if (data?.currentStatus !== 'APPROVED') {
      queueMicrotask(() => setPaymentClientSecret(null));
      return;
    }
    const controller = new AbortController();
    getOrderPaymentClientSecret(data.id, controller.signal)
      .then((res) => {
        setPaymentClientSecret(
          res.data.requiresAction ? res.data.clientSecret : null,
        );
      })
      .catch(() => {
        if (!controller.signal.aborted) setPaymentClientSecret(null);
      });
    return () => controller.abort();
  }, [data]);

  async function verifyPayment() {
    if (!paymentClientSecret) return;
    setIsVerifyingPayment(true);
    setNotice(null);
    try {
      const stripe = await loadStripe(
        process.env.NEXT_PUBLIC_STRIPE_PUBLISHABLE_KEY ?? '',
        { locale },
      );
      if (!stripe) {
        setNotice({ tone: 'danger', text: t('paymentVerifyFailed') });
        return;
      }
      const { error: stripeError } =
        await stripe.confirmCardPayment(paymentClientSecret);
      if (stripeError) {
        setNotice({
          tone: 'danger',
          text: stripeError.message ?? t('paymentVerifyFailed'),
        });
        return;
      }
      setPaymentClientSecret(null);
      setNotice({ tone: 'success', text: t('paymentVerified') });
      reload();
    } catch {
      setNotice({ tone: 'danger', text: t('paymentVerifyFailed') });
    } finally {
      setIsVerifyingPayment(false);
    }
  }

  function showUpdated(order: OrderDetail, text: string) {
    setData(order);
    setNotice({ tone: 'success', text });
  }

  async function reorder(order: OrderDetail) {
    setIsReordering(true);
    setNotice(null);

    try {
      const { data: result } = await getReorderItems(order.id);
      for (const item of result.items) {
        addToCart(item);
      }
      // Giỏ chỉ chọn sẵn các món vừa đặt lại
      selectOnly(result.items.map((item) => item.productId));

      const skipped = result.skipped.map((entry) =>
        entry.reason === 'DELETED'
          ? t('reorder.discontinued', { title: entry.productTitle })
          : t('reorder.soldOut', { title: entry.productTitle }),
      );
      if (result.items.length === 0) {
        setNotice({
          tone: 'warning',
          text: t('reorder.none', { items: skipped.join(', ') }),
        });
      } else {
        setNotice({
          tone: skipped.length > 0 ? 'warning' : 'success',
          text:
            t('reorder.added', { count: result.items.length }) +
            (skipped.length > 0
              ? ` ${t('reorder.skipped', { items: skipped.join(', ') })}`
              : ''),
          toCart: true,
        });
      }
    } catch {
      setNotice({ tone: 'danger', text: t('reorder.error') });
    } finally {
      setIsReordering(false);
    }
  }

  const order = data;
  const canCancel = order?.currentStatus === 'PENDING';
  const canRate = order?.currentStatus === 'COMPLETED';

  // Vừa đặt xong (?placed=1, có sẵn từ checkout / VNPAY): pháo giấy một lần mỗi phiên.
  const celebrateId =
    justPlaced && order && !QUIET_STATUSES.has(order.currentStatus)
      ? order.id
      : null;
  useEffect(() => {
    if (celebrateId) void celebrate('order');
  }, [celebrateId]);

  return (
    <>
      <PageTitle
        title={
          order
            ? t('titleWithNumber', { number: order.orderNumber })
            : t('title')
        }
      />

      <Container size='content' className='pt-6 pb-20'>
        <Breadcrumb
          className='-ml-2'
          items={[
            { label: t('breadcrumb.list'), href: '/orders' },
            {
              label: order
                ? t('titleWithNumber', { number: order.orderNumber })
                : t('breadcrumb.detail'),
            },
          ]}
        />

        {!id || isLoading ? (
          <OrderDetailSkeleton />
        ) : error ? (
          <div className='mt-8'>
            <ErrorState
              title={t('loadError')}
              message={error}
              onRetry={reload}
            />
          </div>
        ) : !order ? (
          <ShopEmpty
            className='mt-8'
            kien={{
              pose: 'scratch',
              prop: 'magnifier',
              expression: 'surprised',
            }}
            title={t('notFound.title')}
            description={t('notFound.description')}
            action={
              <ButtonLink href='/orders'>{t('notFound.action')}</ButtonLink>
            }
          />
        ) : (
          <>
            {/* Dải trạng thái, tiêu đề và nút chung một khối (lưới) để nhãn trạng thái đi liền với tiêu đề đơn. */}
            <section className='rounded-card bg-card shadow-rest mt-6 grid grid-cols-1 overflow-hidden sm:grid-cols-[1fr_auto]'>
              <StatusBand
                label={statusLabel(ORDER_STATUS[order.currentStatus])}
                tone={ORDER_STATUS[order.currentStatus].tone}
                icon={ORDER_STATUS_ICONS[order.currentStatus]}
                className='sm:col-span-2'
              />
              <h1 className='font-heading text-h2 text-primary-deep px-5 pt-5 font-semibold sm:col-start-1 sm:px-7'>
                {t.rich('heading', {
                  code: () => <OrderCode>{order.orderNumber}</OrderCode>,
                })}
              </h1>
              <p className='text-body-sm text-ink-muted px-5 pt-1 sm:col-start-1 sm:px-7 sm:pb-5'>
                {t('placedAt', { time: formatDateTime(order.placedAt) ?? '' })}
              </p>
              <div className='flex flex-wrap items-start gap-3 px-5 pt-4 pb-5 sm:col-start-2 sm:row-span-2 sm:row-start-2 sm:px-7 sm:pt-5'>
                {canCancel && (
                  <Button
                    variant='danger'
                    onClick={() => setIsCancelOpen(true)}
                  >
                    {t('cancel')}
                  </Button>
                )}
                <Button
                  variant='outline'
                  disabled={isReordering}
                  onClick={() => void reorder(order)}
                >
                  <Icon name='refresh' className='size-4' />
                  {isReordering ? t('reordering') : t('reorderButton')}
                </Button>
              </div>
            </section>

            <div className='mt-5 flex flex-col gap-3'>
              {canCancel && order.approvalDeadline && (
                <ApprovalCountdown
                  appearance='site'
                  leading={
                    <KienPop
                      size={96}
                      holding={KIEN_CLOCK}
                      lookAt={{ x: 0.9, y: 0.1 }}
                      className='-my-2 hidden w-20 sm:block'
                    />
                  }
                  deadline={order.approvalDeadline}
                  onExpire={reload}
                  hint={t('approvalHint')}
                />
              )}
              {order.preOrder && (
                <Alert
                  tone='info'
                  action={
                    <ButtonLink
                      href={`/pre-orders/${order.preOrder.requestId}`}
                      variant='outline'
                      size='sm'
                    >
                      {t('preOrder.view')}
                    </ButtonLink>
                  }
                >
                  {t('preOrder.notice', {
                    number: order.preOrder.cycleNumber,
                    total: order.preOrder.cycleCount,
                    code: preOrderCode(order.preOrder.requestId),
                  })}
                </Alert>
              )}
              {justPlaced && !notice && (
                <div className='flex items-end gap-2 sm:gap-4'>
                  {/* Đơn đã huỷ / bị từ chối / hết hạn: Kiến im lặng, không ăn mừng */}
                  {!QUIET_STATUSES.has(order.currentStatus) && (
                    <KienPop
                      pose='cheer'
                      expression='star'
                      reaction='jump'
                      size={96}
                      className='-mb-1 w-16 sm:w-24'
                    />
                  )}
                  <Alert
                    tone='success'
                    title={
                      justPaidVnpay ? t('placed.paidTitle') : t('placed.title')
                    }
                    className='flex-1'
                  >
                    {justPaidVnpay ? t('placed.paidBody') : t('placed.body')}
                  </Alert>
                </div>
              )}
              {order.currentStatus === 'EXPIRED' && (
                <Alert tone='warning'>{t('expired')}</Alert>
              )}
              {paymentClientSecret && (
                <Alert
                  tone='warning'
                  action={
                    <Button
                      size='sm'
                      variant='primary'
                      disabled={isVerifyingPayment}
                      onClick={() => void verifyPayment()}
                    >
                      {isVerifyingPayment
                        ? t('verifyingPayment')
                        : t('verifyPayment')}
                    </Button>
                  }
                >
                  {t('paymentActionRequired')}
                </Alert>
              )}
              {notice && (
                <Alert
                  tone={notice.tone}
                  action={
                    notice.toCart && (
                      <ButtonLink href='/cart' variant='outline' size='sm'>
                        {t('viewCart')}
                      </ButtonLink>
                    )
                  }
                >
                  {notice.text}
                </Alert>
              )}
            </div>

            <div className='mt-8 grid items-start gap-8 lg:grid-cols-3 lg:gap-10'>
              <div className='flex flex-col gap-8 lg:col-span-2'>
                {order.shipment ? (
                  <Section title={t('shipment.title')}>
                    <div className='rounded-card bg-card shadow-rest flex flex-col gap-5 px-4 py-5 sm:px-6'>
                      <SiteShipmentStepper
                        currentStatus={order.shipment.currentStatus}
                        events={order.shipment.events}
                        className='border-line border-b pb-5'
                      />
                      <dl className='text-body-sm grid grid-cols-2 gap-3'>
                        <div>
                          <dt className='text-ink-muted'>
                            {t('shipment.carrier')}
                          </dt>
                          <dd className='text-ink font-medium'>
                            {order.shipment.carrier}
                          </dd>
                        </div>
                        {order.shipment.trackingNumber && (
                          <div>
                            <dt className='text-ink-muted'>
                              {t('shipment.trackingNumber')}
                            </dt>
                            <dd className='text-ink font-medium tabular-nums'>
                              {order.shipment.trackingNumber}
                            </dd>
                          </div>
                        )}
                        <div>
                          <dt className='text-ink-muted'>
                            {t('shipment.status')}
                          </dt>
                          <dd className='text-ink font-medium'>
                            {shipmentLabel(order.shipment.currentStatus)}
                          </dd>
                        </div>
                        {order.shipment.estimatedDelivery && (
                          <div>
                            <dt className='text-ink-muted'>
                              {order.shipment.currentStatus === 'DELIVERED'
                                ? t('shipment.deliveredAt')
                                : t('shipment.estimated')}
                            </dt>
                            <dd className='text-ink font-medium'>
                              {formatDateTime(order.shipment.estimatedDelivery)}
                            </dd>
                          </div>
                        )}
                      </dl>
                      {order.shipment.events.length > 0 && (
                        <Timeline
                          highlightFirst
                          className='border-line border-t pt-5'
                          entries={order.shipment.events.map((event) => ({
                            id: event.id,
                            title: shipmentLabel(event.status),
                            description: [event.description, event.locationName]
                              .filter(Boolean)
                              .join(' · '),
                            timestamp: event.timestamp,
                          }))}
                        />
                      )}
                    </div>
                  </Section>
                ) : (
                  order.currentStatus === 'APPROVED' && (
                    <Alert tone='info'>{t('preparing')}</Alert>
                  )
                )}

                <Section title={t('items', { count: order.items.length })}>
                  <ul className='divide-line rounded-card bg-card shadow-rest flex flex-col divide-y px-5 sm:px-6'>
                    {order.items.map((item) => (
                      <OrderItemRow
                        key={item.id}
                        item={item}
                        currency={order.currency}
                        linkToProduct
                        showDecision={order.currentStatus === 'PENDING'}
                        // Chỉ món tiệm đã duyệt (đã giao) mới đánh giá được
                        onRate={
                          canRate && item.status === 'APPROVED'
                            ? () => setRatingItem(item)
                            : undefined
                        }
                      />
                    ))}
                  </ul>
                </Section>

                <Section title={t('history')}>
                  <div className='rounded-card bg-card shadow-rest px-5 py-5 sm:px-6'>
                    <Timeline
                      highlightFirst
                      entries={[...order.statusHistory]
                        .reverse()
                        .map((entry) => ({
                          id: entry.id,
                          title: statusLabel(ORDER_STATUS[entry.status]),
                          description: entry.note
                            ? t('note', { note: entry.note })
                            : undefined,
                          timestamp: entry.timestamp,
                        }))}
                    />
                  </div>
                </Section>
              </div>

              {/* Tablet: hai thẻ tóm tắt đứng cạnh nhau thay vì hai thẻ dài cả bề ngang */}
              <aside className='flex flex-col gap-5 md:grid md:grid-cols-2 lg:sticky lg:top-28 lg:flex'>
                <OrderTotals
                  subtotal={order.subtotal}
                  deliveryFee={order.deliveryFee}
                  totalAmount={order.totalAmount}
                  currency={order.currency}
                />
                <div className='rounded-card bg-card text-body-sm shadow-rest flex flex-col gap-1 px-6 py-5'>
                  <h2 className='text-body-sm text-primary-deep flex items-center gap-2 font-semibold'>
                    <Icon name='location' className='size-4' />
                    {t('shipTo')}
                  </h2>
                  <p className='text-ink mt-1 font-medium'>
                    {order.shippingAddress.recipientName}
                  </p>
                  <p className='text-ink tabular-nums'>
                    {order.shippingAddress.phone}
                  </p>
                  <p className='text-ink-muted'>
                    {order.shippingAddress.streetAddress},{' '}
                    {order.shippingAddress.ward},{' '}
                    {order.shippingAddress.province}
                  </p>
                  {order.shippingAddress.note && (
                    <p className='text-ink-muted mt-1'>
                      {t('note', { note: order.shippingAddress.note })}
                    </p>
                  )}
                </div>
              </aside>
            </div>

            <CancelOrderModal
              orderId={order.id}
              open={isCancelOpen}
              onClose={() => setIsCancelOpen(false)}
              onCancelled={(updated) => {
                setIsCancelOpen(false);
                showUpdated(updated, t('notices.cancelled'));
              }}
            />
            <RateItemModal
              orderId={order.id}
              item={ratingItem}
              onClose={() => setRatingItem(null)}
              onRated={(updated) => {
                setRatingItem(null);
                showUpdated(updated, t('notices.rated'));
              }}
            />
          </>
        )}
      </Container>
    </>
  );
}

OrderDetailPage.getLayout = function getLayout(page: React.ReactElement) {
  return <AppLayout>{page}</AppLayout>;
};
