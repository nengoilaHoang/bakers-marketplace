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
import { formatDateTime, formatMoney } from '@/utils/format';

const VIEWS = ['all', 'PENDING', 'CREDITED'] as const;
type View = (typeof VIEWS)[number];

const VIEW_LABELS: Record<View, string> = {
  all: 'Tất cả',
  PENDING: 'Đang chờ (đơn đang giao)',
  CREDITED: 'Đã vào số dư',
};

const ENTRY_BADGES: Record<WalletEntryStatus, { label: string; tone: 'info' | 'success' }> = {
  PENDING: { label: 'Đang chờ', tone: 'info' },
  CREDITED: { label: 'Đã vào số dư', tone: 'success' },
};

// View Wallet: số dư của tiệm và các đơn tạo nên số dư (chưa có rút tiền).
const VendorWalletPage: NextPageWithLayout = () => {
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
      title='Ví'
      description='Tiền tiệm nhận từ các đơn hàng, đã trừ 5% hoa hồng sàn. Đơn trả tiền mặt (COD) cũng được tính.'
    >
      {wallet.isLoading ? (
        <PanelSkeleton className='h-24' />
      ) : wallet.error || !wallet.data ? (
        <ErrorState
          title='Không thể tải ví'
          message={wallet.error ?? 'Đã có lỗi xảy ra.'}
          onRetry={wallet.reload}
        />
      ) : (
        <div className='flex flex-col gap-3'>
          <div className='grid gap-4 sm:grid-cols-2'>
            <StatCard
              label='Số dư'
              value={formatMoney(wallet.data.balance, wallet.data.currency)}
              icon='wallet'
              tone='success'
            />
            <StatCard
              label='Đang chờ (đơn đang giao)'
              value={formatMoney(wallet.data.pendingBalance, wallet.data.currency)}
              icon='truck'
              tone='info'
            />
          </div>
          <p className='text-body-sm text-ink-muted'>
            Đơn được duyệt thì tiền phần của tiệm vào mục Đang chờ; giao thành công thì chuyển sang Số dư. Món bị từ
            chối, quá hạn duyệt hoặc đơn bị huỷ không được tính.
            {wallet.data.updatedAt && <> Cập nhật lần cuối: {formatDateTime(wallet.data.updatedAt)}.</>}
          </p>
        </div>
      )}

      <Panel
        title='Lịch sử tiền vào'
        description='Mỗi dòng là phần của tiệm trong một đơn, mới nhất trước.'
        actions={
          <Select
            aria-label='Lọc lịch sử tiền vào'
            value={view}
            onChange={(event) => update({ view: event.target.value, page: undefined })}
          >
            {VIEWS.map((item) => (
              <option key={item} value={item}>
                {VIEW_LABELS[item]}
              </option>
            ))}
          </Select>
        }
      >
        {entries.isLoading ? (
          <PanelSkeleton className='h-60' />
        ) : entries.error || !entries.data ? (
          <ErrorState
            title='Không thể tải lịch sử'
            message={entries.error ?? 'Đã có lỗi xảy ra.'}
            onRetry={entries.reload}
          />
        ) : entries.data.data.length === 0 ? (
          <EmptyState
            icon='wallet'
            title={view === 'all' ? 'Chưa có tiền vào ví' : 'Không có đơn nào ở mục này'}
            description='Tiền sẽ vào ví khi tiệm duyệt đơn của khách.'
          />
        ) : (
          <div className='flex flex-col gap-4'>
            <Table caption='Lịch sử tiền vào ví'>
              <thead>
                <tr>
                  <Th>Đơn</Th>
                  <Th>Trạng thái</Th>
                  <Th align='right'>Tiền hàng</Th>
                  <Th align='right'>Hoa hồng</Th>
                  <Th align='right'>Tiệm nhận</Th>
                  <Th>Thời gian</Th>
                </tr>
              </thead>
              <tbody>
                {entries.data.data.map((entry) => (
                  <tr key={entry.orderId} className='hover:bg-surface-soft/60'>
                    <Td className='whitespace-nowrap'>
                      <Link
                        href={`/vendors/orders/${entry.orderId}`}
                        className='font-medium text-ink hover:underline'
                      >
                        {entry.orderNumber}
                      </Link>
                      <span className='mt-1 flex items-center gap-2 text-ink-muted'>
                        {entry.itemCount} món
                        {entry.fromPreOrder && <Badge tone='neutral'>Định kỳ</Badge>}
                      </span>
                    </Td>
                    <Td>
                      <Badge tone={ENTRY_BADGES[entry.status].tone}>{ENTRY_BADGES[entry.status].label}</Badge>
                    </Td>
                    <Td align='right' className='whitespace-nowrap'>
                      {formatMoney(entry.grossAmount)}
                    </Td>
                    <Td align='right' className='whitespace-nowrap text-ink-muted'>
                      −{formatMoney(entry.commissionAmount)}
                    </Td>
                    <Td align='right' className='whitespace-nowrap font-medium text-ink'>
                      +{formatMoney(entry.netAmount)}
                    </Td>
                    <Td className='whitespace-nowrap text-ink-muted'>
                      {entry.movedAt ? formatDateTime(entry.movedAt) : '—'}
                      <span className='block text-meta'>
                        {entry.status === 'CREDITED' ? 'Giao thành công' : 'Được duyệt'}
                      </span>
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
