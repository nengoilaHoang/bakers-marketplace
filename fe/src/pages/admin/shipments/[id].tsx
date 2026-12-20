import { useTranslations } from 'next-intl';
import { useRouter } from 'next/router';
import { useId, useState, type FormEvent } from 'react';

import ApiErrorAlert from '@/components/dashboard/ApiErrorAlert';
import DashboardPage from '@/components/dashboard/DashboardPage';
import Panel, { PanelSkeleton } from '@/components/dashboard/Panel';
import AdminLayout from '@/components/layout/AdminLayout';
import OrderItemRow from '@/components/orders/OrderItemRow';
import { OrderStatusBadge, useShipmentStatusLabel } from '@/components/orders/OrderStatus';
import ShipmentStepper from '@/components/orders/ShipmentStepper';
import Timeline from '@/components/orders/Timeline';
import Alert from '@/components/ui/Alert';
import Button from '@/components/ui/Button';
import { ErrorState } from '@/components/ui/ErrorState';
import Field from '@/components/ui/Field';
import Input, { Textarea } from '@/components/ui/Input';
import { useApiData } from '@/hooks/useApiData';
import { readString } from '@/hooks/useUrlFilters';
import { ApiError } from '@/lib/api';
import type { NextPageWithLayout } from '@/pages/_app';
import { advanceShipment, getAdminShipment } from '@/services/admin';
import type { AdminShipmentDetail, ShipmentAdvance } from '@/types/order';
import { useFormat } from '@/utils/format';

type T = ReturnType<typeof useTranslations<'admin.shipmentDetail'>>;

function getAdvanceError(error: unknown, t: T): unknown {
  if (error instanceof ApiError && error.code === 'STEP_CHANGED') {
    return new Error(t('errors.stepChanged'));
  }
  if (error instanceof ApiError && error.code === 'ALREADY_DELIVERED') {
    return new Error(t('errors.alreadyDelivered'));
  }
  return error;
}

type NextStepFormProps = Readonly<{
  shipment: AdminShipmentDetail;
  onAdvanced: (updated: AdminShipmentDetail) => void;
  onStale: () => void;
}>;

// Form ghi bước giao hàng kế tiếp: bước tự lấy theo thứ tự, admin sửa địa điểm và mô tả gợi ý sẵn.
function NextStepForm({ shipment, onAdvanced, onStale }: NextStepFormProps) {
  const t = useTranslations('admin.shipmentDetail');
  const shipmentStatusLabel = useShipmentStatusLabel();
  const locationId = useId();
  const descriptionId = useId();
  const next = shipment.nextStep!;
  const [form, setForm] = useState<ShipmentAdvance>(next);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [error, setError] = useState<unknown>(null);
  const isLastStep = next.status === 'DELIVERED';

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setIsSubmitting(true);
    setError(null);

    try {
      const { data } = await advanceShipment(shipment.shipment.id, {
        status: next.status,
        locationName: form.locationName.trim(),
        description: form.description.trim(),
      });
      onAdvanced(data);
    } catch (submitError) {
      setError(getAdvanceError(submitError, t));
      if (submitError instanceof ApiError && submitError.status === 409) onStale();
    } finally {
      setIsSubmitting(false);
    }
  }

  const canSubmit = form.locationName.trim() !== '' && form.description.trim() !== '';

  return (
    <Panel
      title={t('nextStep.title')}
      description={isLastStep ? t('nextStep.lastStepHint') : t('nextStep.hint')}
      onSubmit={(event) => void handleSubmit(event)}
    >
      <div className='flex flex-col gap-4'>
        <p className='text-body-sm text-ink-muted'>
          {t.rich('nextStep.moveTo', {
            status: shipmentStatusLabel(next.status),
            strong: (chunks) => <span className='font-semibold text-ink'>{chunks}</span>,
          })}
        </p>
        <Field label={t('nextStep.location')} htmlFor={locationId} required size='sm'>
          <Input
            id={locationId}
            value={form.locationName}
            maxLength={255}
            required
            placeholder={t('nextStep.locationPlaceholder')}
            onChange={(event) => setForm((current) => ({ ...current, locationName: event.target.value }))}
          />
        </Field>
        <Field label={t('nextStep.description')} htmlFor={descriptionId} required size='sm'>
          <Textarea
            id={descriptionId}
            rows={3}
            value={form.description}
            maxLength={500}
            required
            placeholder={t('nextStep.descriptionPlaceholder')}
            onChange={(event) => setForm((current) => ({ ...current, description: event.target.value }))}
          />
        </Field>
        {error !== null && <ApiErrorAlert error={error} />}
        <Button type='submit' block disabled={isSubmitting || !canSubmit}>
          {isSubmitting
            ? t('nextStep.submitting')
            : t('nextStep.submit', { status: shipmentStatusLabel(next.status) })}
        </Button>
      </div>
    </Panel>
  );
}

