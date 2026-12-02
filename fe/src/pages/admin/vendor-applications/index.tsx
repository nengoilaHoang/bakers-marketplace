import Link from 'next/link';

import KeywordSearch from '@/components/admin/KeywordSearch';
import DashboardPage from '@/components/dashboard/DashboardPage';
import { PanelSkeleton } from '@/components/dashboard/Panel';
import AdminLayout from '@/components/layout/AdminLayout';
import {
  APPLICATION_STATUS,
  ApplicationStatusBadge,
  BUSINESS_TYPE_LABELS,
} from '@/components/vendor-applications/ApplicationStatus';
import { ButtonLink } from '@/components/ui/Button';
import EmptyState from '@/components/ui/EmptyState';
import { ErrorState } from '@/components/ui/ErrorState';
import Icon from '@/components/ui/Icon';
import Pagination from '@/components/ui/Pagination';
import Select from '@/components/ui/Select';
import Table, { Td, Th } from '@/components/ui/Table';
import { useApiData } from '@/hooks/useApiData';
import { readEnum, readPage, readString, useUrlFilters } from '@/hooks/useUrlFilters';
import type { NextPageWithLayout } from '@/pages/_app';
import { getAdminVendorApplications, type ApplicationStatus } from '@/services/vendorApplications';
import { formatDateTime } from '@/utils/format';

const STATUSES = Object.keys(APPLICATION_STATUS) as ApplicationStatus[];

// Review Vendor Application: danh sách đơn đăng ký bán hàng, mới nhất trước.
const AdminVendorApplicationsPage: NextPageWithLayout = () => {
  const { query, isReady, update } = useUrlFilters();
  const status = readEnum(query.status, STATUSES);
  const keyword = readString(query.keyword);
  const page = readPage(query.page);

  const { data, isLoading, error, reload } = useApiData(
    (signal) => getAdminVendorApplications({ status, keyword, page }, { signal }),
    `${status}|${keyword}|${page}`,
    isReady,
  );

  return (
    <DashboardPage
      title='Đơn mở tiệm'
      description='Khách hàng gửi đơn đăng ký bán hàng kèm giấy tờ. Duyệt thì tài khoản thành vendor, có thương hiệu và ví; từ chối phải ghi lý do.'
    >
      <div className='flex flex-wrap items-center gap-3'>
        {isReady && (
          <KeywordSearch
            value={keyword ?? ''}
            placeholder='Tìm theo thương hiệu, mã số thuế, người nộp'
            onSearch={(value) => update({ keyword: value })}
          />
        )}
        <Select
          aria-label='Lọc theo trạng thái'
          value={status ?? ''}
          onChange={(event) => update({ status: event.target.value })}
        >
          <option value=''>Tất cả đơn</option>
          {STATUSES.map((item) => (
            <option key={item} value={item}>
              {APPLICATION_STATUS[item].label}
            </option>
          ))}
        </Select>
      </div>

      {isLoading ? (
        <PanelSkeleton className='h-80' />
      ) : error || !data ? (
        <ErrorState title='Không thể tải đơn đăng ký' message={error ?? 'Đã có lỗi xảy ra.'} onRetry={reload} />
      ) : data.data.length === 0 ? (
        <EmptyState icon='store' title={status === 'PENDING' ? 'Không có đơn nào chờ duyệt' : 'Không có đơn nào khớp bộ lọc'} />
      ) : (
        <>
          <Table caption='Danh sách đơn đăng ký bán hàng'>
            <thead>
              <tr>
                <Th>Thương hiệu</Th>
                <Th>Người nộp</Th>
                <Th>Loại hình</Th>
                <Th>Mã số thuế</Th>
                <Th>Gửi lúc</Th>
                <Th>Trạng thái</Th>
                <Th>
                  <span className='sr-only'>Chi tiết</span>
                </Th>
              </tr>
            </thead>
            <tbody>
              {data.data.map((application) => {
                const href = `/admin/vendor-applications/${application.id}`;

                return (
                  <tr key={application.id} className='hover:bg-surface-soft/60'>
                    <Td className='whitespace-nowrap'>
                      <Link href={href} className='font-medium text-ink hover:underline'>
                        {application.brandName}
                      </Link>
                    </Td>
                    <Td className='whitespace-nowrap'>
                      {application.applicant ? (
                        <>
                          <p className='text-ink'>{application.applicant.displayName}</p>
                          <p className='text-ink-muted'>{application.applicant.email}</p>
                        </>
                      ) : (
                        <span className='text-ink-subtle'>Tài khoản đã xoá</span>
                      )}
                    </Td>
                    <Td className='whitespace-nowrap'>{BUSINESS_TYPE_LABELS[application.businessType]}</Td>
                    <Td className='whitespace-nowrap'>{application.taxCode}</Td>
                    <Td className='whitespace-nowrap text-ink-muted'>{formatDateTime(application.createdAt)}</Td>
                    <Td>
                      <ApplicationStatusBadge status={application.status} />
                    </Td>
                    <Td align='right'>
                      <ButtonLink href={href} size='sm' variant={application.status === 'PENDING' ? 'outline' : 'ghost'}>
                        {application.status === 'PENDING' ? 'Duyệt' : 'Chi tiết'}
                        <Icon name='chevron-right' className='size-4' />
                      </ButtonLink>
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

AdminVendorApplicationsPage.getLayout = function getLayout(page: React.ReactElement) {
  return <AdminLayout>{page}</AdminLayout>;
};

export default AdminVendorApplicationsPage;
