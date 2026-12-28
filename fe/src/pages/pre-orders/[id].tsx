import { useTranslations } from 'next-intl';
import { useRouter } from 'next/router';
import { useEffect, useState, type FormEvent } from 'react';

import AppLayout from '@/components/layout/AppLayout';
import { celebrate } from '@/components/mascot/celebrate';
import Mascot from '@/components/mascot/Mascot';
import ApprovalCountdown from '@/components/orders/ApprovalCountdown';
import {
  KIEN_CALENDAR,
  KIEN_CLOCK,
  KienPop,
  ShopEmpty,
} from '@/components/orders/kienShop';
import OrderCode from '@/components/orders/OrderCode';
import OrderItemRow from '@/components/orders/OrderItemRow';
import { useStatusLabel } from '@/components/orders/OrderStatus';
import {
  PRE_ORDER_STATUS_ICONS,
  StatusBand,
} from '@/components/orders/SiteOrderStatus';
import Timeline from '@/components/orders/Timeline';
import PreOrderCycleList from '@/components/pre-orders/PreOrderCycleList';
import { maxSkippedCycles, skipsLeft } from '@/components/pre-orders/skipLimit';
import {
  formatPlainDate,
  PRE_ORDER_STATUS,
  preOrderCode,
  useDescribeSchedule,
} from '@/components/pre-orders/PreOrderStatus';
import Alert from '@/components/ui/Alert';
import Breadcrumb from '@/components/ui/Breadcrumb';
import Button, { ButtonLink } from '@/components/ui/Button';
import Container from '@/components/ui/Container';
import { ErrorState } from '@/components/ui/ErrorState';
import Field from '@/components/ui/Field';
import Icon from '@/components/ui/Icon';
import { Textarea } from '@/components/ui/Input';
import Modal from '@/components/ui/Modal';
import PageTitle from '@/components/ui/PageTitle';
import { useApiData } from '@/hooks/useApiData';
import { readString } from '@/hooks/useUrlFilters';
import { ApiError } from '@/lib/api';
import { cn } from '@/lib/cn';
import {
  cancelPreOrder,
  getPreOrder,
  skipPreOrderCycle,
  type PreOrderCycle,
  type PreOrderDetail,
} from '@/services/preOrders';
import { useFormat } from '@/utils/format';

type Notice = { tone: 'success' | 'danger'; text: string };

type T = ReturnType<typeof useTranslations<'shop.preOrderDetail'>>;

// Yêu cầu còn mở: bỏ qua kỳ và huỷ được.
const OPEN_STATUSES = ['PENDING', 'APPROVED', 'ACTIVE'];
// Bị từ chối / đã huỷ / hết hạn: Kiến im lặng (không ăn mừng, không lật lịch, Kiến góc thu về).
const QUIET_STATUSES = ['DECLINED', 'CANCELLED', 'EXPIRED'];

function Section({
  title,
  description,
  children,
}: {
  title: string;
  description?: string;
  children: React.ReactNode;
}) {
  return (
    <section className='flex flex-col gap-4'>
      <div>
        <h2 className='font-heading text-h4 font-semibold text-primary-deep'>
          {title}
        </h2>
        {description && (
          <p className='mt-1 text-body-sm text-ink-muted'>{description}</p>
        )}
      </div>
      {children}
    </section>
  );
}

function getActionError(error: unknown, t: T): string {
  if (error instanceof ApiError) {
    // Câu từ BE giữ nguyên tiếng Việt (không dịch câu chữ do BE tạo)
    if (error.code === 'SKIP_LIMIT') return error.message;
    if (error.code === 'LAST_CYCLE') return t('errors.lastCycle');
    if (error.code === 'CYCLE_NOT_SCHEDULED')
      return t('errors.cycleNotScheduled');
    if (error.code === 'PRE_ORDER_CLOSED') return t('errors.closed');
  }
  return t('errors.generic');
}