// Chi tiết một vận đơn: thanh tiến trình, các mốc đã ghi, món giao, địa chỉ và form ghi bước kế tiếp.
const AdminShipmentDetailPage: NextPageWithLayout = () => {
  const t = useTranslations('admin');
  const shipmentStatusLabel = useShipmentStatusLabel();
  const { formatDateTime, formatMoney } = useFormat();
  const router = useRouter();
  const id = readString(router.query.id);
  const { data, isLoading, error, reload, setData } = useApiData(
    (signal) => getAdminShipment(id!, { signal }).then((response) => response.data),
    id ?? '',
    Boolean(id),
  );
  const [notice, setNotice] = useState<string | null>(null);

  const breadcrumb = [
    { label: t('shipments.title'), href: '/admin/shipments' },
    { label: data ? t('shipmentDetail.orderTitle', { number: data.orderNumber }) : t('shared.details') },
  ];

  if (!id || isLoading) {
    return (
      <DashboardPage title={t('shipmentDetail.title')} breadcrumb={breadcrumb}>
        <PanelSkeleton className='h-80' />
      </DashboardPage>
    );
  }

  if (error || !data) {
    return (
      <DashboardPage title={t('shipmentDetail.title')} breadcrumb={breadcrumb}>
        <ErrorState
          title={t('shipmentDetail.loadError')}
          message={error ?? t('shared.genericError')}
          onRetry={reload}
        />
      </DashboardPage>
    );
  }

  const { shipment } = data;
  const deliveredItems = data.items.filter((item) => item.status === 'APPROVED');
  const isDelivered = shipment.currentStatus === 'DELIVERED';

  return (
    <DashboardPage
      title={t('shipmentDetail.orderTitle', { number: data.orderNumber })}
      heading={
        <span className='flex flex-wrap items-center gap-3'>
          {t('shipmentDetail.heading', { number: data.orderNumber })}
          <OrderStatusBadge status={data.currentStatus} />
        </span>
      }
      description={t('shipmentDetail.description', {
        carrier: shipment.carrier,
        tracking: shipment.trackingNumber ?? '—',
      })}
      breadcrumb={breadcrumb}
    >
      {notice && <Alert tone='success'>{notice}</Alert>}

      <Panel title={t('shipmentDetail.progress.title')}>
        <ShipmentStepper currentStatus={shipment.currentStatus} events={shipment.events} />
        <p className='mt-6 border-t border-line pt-4 text-body-sm text-ink-muted'>
          {t.rich(isDelivered ? 'shipmentDetail.progress.deliveredAt' : 'shipmentDetail.progress.estimated', {
            time: shipment.estimatedDelivery ? (formatDateTime(shipment.estimatedDelivery) ?? '') : '—',
            strong: (chunks) => <span className='font-medium text-ink'>{chunks}</span>,
          })}
        </p>
      </Panel>

      <div className='grid grid-cols-1 items-start gap-6 lg:grid-cols-3'>
        <div className='flex flex-col gap-6 lg:col-span-2'>
          <Panel title={t('shipmentDetail.events.title')} description={t('shipmentDetail.events.description')}>
            <Timeline
              highlightFirst
              entries={shipment.events.map((event) => ({
                id: event.id,
                title: shipmentStatusLabel(event.status),
                description: [event.description, event.locationName].filter(Boolean).join(' · '),
                timestamp: event.timestamp,
              }))}
            />
          </Panel>

          <Panel title={t('shipmentDetail.itemsTitle', { count: deliveredItems.length })}>
            <ul className='flex flex-col divide-y divide-line'>
              {deliveredItems.map((item) => (
                <OrderItemRow key={item.id} item={item} currency={data.currency} />
              ))}
            </ul>
            <p className='mt-4 flex justify-between border-t border-line pt-4 text-body-sm'>
              <span className='text-ink-muted'>{t('shipmentDetail.orderTotal')}</span>
              <span className='font-semibold text-ink'>{formatMoney(data.totalAmount, data.currency)}</span>
            </p>
          </Panel>
        </div>

        <div className='flex flex-col gap-6'>
          {data.nextStep ? (
            <NextStepForm
              // Sang bước mới thì form tạo lại, điền gợi ý của bước đó
              key={data.nextStep.status}
              shipment={data}
              onStale={reload}
              onAdvanced={(updated) => {
                setData(updated);
                setNotice(
                  updated.shipment.currentStatus === 'DELIVERED'
                    ? t('shipmentDetail.notices.delivered')
                    : t('shipmentDetail.notices.advanced', {
                        status: shipmentStatusLabel(updated.shipment.currentStatus),
                      }),
                );
              }}
            />
          ) : (
            <Alert tone='success'>{t('shipmentDetail.completed')}</Alert>
          )}

          <Panel title={t('shipmentDetail.shipTo')}>
            <div className='flex flex-col gap-1 text-body-sm'>
              <p className='font-medium text-ink'>{data.shippingAddress.recipientName}</p>
              <p className='text-ink'>{data.shippingAddress.phone}</p>
              <p className='text-ink-muted'>
                {data.shippingAddress.streetAddress}, {data.shippingAddress.ward}, {data.shippingAddress.province}
              </p>
              {data.shippingAddress.note && (
                <p className='mt-1 font-light text-ink-muted'>{t('shipmentDetail.note', { note: data.shippingAddress.note })}</p>
              )}
              <p className='mt-2 text-ink-muted'>
                {t('shipmentDetail.orderedBy', { name: data.customer?.displayName ?? t('shared.deletedAccount') })}
              </p>
            </div>
          </Panel>
        </div>
      </div>
    </DashboardPage>
  );
};

AdminShipmentDetailPage.getLayout = function getLayout(page: React.ReactElement) {
  return <AdminLayout>{page}</AdminLayout>;
};

export default AdminShipmentDetailPage;
