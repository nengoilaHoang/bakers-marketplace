import { useTranslations } from 'next-intl';
import Link from 'next/link';

import DashboardPage from '@/components/dashboard/DashboardPage';
import Panel, { PanelSkeleton } from '@/components/dashboard/Panel';
import StatCard from '@/components/dashboard/StatCard';
import VendorLayout from '@/components/layout/VendorLayout';
import VendorScope from '@/components/layout/VendorScope';
import Badge from '@/components/ui/Badge';
import EmptyState from '@/components/ui/EmptyState';
import { ErrorState } from '@/components/ui/ErrorState';
import Pagination from '@/components/ui/Pagination';
import Select from '@/components/ui/Select';
import Table, { Td, Th } from '@/components/ui/Table';
import { useApiData } from '@/hooks/useApiData';
import { readEnum, readPage, useUrlFilters } from '@/hooks/useUrlFilters';
import type { NextPageWithLayout } from '@/pages/_app';
import { getVendorWallet, getVendorWalletEntries, type WalletEntryStatus } from '@/services/wallet';
import { useFormat } from '@/utils/format';

const VIEWS = ['all', 'PENDING', 'CREDITED'] as const;

// Nhãn bộ lọc: vendor.wallet.views.<bộ lọc>; nhãn trạng thái: vendor.wallet.entryStatus.<trạng thái>
const ENTRY_TONES: Record<WalletEntryStatus, 'info' | 'success'> = {
  PENDING: 'info',
  CREDITED: 'success',
};

// View Wallet: số dư của tiệm và các đơn tạo nên số dư (chưa có rút tiền).
const VendorWalletPage: NextPageWithLayout = () => {
  const t = useTranslations('vendor.wallet');
  const { formatDateTime, formatMoney } = useFormat();
  const { query, isReady, update } = useUrlFilters();
  const view = readEnum(query.view, VIEWS) ?? 'all';
  const page = readPage(query.page);

  const wallet = useApiData((signal) => getVendorWallet({ signal }), 'wallet');
  const entries = useApiData(
    (signal) => getVendorWalletEntries({ status: view === 'all' ? undefined : view, page }, { signal }),
    `${view}|${page}`,
    isReady,
  );

  return (
    <DashboardPage
      title={t('title')}
      description={t('description')}
    >
      {wallet.isLoading ? (
        <PanelSkeleton className='h-24' />
      ) : wallet.error || !wallet.data ? (
        <ErrorState
          title={t('loadError')}
          message={wallet.error ?? t('genericError')}
          onRetry={wallet.reload}
        />
      ) : (
        <div className='flex flex-col gap-3'>
          <div className='grid gap-4 sm:grid-cols-2'>
            <StatCard
              label={t('balance')}
              value={formatMoney(wallet.data.balance, wallet.data.currency)}
              icon='wallet'
              tone='success'
            />
            <StatCard
              label={t('pending')}
              value={formatMoney(wallet.data.pendingBalance, wallet.data.currency)}
              icon='truck'
              tone='info'
            />
          </div>
          <p className='text-body-sm text-ink-muted'>
            {t('explainer')}
            {wallet.data.updatedAt && (
              <> {t('updatedAt', { time: formatDateTime(wallet.data.updatedAt) ?? '' })}</>
            )}
          </p>
        </div>
      )}

      <Panel
        title={t('history.title')}
        description={t('history.description')}
        actions={
          <Select
            data-tour='wallet-filter'
            aria-label={t('history.filter')}
            value={view}
            onChange={(event) => update({ view: event.target.value, page: undefined })}
          >
            {VIEWS.map((item) => (
              <option key={item} value={item}>
                {t(`views.${item}`)}
              </option>
            ))}
          </Select>
        }
      >
        {entries.isLoading ? (
          <PanelSkeleton className='h-60' />
        ) : entries.error || !entries.data ? (
          <ErrorState
            title={t('history.loadError')}
            message={entries.error ?? t('genericError')}
            onRetry={entries.reload}
          />
        ) : entries.data.data.length === 0 ? (
          <EmptyState
            icon='wallet'
            title={view === 'all' ? t('history.empty') : t('history.emptyFiltered')}
            description={t('history.emptyDescription')}
          />
        ) : (
          <div className='flex flex-col gap-4'>
            <Table caption={t('history.caption')} stack>
              <thead>
                <tr>
                  <Th>{t('history.columns.order')}</Th>
                  <Th>{t('history.columns.status')}</Th>
                  <Th align='right'>{t('history.columns.gross')}</Th>
                  <Th align='right'>{t('history.columns.commission')}</Th>
                  <Th align='right'>{t('history.columns.net')}</Th>
                  <Th>{t('history.columns.time')}</Th>
                </tr>
              </thead>
              <tbody>
                {entries.data.data.map((entry) => (
                  <tr key={entry.orderId} className='hover:bg-surface-soft/60'>
                    <Td className='whitespace-nowrap'>
                      <Link
                        href={`/vendors/orders/${entry.orderId}`}
                        className='font-medium text-ink hover:underline max-lg:text-body max-lg:font-semibold'
                      >
                        {entry.orderNumber}
                      </Link>
                      <span className='mt-1 flex items-center gap-2 text-ink-muted'>
                        {t('history.items', { count: entry.itemCount })}
                        {entry.fromPreOrder && <Badge tone='neutral'>{t('history.recurring')}</Badge>}
                      </span>
                    </Td>
                    <Td label={t('history.columns.status')}>
                      <Badge tone={ENTRY_TONES[entry.status]}>{t(`entryStatus.${entry.status}`)}</Badge>
                    </Td>
                    <Td label={t('history.columns.gross')} align='right' className='whitespace-nowrap'>
                      {formatMoney(entry.grossAmount)}
                    </Td>
                    <Td label={t('history.columns.commission')} align='right' className='whitespace-nowrap text-ink-muted'>
                      −{formatMoney(entry.commissionAmount)}
                    </Td>
                    <Td label={t('history.columns.net')} align='right' className='whitespace-nowrap font-medium text-ink'>
                      +{formatMoney(entry.netAmount)}
                    </Td>
                    <Td label={t('history.columns.time')} className='whitespace-nowrap text-ink-muted'>
                      <div>
                        {entry.movedAt ? formatDateTime(entry.movedAt) : '—'}
                        <span className='block text-meta'>
                          {entry.status === 'CREDITED' ? t('history.delivered') : t('history.approved')}
                        </span>
                      </div>
                    </Td>
                  </tr>
                ))}
              </tbody>
            </Table>
            <Pagination pagination={entries.data.pagination} onPageChange={(next) => update({ page: next })} />
          </div>
        )}
      </Panel>
    </DashboardPage>
  );
};

VendorWalletPage.getLayout = function getLayout(page: React.ReactElement) {
  return (
    <VendorScope>
      <VendorLayout>{page}</VendorLayout>
    </VendorScope>
  );
};

export default VendorWalletPage;