// Vòng số thứ tự kỳ (khu người dùng); kỳ bị bỏ qua vẫn hiện số, kèm Kiến ngủ nhỏ ở góc (trang trí).
function CycleMarker({
  cycle,
  isNext,
}: Readonly<{ cycle: PreOrderCycle; isNext: boolean }>) {
  if (cycle.currentStatus === 'SKIPPED') {
    return (
      <span className='relative grid size-10 shrink-0 place-items-center rounded-full border border-dashed border-line bg-surface-soft text-body-sm font-semibold text-ink-subtle tabular-nums'>
        {cycle.cycleNumber}
        <span aria-hidden className='absolute -right-2.5 -bottom-1.5 w-6'>
          <Mascot pose='sleep' size={24} className='h-auto w-6' />
        </span>
      </span>
    );
  }
  return (
    <span
      className={cn(
        'grid size-10 shrink-0 place-items-center rounded-full border text-body-sm font-semibold tabular-nums',
        isNext
          ? 'border-accent bg-accent text-on-accent'
          : 'border-line bg-card text-ink',
        cycle.currentStatus === 'CANCELLED' && 'text-ink-subtle',
      )}
    >
      {cycle.cycleNumber}
    </span>
  );
}

type CancelModalProps = Readonly<{
  preOrderId: string;
  open: boolean;
  onClose: () => void;
  onCancelled: (preOrder: PreOrderDetail) => void;
}>;

// Huỷ cả yêu cầu: các kỳ chưa tới bị huỷ theo, đơn của các kỳ đã tạo vẫn giữ.
function CancelPreOrderModal({
  preOrderId,
  open,
  onClose,
  onCancelled,
}: CancelModalProps) {
  const t = useTranslations('shop.preOrderDetail');
  const [reason, setReason] = useState('');
  const [error, setError] = useState<string | null>(null);
  const [isSending, setIsSending] = useState(false);

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setIsSending(true);
    setError(null);

    try {
      const { data } = await cancelPreOrder(
        preOrderId,
        reason.trim() || undefined,
      );
      onCancelled(data);
    } catch (requestError) {
      setError(getActionError(requestError, t));
    } finally {
      setIsSending(false);
    }
  }

  return (
    <Modal open={open} onClose={onClose} title={t('cancelModal.title')}>
      <form
        onSubmit={(event) => void handleSubmit(event)}
        className='flex flex-col gap-5'
      >
        {/* Trang trí: Kiến buồn hỏi lại (chữ thật của hộp vẫn là câu bên dưới) */}
        <div aria-hidden className='flex items-end gap-1'>
          <Mascot
            size={88}
            expression='sad'
            reaction='tilt'
            className='h-auto w-18'
          />
          <p className='mb-10 rounded-t-card rounded-br-card rounded-bl-tick bg-highlight-soft px-3.5 py-2 text-caption font-medium text-primary-deep'>
            {t('cancelModal.kienAsk')}
          </p>
        </div>
        <p className='text-body-sm text-ink-muted'>{t('cancelModal.body')}</p>
        <Field
          label={t('cancelModal.reasonLabel')}
          htmlFor='cancel-preorder-reason'
          size='sm'
        >
          <Textarea
            id='cancel-preorder-reason'
            rows={3}
            maxLength={500}
            value={reason}
            onChange={(event) => setReason(event.target.value)}
            placeholder={t('cancelModal.reasonPlaceholder')}
          />
        </Field>
        {error && <Alert tone='danger'>{error}</Alert>}
        <div className='flex justify-end gap-3'>
          <Button variant='ghost' onClick={onClose} disabled={isSending}>
            {t('cancelModal.keep')}
          </Button>
          <Button type='submit' variant='danger' disabled={isSending}>
            {isSending ? t('cancelModal.cancelling') : t('cancelPreOrder')}
          </Button>
        </div>
      </form>
    </Modal>
  );
}

