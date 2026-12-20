import { useTranslations } from 'next-intl';
import Link from 'next/link';

import DashboardPage from '@/components/dashboard/DashboardPage';
import { PanelSkeleton } from '@/components/dashboard/Panel';
import AdminLayout from '@/components/layout/AdminLayout';
import { SHIPMENT_STEPS, useShipmentStatusLabel } from '@/components/orders/OrderStatus';
import Badge from '@/components/ui/Badge';
import { ButtonLink } from '@/components/ui/Button';
import EmptyState from '@/components/ui/EmptyState';
import { ErrorState } from '@/components/ui/ErrorState';
import Icon from '@/components/ui/Icon';
import Pagination from '@/components/ui/Pagination';
import Select from '@/components/ui/Select';
import Table, { Td, Th } from '@/components/ui/Table';
import { useApiData } from '@/hooks/useApiData';
import { readEnum, readPage, useUrlFilters } from '@/hooks/useUrlFilters';
import type { NextPageWithLayout } from '@/pages/_app';
import { getAdminShipments } from '@/services/admin';
import type { AdminShipmentView } from '@/types/order';
import { useFormat } from '@/utils/format';

const VIEWS: AdminShipmentView[] = ['all', 'active', 'delivered'];

// Vận đơn do hệ thống tạo khi đơn được các tiệm duyệt xong. Mở một vận đơn để ghi bước giao hàng tiếp theo.
const AdminShipmentsPage: NextPageWithLayout = () => {
  const t = useTranslations('admin');
  const shipmentStatusLabel = useShipmentStatusLabel();
  const { formatDateTime, formatMoney } = useFormat();
  const { query, isReady, update } = useUrlFilters();
  const view = readEnum(query.view, VIEWS) ?? 'all';
  const page = readPage(query.page);

  const { data, isLoading, error, reload } = useApiData(
    (signal) => getAdminShipments({ view, page }, { signal }),
    `${view}|${page}`,
    isReady,
  );

  return (
    <DashboardPage
      title={t('shipments.title')}
      description={t('shipments.description')}
    >
      <div className='grid grid-cols-1 gap-3 sm:grid-cols-2 lg:flex lg:flex-wrap lg:items-center'>
        <Select
          aria-label={t('shipments.filterLabel')}
          value={view}
          onChange={(event) => update({ view: event.target.value })}
        >
          {VIEWS.map((item) => (
            <option key={item} value={item}>
              {t(`shipments.views.${item}`)}
            </option>
          ))}
        </Select>
      </div>

      {isLoading ? (
        <PanelSkeleton className='h-80' />
      ) : error || !data ? (
        <ErrorState
          title={t('shipments.loadError')}
          message={error ?? t('shared.genericError')}
          onRetry={reload}
        />
      ) : data.data.length === 0 ? (
        <EmptyState icon='truck' title={view === 'active' ? t('shipments.emptyActive') : t('shipments.empty')} />
      ) : (
        <>
          <Table caption={t('shipments.caption')} stack>
            <thead>
              <tr>
                <Th>{t('shipments.columns.order')}</Th>
                <Th>{t('shipments.columns.customer')}</Th>
                <Th>{t('shipments.columns.shipment')}</Th>
                <Th>{t('shipments.columns.currentStep')}</Th>
                <Th>
                  <span className='sr-only'>{t('shipments.columns.update')}</span>
                </Th>
              </tr>
            </thead>
            <tbody>
              {data.data.map((shipment) => {
                const href = `/admin/shipments/${shipment.id}`;
                const step = SHIPMENT_STEPS.indexOf(shipment.currentStatus) + 1;

                return (
                  <tr key={shipment.id} className='hover:bg-surface-soft/60'>
                    <Td className='whitespace-nowrap'>
                      <Link href={href} className='font-medium text-ink hover:underline'>
                        {shipment.orderNumber}
                      </Link>
                      <p className='text-ink-muted'>
                        {t('shipments.itemsAndTotal', {
                          count: shipment.itemCount,
                          total: formatMoney(shipment.totalAmount, shipment.currency),
                        })}
                      </p>
                    </Td>
                    <Td label={t('shipments.columns.customer')} className='whitespace-nowrap'>
                      {shipment.customer?.displayName ?? <span className='text-ink-subtle'>{t('shared.deletedAccount')}</span>}
                    </Td>
                    <Td label={t('shipments.columns.shipment')} className='lg:whitespace-nowrap'>
                      <div>
                        <p className='text-ink'>{shipment.carrier}</p>
                        <p className='text-ink-muted'>{shipment.trackingNumber ?? '—'}</p>
                      </div>
                    </Td>
                    <Td label={t('shipments.columns.currentStep')} className='lg:whitespace-nowrap'>
                      <div>
                        <Badge tone={shipment.currentStatus === 'DELIVERED' ? 'success' : 'info'}>
                          {shipmentStatusLabel(shipment.currentStatus)}
                        </Badge>
                        <p className='mt-1 text-ink-muted'>
                          {t('shipments.stepProgress', {
                            step,
                            total: SHIPMENT_STEPS.length,
                            time: formatDateTime(shipment.updatedAt) ?? '',
                          })}
                        </p>
                      </div>
                    </Td>
                    <Td align='right' className='whitespace-nowrap'>
                      <div className='max-lg:flex max-lg:justify-end'>
                        <ButtonLink href={href} size='sm' variant={shipment.currentStatus === 'DELIVERED' ? 'ghost' : 'outline'} className='max-lg:h-10'>
                          {shipment.currentStatus === 'DELIVERED' ? t('shared.details') : t('shipments.update')}
                          <Icon name='chevron-right' className='size-4' />
                        </ButtonLink>
                      </div>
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

AdminShipmentsPage.getLayout = function getLayout(page: React.ReactElement) {
  return <AdminLayout>{page}</AdminLayout>;
};

export default AdminShipmentsPage;
