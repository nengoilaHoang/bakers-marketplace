import { useRouter } from 'next/router';
import { useEffect, useState } from 'react';

import AppLayout from '@/components/layout/AppLayout';
import { celebrate } from '@/components/mascot/celebrate';
import ApprovalCountdown from '@/components/orders/ApprovalCountdown';
import CancelOrderModal from '@/components/orders/CancelOrderModal';
import OrderCode from '@/components/orders/OrderCode';
import OrderItemRow from '@/components/orders/OrderItemRow';
import { KIEN_CLOCK, KienPop, ShopEmpty } from '@/components/orders/kienShop';
import { ORDER_STATUS, SHIPMENT_STATUS_LABELS } from '@/components/orders/OrderStatus';
import OrderTotals from '@/components/orders/OrderTotals';
import RateItemModal from '@/components/orders/RateItemModal';
import { ORDER_STATUS_ICONS, StatusBand } from '@/components/orders/SiteOrderStatus';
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
import { getOrder, getReorderItems, type OrderDetail, type OrderItem } from '@/services/orders';
import type { OrderStatus } from '@/types/order';
import { formatDateTime } from '@/utils/format';

type Notice = { tone: 'success' | 'warning' | 'danger'; text: string; toCart?: boolean };

function Section({ title, children }: { title: string; children: React.ReactNode }) {
  return (
    <section className='flex flex-col gap-4'>
      <h2 className='font-heading text-h4 font-semibold text-primary-deep'>{title}</h2>
      {children}
    </section>
  );
}

function OrderDetailSkeleton() {
  return (
    <div aria-hidden className='mt-6 flex flex-col gap-6'>
      <div className='h-36 animate-pulse rounded-card bg-card shadow-rest' />
      <div className='h-64 animate-pulse rounded-card bg-card shadow-rest' />
    </div>
  );
}


const QUIET_STATUSES: OrderStatus[] = ['DECLINED', 'CANCELLED', 'EXPIRED'];