export default function PreOrderDetailPage() {
  const t = useTranslations('shop.preOrderDetail');
  const { formatDate, formatDateTime, formatMoney } = useFormat();
  const statusLabel = useStatusLabel();
  const describeSchedule = useDescribeSchedule();
  const router = useRouter();
  const id = readString(router.query.id);
  const justPlaced = router.query.placed === '1';
  const { data, isLoading, error, reload, setData } = useApiData(
    (signal) =>
      getPreOrder(id!, { signal })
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
  const [skipTarget, setSkipTarget] = useState<PreOrderCycle | null>(null);
  const [skippingId, setSkippingId] = useState<string | null>(null);
  const [notice, setNotice] = useState<Notice | null>(null);

  async function skip(cycle: PreOrderCycle) {
    if (!data) return;
    setSkipTarget(null);
    setSkippingId(cycle.id);
    setNotice(null);

    try {
      const { data: updated } = await skipPreOrderCycle(data.id, cycle.id);
      setData(updated);
      setNotice({
        tone: 'success',
        text: t('notices.skipped', {
          number: cycle.cycleNumber,
          date: formatDate(cycle.scheduledAt) ?? '',
        }),
      });
    } catch (requestError) {
      setNotice({ tone: 'danger', text: getActionError(requestError, t) });
      reload();
    } finally {
      setSkippingId(null);
    }
  }

  const preOrder = data;
  const isOpen = preOrder
    ? OPEN_STATUSES.includes(preOrder.currentStatus)
    : false;
  const isQuiet = preOrder
    ? QUIET_STATUSES.includes(preOrder.currentStatus)
    : false;
  // Vừa gửi xong (?placed=1 từ checkout): pháo giấy một lần mỗi phiên.
  const celebrateId = justPlaced && preOrder && isOpen ? preOrder.id : null;
  useEffect(() => {
    if (celebrateId) void celebrate('order');
  }, [celebrateId]);
  const title = preOrder
    ? t('titleWithCode', { code: preOrderCode(preOrder.id) })
    : t('title');

  return (
    <>
      <PageTitle title={title} />

      <Container size='content' className='pt-6 pb-20'>
        <Breadcrumb
          className='-ml-2'
          items={[
            { label: t('breadcrumb.list'), href: '/pre-orders' },
            {
              label: preOrder
                ? preOrderCode(preOrder.id)
                : t('breadcrumb.detail'),
            },
          ]}
        />

        {!id || isLoading ? (
          <div aria-hidden className='mt-6 flex flex-col gap-6'>
            <div className='h-36 animate-pulse rounded-card bg-card shadow-rest' />
            <div className='h-64 animate-pulse rounded-card bg-card shadow-rest' />
          </div>
        ) : error ? (
          <div className='mt-8'>
            <ErrorState
              title={t('loadError')}
              message={error}
              onRetry={reload}
            />
          </div>
        ) : !preOrder ? (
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
              <ButtonLink href='/pre-orders'>{t('notFound.action')}</ButtonLink>
            }
          />
        ) : (
          <>
            <section className='mt-6 overflow-hidden rounded-card bg-card shadow-rest'>
              <StatusBand
                label={statusLabel(PRE_ORDER_STATUS[preOrder.currentStatus])}
                tone={PRE_ORDER_STATUS[preOrder.currentStatus].tone}
                icon={PRE_ORDER_STATUS_ICONS[preOrder.currentStatus]}
              />
              <div className='flex flex-wrap items-start justify-between gap-4 px-5 py-5 sm:px-7'>
                <div className='flex flex-col gap-1'>
                  <h1 className='font-heading text-h2 font-semibold text-primary-deep'>
                    {t.rich('heading', {
                      code: () => (
                        <OrderCode>{preOrderCode(preOrder.id)}</OrderCode>
                      ),
                    })}
                  </h1>
                  <p className='text-body-sm text-ink-muted'>
                    {t('sentAt', {
                      time: formatDateTime(preOrder.requestedAt) ?? '',
                    })}
                  </p>
                </div>
                {isOpen && (
                  <Button
                    variant='danger'
                    onClick={() => setIsCancelOpen(true)}
                  >
                    {t('cancelPreOrder')}
                  </Button>
                )}
              </div>
            </section>

            <div className='mt-5 flex flex-col gap-3'>
              {preOrder.currentStatus === 'PENDING' &&
                preOrder.approvalDeadline && (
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
                    deadline={preOrder.approvalDeadline}
                    onExpire={reload}
                    hint={t('approvalHint')}
                  />
                )}
              {justPlaced && !notice && (
                <div className='flex items-end gap-2 sm:gap-4'>
                  {!isQuiet && (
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
                    title={t('placed.title')}
                    className='flex-1'
                  >
                    {t('placed.body')}
                  </Alert>
                </div>
              )}
              {preOrder.currentStatus === 'DECLINED' && (
                <Alert tone='warning'>{t('declined')}</Alert>
              )}
              {preOrder.currentStatus === 'EXPIRED' && (
                <Alert tone='warning'>{t('expired')}</Alert>
              )}
              {notice && <Alert tone={notice.tone}>{notice.text}</Alert>}
            </div>

            <div className='mt-8 grid items-start gap-8 lg:grid-cols-3 lg:gap-10'>
              <div className='flex flex-col gap-8 lg:col-span-2'>
                <Section
                  title={t('schedule.title')}
                  description={t('schedule.description', {
                    schedule: describeSchedule(preOrder),
                    start: formatPlainDate(preOrder.startDate),
                    end: formatPlainDate(preOrder.endDate),
                  })}
                >
                  <div className='relative rounded-card bg-card px-5 shadow-rest sm:px-6'>
                    {!isQuiet && (
                      <KienPop
                        size={96}
                        holding={KIEN_CALENDAR}
                        lookAt={{ x: 0.7, y: 0.2 }}
                        className='pointer-events-none absolute -top-20 right-4 hidden w-20 sm:block'
                      />
                    )}
                    <PreOrderCycleList
                      cycles={preOrder.cycles}
                      orderHref={(orderId) => `/orders/${orderId}`}
                      onSkip={isOpen ? setSkipTarget : undefined}
                      skippingId={skippingId}
                      renderMarker={(cycle, isNext) => (
                        <CycleMarker cycle={cycle} isNext={isNext} />
                      )}
                    />
                  </div>
                </Section>

                <Section
                  title={t('items.title', { count: preOrder.items.length })}
                  description={t('items.description')}
                >
                  <ul className='flex flex-col divide-y divide-line rounded-card bg-card px-5 shadow-rest sm:px-6'>
                    {preOrder.items.map((item) => (
                      <OrderItemRow
                        key={item.id}
                        item={item}
                        currency={preOrder.currency}
                        linkToProduct
                        showDecision={preOrder.currentStatus === 'PENDING'}
                      />
                    ))}
                  </ul>
                </Section>

                <Section title={t('history')}>
                  <div className='rounded-card bg-card px-5 py-5 shadow-rest sm:px-6'>
                    <Timeline
                      highlightFirst
                      entries={[...preOrder.statusHistory]
                        .reverse()
                        .map((entry) => ({
                          id: entry.id,
                          title: statusLabel(PRE_ORDER_STATUS[entry.status]),
                          description: entry.note ?? undefined,
                          timestamp: entry.timestamp,
                        }))}
                    />
                  </div>
                </Section>
              </div>

              {/* Tablet: hai thẻ tóm tắt đứng cạnh nhau thay vì hai thẻ dài cả bề ngang */}
              <aside className='flex flex-col gap-5 md:grid md:grid-cols-2 lg:sticky lg:top-28 lg:flex'>
                <dl className='flex flex-col gap-2.5 rounded-card bg-card px-6 py-5 text-body-sm shadow-rest'>
                  <div className='flex justify-between gap-4'>
                    <dt className='text-ink-muted'>{t('summary.perCycle')}</dt>
                    <dd className='text-lead font-bold text-primary-strong tabular-nums'>
                      {formatMoney(preOrder.cycleSubtotal, preOrder.currency)}
                    </dd>
                  </div>
                  <div className='flex justify-between gap-4'>
                    <dt className='text-ink-muted'>{t('summary.nextCycle')}</dt>
                    <dd className='text-ink'>
                      {preOrder.nextCycleAt
                        ? formatDate(preOrder.nextCycleAt)
                        : '—'}
                    </dd>
                  </div>
                  <div className='flex justify-between gap-4'>
                    <dt className='text-ink-muted'>{t('summary.payment')}</dt>
                    <dd className='flex flex-col items-end gap-0.5 text-right'>
                      {preOrder.paymentCard ? (
                        <>
                          <span className='font-mono font-medium text-ink'>
                            {t('summary.paymentCard', {
                              network: preOrder.paymentCard.network ?? '',
                              last4: preOrder.paymentCard.maskedNumber.slice(-4),
                            })}
                          </span>
                          <span className='text-caption text-ink-muted'>
                            {t('summary.paymentValue')}
                          </span>
                        </>
                      ) : (
                        <span className='text-ink-muted'>{t('summary.paymentNone')}</span>
                      )}
                    </dd>
                  </div>
                  {isOpen && (
                    <div className='flex justify-between gap-4'>
                      <dt className='text-ink-muted'>{t('summary.skips')}</dt>
                      <dd className='text-ink tabular-nums'>
                        {t('summary.skipsValue', {
                          left: skipsLeft(preOrder.cycles),
                          max: maxSkippedCycles(preOrder.cycles.length),
                        })}
                      </dd>
                    </div>
                  )}
                </dl>
                <div className='flex flex-col gap-1 rounded-card bg-card px-6 py-5 text-body-sm shadow-rest'>
                  <h2 className='flex items-center gap-2 text-body-sm font-semibold text-primary-deep'>
                    <Icon name='location' className='size-4' />
                    {t('shipTo')}
                  </h2>
                  <p className='mt-1 font-medium text-ink'>
                    {preOrder.shippingAddress.recipientName}
                  </p>
                  <p className='text-ink'>{preOrder.shippingAddress.phone}</p>
                  <p className='text-ink-muted'>
                    {preOrder.shippingAddress.streetAddress},{' '}
                    {preOrder.shippingAddress.ward},{' '}
                    {preOrder.shippingAddress.province}
                  </p>
                  {preOrder.shippingAddress.note && (
                    <p className='mt-1 text-ink-muted'>
                      {t('note', { note: preOrder.shippingAddress.note })}
                    </p>
                  )}
                </div>
              </aside>
            </div>

            <CancelPreOrderModal
              preOrderId={preOrder.id}
              open={isCancelOpen}
              onClose={() => setIsCancelOpen(false)}
              onCancelled={(updated) => {
                setIsCancelOpen(false);
                setData(updated);
                setNotice({ tone: 'success', text: t('notices.cancelled') });
              }}
            />
            <Modal
              open={skipTarget !== null}
              onClose={() => setSkipTarget(null)}
              title={
                skipTarget
                  ? t('skipModal.titleWithNumber', {
                      number: skipTarget.cycleNumber,
                    })
                  : t('skipModal.title')
              }
            >
              <div className='flex flex-col gap-5'>
                <p className='text-body-sm text-ink-muted'>
                  {t('skipModal.body', {
                    date: formatDate(skipTarget?.scheduledAt) ?? '',
                    left: Math.max(0, skipsLeft(preOrder.cycles) - 1),
                  })}
                </p>
                <div className='flex justify-end gap-3'>
                  <Button variant='ghost' onClick={() => setSkipTarget(null)}>
                    {t('skipModal.keep')}
                  </Button>
                  <Button onClick={() => skipTarget && void skip(skipTarget)}>
                    {t('skipModal.confirm')}
                  </Button>
                </div>
              </div>
            </Modal>
          </>
        )}
      </Container>
    </>
  );
}

PreOrderDetailPage.getLayout = function getLayout(page: React.ReactElement) {
  return <AppLayout>{page}</AppLayout>;
};
