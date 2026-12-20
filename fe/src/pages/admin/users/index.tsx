import { useTranslations } from 'next-intl';
import Link from 'next/link';

import KeywordSearch from '@/components/admin/KeywordSearch';
import Pagination from '@/components/ui/Pagination';
import {
  PendingCount,
  USER_ROLES,
  USER_STATUS,
  UserStatusBadge,
} from '@/components/admin/StatusBadges';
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
import { getAdminUsers } from '@/services/admin';
import type { UserStatus } from '@/types/user';
import { useFormat } from '@/utils/format';

const ROLES = USER_ROLES;
const STATUSES = Object.keys(USER_STATUS) as UserStatus[];

const AdminUsersPage: NextPageWithLayout = () => {
  const t = useTranslations('admin');
  const { formatDate } = useFormat();
  const { query, isReady, update } = useUrlFilters();
  const role = readEnum(query.role, ROLES);
  const status = readEnum(query.status, STATUSES);
  const reported = query.reported === 'true' ? true : undefined;
  const keyword = readString(query.keyword);
  const page = readPage(query.page);

  const { data, isLoading, error, reload } = useApiData(
    (signal) => getAdminUsers({ role, status, reported, keyword, page }, { signal }),
    `${role}|${status}|${reported}|${keyword}|${page}`,
    isReady,
  );

  return (
    <DashboardPage
      title={t('users.title')}
      description={t('users.description')}
    >
      <div className='grid grid-cols-1 gap-3 sm:grid-cols-2 lg:flex lg:flex-wrap lg:items-center'>
        {isReady && (
          <KeywordSearch
            value={keyword ?? ''}
            placeholder={t('users.searchPlaceholder')}
            onSearch={(value) => update({ keyword: value })}
          />
        )}
        <Select
          aria-label={t('users.filterReported')}
          value={reported ? 'true' : ''}
          onChange={(event) => update({ reported: event.target.value })}
        >
          <option value=''>{t('users.allAccounts')}</option>
          <option value='true'>{t('users.reportedOnly')}</option>
        </Select>
        <Select
          aria-label={t('users.filterRole')}
          value={role ?? ''}
          onChange={(event) => update({ role: event.target.value })}
        >
          <option value=''>{t('users.allRoles')}</option>
          {ROLES.map((item) => (
            <option key={item} value={item}>
              {t(`status.role.${item}`)}
            </option>
          ))}
        </Select>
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
          title={t('users.loadError')}
          message={error ?? t('shared.genericError')}
          onRetry={reload}
        />
      ) : data.data.length === 0 ? (
        <EmptyState icon='users' title={t('users.empty')} />
      ) : (
        <>
          <Table caption={t('users.caption')} stack>
            <thead>
              <tr>
                <Th>{t('users.columns.account')}</Th>
                <Th>{t('users.columns.role')}</Th>
                <Th>{t('users.columns.status')}</Th>
                <Th>{t('users.columns.reports')}</Th>
                <Th align='right'>{t('users.columns.warnings')}</Th>
                <Th>{t('users.columns.createdAt')}</Th>
                <Th>
                  <span className='sr-only'>{t('shared.details')}</span>
                </Th>
              </tr>
            </thead>
            <tbody>
              {data.data.map((user) => (
                <tr key={user.id} className='hover:bg-surface-soft/60'>
                  <Td>
                    <Link
                      href={`/admin/users/${user.id}`}
                      className='font-medium text-ink hover:underline'
                    >
                      {user.displayName}
                    </Link>
                    <span className='block text-ink-muted max-lg:break-words'>{user.email}</span>
                  </Td>
                  <Td label={t('users.columns.role')} className='whitespace-nowrap'>{t(`status.role.${user.role}`)}</Td>
                  <Td label={t('users.columns.status')}>
                    <UserStatusBadge status={user.status} />
                  </Td>
                  <Td label={t('users.columns.reports')} className='whitespace-nowrap'>
                    <PendingCount count={user.pendingReportCount} />
                  </Td>
                  <Td label={t('users.columns.warnings')} align='right'>{user.warningCount}</Td>
                  <Td label={t('users.columns.createdAt')} className='whitespace-nowrap text-ink-muted'>
                    {formatDate(user.createdAt)}
                  </Td>
                  <Td align='right'>
                    <div className='max-lg:flex max-lg:justify-end'>
                      <ButtonLink href={`/admin/users/${user.id}`} variant='ghost' size='sm' className='max-lg:h-10'>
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

AdminUsersPage.getLayout = function getLayout(page: React.ReactElement) {
  return <AdminLayout>{page}</AdminLayout>;
};

export default AdminUsersPage;