export default function OrderDetailPage() {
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
          if (requestError instanceof ApiError && requestError.status === 404) return null;
          throw requestError;
        }),
    id ?? '',
    Boolean(id),
  );
  const [isCancelOpen, setIsCancelOpen] = useState(false);
  const [ratingItem, setRatingItem] = useState<OrderItem | null>(null);
  const [notice, setNotice] = useState<Notice | null>(null);
  const [isReordering, setIsReordering] = useState(false);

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
        entry.reason === 'DELETED' ? `${entry.productTitle} (ngừng bán)` : `${entry.productTitle} (hết hàng)`,
      );
      if (result.items.length === 0) {
        setNotice({ tone: 'warning', text: `Không món nào còn mua được: ${skipped.join(', ')}.` });
      } else {
        setNotice({
          tone: skipped.length > 0 ? 'warning' : 'success',
          text:
            `Đã thêm ${result.items.length} món vào giỏ theo giá hiện tại.` +
            (skipped.length > 0 ? ` Bỏ qua: ${skipped.join(', ')}.` : ''),
          toCart: true,
        });
      }
    } catch {
      setNotice({ tone: 'danger', text: 'Không đặt lại được. Vui lòng thử lại.' });
    } finally {
      setIsReordering(false);
    }
  }

  const order = data;
  const canCancel = order?.currentStatus === 'PENDING';
  const canRate = order?.currentStatus === 'COMPLETED';

  // Vừa đặt xong (?placed=1, có sẵn từ checkout / VNPAY): pháo giấy một lần mỗi phiên.
  const celebrateId = justPlaced && order && !QUIET_STATUSES.includes(order.currentStatus) ? order.id : null;
  useEffect(() => {
    if (celebrateId) void celebrate('order');
  }, [celebrateId]);

  return (
    <>
      <PageTitle title={order ? `Đơn ${order.orderNumber}` : 'Chi tiết đơn hàng'} />

      {/* Đơn bị huỷ / từ chối / quá hạn: Kiến góc màn hình giữ im lặng. */}
      {order && QUIET_STATUSES.includes(order.currentStatus) && <span hidden data-mascot-quiet='' />}
      <Container size='content' className='pt-6 pb-20'>
        <Breadcrumb
          className='-ml-2'
          items={[
            { label: 'Đơn hàng của tôi', href: '/orders' },
            { label: order ? `Đơn ${order.orderNumber}` : 'Chi tiết' },
          ]}
        />

        {!id || isLoading ? (
          <OrderDetailSkeleton />
        ) : error ? (
          <div className='mt-8'>
            <ErrorState title='Không thể tải đơn hàng' message={error} onRetry={reload} />
          </div>
        ) : !order ? (
          <ShopEmpty
            className='mt-8'
            kien={{ pose: 'scratch', prop: 'magnifier', expression: 'surprised' }}
            title='Không tìm thấy đơn hàng'
            description='Đơn này không tồn tại hoặc không phải của bạn.'
            action={<ButtonLink href='/orders'>Xem đơn của tôi</ButtonLink>}
          />
        ) : (
          <>
            {/* Dải trạng thái, tiêu đề và nút chung một khối (lưới) để nhãn trạng thái đi liền với tiêu đề đơn. */}
            <section className='mt-6 grid grid-cols-1 overflow-hidden rounded-card bg-card shadow-rest sm:grid-cols-[1fr_auto]'>
              <StatusBand
                label={ORDER_STATUS[order.currentStatus].label}
                tone={ORDER_STATUS[order.currentStatus].tone}
                icon={ORDER_STATUS_ICONS[order.currentStatus]}
                className='sm:col-span-2'
              />
              <h1 className='px-5 pt-5 font-heading text-h2 font-semibold text-primary-deep sm:col-start-1 sm:px-7'>
                Đơn <OrderCode>{order.orderNumber}</OrderCode>
              </h1>
              <p className='px-5 pt-1 text-body-sm text-ink-muted sm:col-start-1 sm:px-7 sm:pb-5'>
                Đặt lúc {formatDateTime(order.placedAt)}
              </p>
              <div className='flex flex-wrap items-start gap-3 px-5 pt-4 pb-5 sm:col-start-2 sm:row-span-2 sm:row-start-2 sm:px-7 sm:pt-5'>
                {canCancel && (
                  <Button variant='danger' onClick={() => setIsCancelOpen(true)}>
                    Huỷ đơn
                  </Button>
                )}
                <Button variant='outline' disabled={isReordering} onClick={() => void reorder(order)}>
                  <Icon name='refresh' className='size-4' />
                  {isReordering ? 'Đang thêm...' : 'Đặt lại'}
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
                  hint='Hết giờ mà tiệm nào chưa duyệt thì món của tiệm đó bị bỏ khỏi đơn.'
                />
              )}
              {order.preOrder && (
                <Alert
                  tone='info'
                  action={
                    <ButtonLink href={`/pre-orders/${order.preOrder.requestId}`} variant='outline' size='sm'>
                      Xem đặt định kỳ
                    </ButtonLink>
                  }
                >
                  Đơn tạo tự động cho kỳ {order.preOrder.cycleNumber}/{order.preOrder.cycleCount} của đặt định kỳ{' '}
                  {preOrderCode(order.preOrder.requestId)}.
                </Alert>
              )}
              {justPlaced && !notice && (
                <div className='flex items-end gap-2 sm:gap-4'>
                  {/* Đơn đã huỷ / bị từ chối / hết hạn: Kiến im lặng, không ăn mừng */}
                  {!QUIET_STATUSES.includes(order.currentStatus) && (
                    <KienPop pose='cheer' expression='star' reaction='jump' size={96} className='-mb-1 w-16 sm:w-24' />
                  )}
                  <Alert
                    tone='success'
                    title={justPaidVnpay ? 'Thanh toán VNPAY thành công!' : 'Đặt hàng thành công!'}
                    className='flex-1'
                  >
                    {justPaidVnpay
                      ? 'Đơn đã được thanh toán và đang chờ các tiệm xác nhận.'
                      : 'Đơn đang chờ các tiệm xác nhận. Bạn có thể huỷ khi đơn còn ở trạng thái chờ xác nhận.'}
                  </Alert>
                </div>
              )}
              {order.currentStatus === 'EXPIRED' && (
                <Alert tone='warning'>
                  Các tiệm không duyệt đơn trước hạn nên đơn đã hết hạn. Bạn có thể bấm Đặt lại để đặt đơn mới.
                </Alert>
              )}
              {notice && (
                <Alert
                  tone={notice.tone}
                  action={
                    notice.toCart && (
                      <ButtonLink href='/cart' variant='outline' size='sm'>
                        Xem giỏ hàng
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
                  <Section title='Theo dõi giao hàng'>
                    <div className='flex flex-col gap-5 rounded-card bg-card px-4 py-5 shadow-rest sm:px-6'>
                      <SiteShipmentStepper
                        currentStatus={order.shipment.currentStatus}
                        events={order.shipment.events}
                        className='border-b border-line pb-5'
                      />
                      <dl className='grid gap-3 text-body-sm sm:grid-cols-2'>
                        <div>
                          <dt className='text-ink-muted'>Đơn vị vận chuyển</dt>
                          <dd className='font-medium text-ink'>{order.shipment.carrier}</dd>
                        </div>
                        {order.shipment.trackingNumber && (
                          <div>
                            <dt className='text-ink-muted'>Mã vận đơn</dt>
                            <dd className='font-medium text-ink tabular-nums'>{order.shipment.trackingNumber}</dd>
                          </div>
                        )}
                        <div>
                          <dt className='text-ink-muted'>Trạng thái</dt>
                          <dd className='font-medium text-ink'>
                            {SHIPMENT_STATUS_LABELS[order.shipment.currentStatus]}
                          </dd>
                        </div>
                        {order.shipment.estimatedDelivery && (
                          <div>
                            <dt className='text-ink-muted'>
                              {order.shipment.currentStatus === 'DELIVERED' ? 'Đã giao lúc' : 'Dự kiến giao'}
                            </dt>
                            <dd className='font-medium text-ink'>
                              {formatDateTime(order.shipment.estimatedDelivery)}
                            </dd>
                          </div>
                        )}
                      </dl>
                      {order.shipment.events.length > 0 && (
                        <Timeline
                          highlightFirst
                          className='border-t border-line pt-5'
                          entries={order.shipment.events.map((event) => ({
                            id: event.id,
                            title: SHIPMENT_STATUS_LABELS[event.status],
                            description: [event.description, event.locationName].filter(Boolean).join(' · '),
                            timestamp: event.timestamp,
                          }))}
                        />
                      )}
                    </div>
                  </Section>
                ) : (
                  order.currentStatus === 'APPROVED' && (
                    <Alert tone='info'>Các tiệm đã xác nhận đơn và đang chuẩn bị hàng.</Alert>
                  )
                )}

                <Section title={`Sản phẩm (${order.items.length})`}>
                  <ul className='flex flex-col divide-y divide-line rounded-card bg-card px-5 shadow-rest sm:px-6'>
                    {order.items.map((item) => (
                      <OrderItemRow
                        key={item.id}
                        item={item}
                        currency={order.currency}
                        linkToProduct
                        showDecision={order.currentStatus === 'PENDING'}
                        // Chỉ món tiệm đã duyệt (đã giao) mới đánh giá được
                        onRate={
                          canRate && item.status === 'APPROVED' ? () => setRatingItem(item) : undefined
                        }
                      />
                    ))}
                  </ul>
                </Section>

                <Section title='Lịch sử đơn hàng'>
                  <div className='rounded-card bg-card px-5 py-5 shadow-rest sm:px-6'>
                    <Timeline
                      highlightFirst
                      entries={[...order.statusHistory].reverse().map((entry) => ({
                        id: entry.id,
                        title: ORDER_STATUS[entry.status].label,
                        description: entry.note ? `Ghi chú: ${entry.note}` : undefined,
                        timestamp: entry.timestamp,
                      }))}
                    />
                  </div>
                </Section>
              </div>

              <aside className='flex flex-col gap-5 lg:sticky lg:top-28'>
                <OrderTotals
                  subtotal={order.subtotal}
                  deliveryFee={order.deliveryFee}
                  totalAmount={order.totalAmount}
                  currency={order.currency}
                />
                <div className='flex flex-col gap-1 rounded-card bg-card px-6 py-5 text-body-sm shadow-rest'>
                  <h2 className='flex items-center gap-2 text-body-sm font-semibold text-primary-deep'>
                    <Icon name='location' className='size-4' />
                    Giao tới
                  </h2>
                  <p className='mt-1 font-medium text-ink'>{order.shippingAddress.recipientName}</p>
                  <p className='text-ink tabular-nums'>{order.shippingAddress.phone}</p>
                  <p className='text-ink-muted'>
                    {order.shippingAddress.streetAddress}, {order.shippingAddress.ward},{' '}
                    {order.shippingAddress.province}
                  </p>
                  {order.shippingAddress.note && (
                    <p className='mt-1 text-ink-muted'>Ghi chú: {order.shippingAddress.note}</p>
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
                showUpdated(updated, 'Đã huỷ đơn hàng.');
              }}
            />
            <RateItemModal
              orderId={order.id}
              item={ratingItem}
              onClose={() => setRatingItem(null)}
              onRated={(updated) => {
                setRatingItem(null);
                showUpdated(updated, 'Cảm ơn bạn đã đánh giá!');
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
