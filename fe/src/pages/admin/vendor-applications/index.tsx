import { useTranslations } from 'next-intl';
import Link from 'next/link';

import KeywordSearch from '@/components/admin/KeywordSearch';
import DashboardPage from '@/components/dashboard/DashboardPage';
import { PanelSkeleton } from '@/components/dashboard/Panel';
import AdminLayout from '@/components/layout/AdminLayout';
import { ApplicationStatusBadge } from '@/components/vendor-applications/ApplicationStatus';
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
import { useFormat } from '@/utils/format';

const STATUSES: ApplicationStatus[] = ['PENDING', 'APPROVED', 'DECLINED', 'CANCELLED'];

// Review Vendor Application: danh sách đơn đăng ký bán hàng, mới nhất trước.
const AdminVendorApplicationsPage: NextPageWithLayout = () => {
  const t = useTranslations('admin');
  const { formatDateTime } = useFormat();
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
      title={t('applications.title')}
      description={t('applications.description')}
    >
      <div className='flex flex-wrap items-center gap-3'>
        {isReady && (
          <KeywordSearch
            value={keyword ?? ''}
            placeholder={t('applications.searchPlaceholder')}
            onSearch={(value) => update({ keyword: value })}
          />
        )}
        <Select
          aria-label={t('shared.filterByStatus')}
          value={status ?? ''}
          onChange={(event) => update({ status: event.target.value })}
        >
          <option value=''>{t('applications.allApplications')}</option>
          {STATUSES.map((item) => (
            <option key={item} value={item}>
              {t(`status.application.${item}`)}
            </option>
          ))}
        </Select>
      </div>

      {isLoading ? (
        <PanelSkeleton className='h-80' />
      ) : error || !data ? (
        <ErrorState
          title={t('applications.loadError')}
          message={error ?? t('shared.genericError')}
          onRetry={reload}
        />
      ) : data.data.length === 0 ? (
        <EmptyState icon='store' title={status === 'PENDING' ? t('applications.emptyPending') : t('applications.empty')} />
      ) : (
        <>
          <Table caption={t('applications.caption')}>
            <thead>
              <tr>
                <Th>{t('applications.columns.brand')}</Th>
                <Th>{t('applications.columns.email')}</Th>
                <Th>{t('applications.columns.businessType')}</Th>
                <Th>{t('applications.columns.taxCode')}</Th>
                <Th>{t('applications.columns.sentAt')}</Th>
                <Th>{t('applications.columns.status')}</Th>
                <Th>
                  <span className='sr-only'>{t('shared.details')}</span>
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
                      <p className='text-ink'>{application.email}</p>
                      <p className='text-ink-muted'>
                        {application.signInMethod === 'GOOGLE'
                          ? t('applications.signInGoogle')
                          : t('applications.signInPassword')}
                      </p>
                    </Td>
                    <Td className='whitespace-nowrap'>{t(`status.businessType.${application.businessType}`)}</Td>
                    <Td className='whitespace-nowrap'>{application.taxCode}</Td>
                    <Td className='whitespace-nowrap text-ink-muted'>{formatDateTime(application.createdAt)}</Td>
                    <Td>
                      <ApplicationStatusBadge status={application.status} />
                    </Td>
                    <Td align='right'>
                      <ButtonLink href={href} size='sm' variant={application.status === 'PENDING' ? 'outline' : 'ghost'}>
                        {application.status === 'PENDING' ? t('applications.review') : t('shared.details')}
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
