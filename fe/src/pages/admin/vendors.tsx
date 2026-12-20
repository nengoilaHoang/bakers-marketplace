import { useTranslations } from 'next-intl';
import Link from 'next/link';

import KeywordSearch from '@/components/admin/KeywordSearch';
import Pagination from '@/components/ui/Pagination';
import { USER_STATUS, UserStatusBadge } from '@/components/admin/StatusBadges';
import AdminLayout from '@/components/layout/AdminLayout';
import { ButtonLink } from '@/components/ui/Button';
import EmptyState from '@/components/ui/EmptyState';
import { ErrorState } from '@/components/ui/ErrorState';
import Icon from '@/components/ui/Icon';
import Select from '@/components/ui/Select';
import Table, { Td, Th } from '@/components/ui/Table';
import { PanelSkeleton } from '@/components/dashboard/Panel';
import DashboardPage from '@/components/dashboard/DashboardPage';
import { useApiData } from '@/hooks/useApiData';
import { readEnum, readPage, readString, useUrlFilters } from '@/hooks/useUrlFilters';
import type { NextPageWithLayout } from '@/pages/_app';
import { getAdminVendors } from '@/services/admin';
import type { UserStatus } from '@/types/user';
import { useFormat } from '@/utils/format';

const STATUSES = Object.keys(USER_STATUS) as UserStatus[];

const AdminVendorsPage: NextPageWithLayout = () => {
  const t = useTranslations('admin');
  const { formatDate } = useFormat();
  const { query, isReady, update } = useUrlFilters();
  const status = readEnum(query.status, STATUSES);
  const keyword = readString(query.keyword);
  const page = readPage(query.page);

  const { data, isLoading, error, reload } = useApiData(
    (signal) => getAdminVendors({ status, keyword, page }, { signal }),
    `${status}|${keyword}|${page}`,
    isReady,
  );

  return (
    <DashboardPage
      title={t('vendors.title')}
      description={t('vendors.description')}
    >
      <div className='grid grid-cols-1 gap-3 sm:grid-cols-2 lg:flex lg:flex-wrap lg:items-center'>
        {isReady && (
          <KeywordSearch
            value={keyword ?? ''}
            placeholder={t('vendors.searchPlaceholder')}
            onSearch={(value) => update({ keyword: value })}
          />
        )}
        <Select
          aria-label={t('shared.filterByStatus')}
          value={status ?? ''}
          onChange={(event) => update({ status: event.target.value })}
        >
          <option value=''>{t('shared.allStatuses')}</option>
          {STATUSES.map((item) => (
            <option key={item} value={item}>
              {t(`status.user.${item}`)}
            </option>
          ))}
        </Select>
      </div>

      {isLoading ? (
        <PanelSkeleton className='h-80' />
      ) : error || !data ? (
        <ErrorState
          title={t('vendors.loadError')}
          message={error ?? t('shared.genericError')}
          onRetry={reload}
        />
      ) : data.data.length === 0 ? (
        <EmptyState icon='cart' title={t('vendors.empty')} />
      ) : (
        <>
          <Table caption={t('vendors.caption')} stack>
            <thead>
              <tr>
                <Th>{t('vendors.columns.vendor')}</Th>
                <Th>{t('vendors.columns.brand')}</Th>
                <Th>{t('vendors.columns.taxCode')}</Th>
                <Th>{t('vendors.columns.status')}</Th>
                <Th>{t('vendors.columns.approvedAt')}</Th>
                <Th>
                  <span className='sr-only'>{t('shared.details')}</span>
                </Th>
              </tr>
            </thead>
            <tbody>
              {data.data.map((vendor) => (
                <tr key={vendor.id} className='hover:bg-surface-soft/60'>
                  <Td>
                    <Link
                      href={`/admin/users/${vendor.id}`}
                      className='font-medium text-ink hover:underline'
                    >
                      {vendor.displayName}
                    </Link>
                    <span className='block text-ink-muted max-lg:break-words'>{vendor.email}</span>
                  </Td>
                  <Td label={t('vendors.columns.brand')}>{vendor.brandName ?? <span className='text-ink-subtle'>—</span>}</Td>
                  <Td label={t('vendors.columns.taxCode')} className='whitespace-nowrap'>{vendor.taxCode}</Td>
                  <Td label={t('vendors.columns.status')}>
                    <UserStatusBadge status={vendor.status} />
                  </Td>
                  <Td label={t('vendors.columns.approvedAt')} className='whitespace-nowrap text-ink-muted'>
                    {formatDate(vendor.registeredAt) ?? '—'}
                  </Td>
                  <Td align='right'>
                    <div className='max-lg:flex max-lg:justify-end'>
                      <ButtonLink href={`/admin/users/${vendor.id}`} variant='ghost' size='sm' className='max-lg:h-10'>
                        {t('shared.details')}
                        <Icon name='chevron-right' className='size-4' />
                      </ButtonLink>
                    </div>
                  </Td>
                </tr>
              ))}
            </tbody>
          </Table>
          <Pagination
            pagination={data.pagination}
            onPageChange={(next) => update({ page: next })}
          />
        </>
      )}
    </DashboardPage>
  );
};

AdminVendorsPage.getLayout = function getLayout(page: React.ReactElement) {
  return <AdminLayout>{page}</AdminLayout>;
};

export default AdminVendorsPage;
