import { useTranslations } from 'next-intl';
import Link from 'next/link';

import { PendingCount } from '@/components/admin/StatusBadges';
import AdminLayout from '@/components/layout/AdminLayout';
import { ButtonLink } from '@/components/ui/Button';
import { ErrorState } from '@/components/ui/ErrorState';
import Icon from '@/components/ui/Icon';
import Panel, { PanelSkeleton } from '@/components/dashboard/Panel';
import StatCard from '@/components/dashboard/StatCard';
import DashboardPage from '@/components/dashboard/DashboardPage';
import { useApiData } from '@/hooks/useApiData';
import type { NextPageWithLayout } from '@/pages/_app';
import { getAdminPosts, getAdminUsers } from '@/services/admin';

// Số dòng hiển thị ở mỗi danh sách rút gọn.
const PREVIEW_SIZE = 5;

async function loadOverview(signal: AbortSignal) {
  const [reportedPosts, reportedUsers, bannedUsers] = await Promise.all([
    getAdminPosts({ reported: true, status: 'VISIBLE', pageSize: PREVIEW_SIZE }, { signal }),
    getAdminUsers({ reported: true, pageSize: 1 }, { signal }),
    getAdminUsers({ status: 'BANNED', pageSize: 1 }, { signal }),
  ]);

  return { reportedPosts, reportedUsers, bannedUsers };
}

const AdminHomePage: NextPageWithLayout = () => {
  const t = useTranslations('admin');
  const { data, isLoading, error, reload } = useApiData(loadOverview, 'overview');

  return (
    <DashboardPage
      title={t('overview.title')}
      description={t('overview.description')}
    >
      {isLoading ? (
        <>
          <div className='grid gap-4 sm:grid-cols-3'>
            <PanelSkeleton className='h-20' />
            <PanelSkeleton className='h-20' />
            <PanelSkeleton className='h-20' />
          </div>
          <PanelSkeleton className='h-64' />
        </>
      ) : error || !data ? (
        <ErrorState
          title={t('overview.loadError')}
          message={error ?? t('shared.genericError')}
          onRetry={reload}
        />
      ) : (
        <>
          <div className='grid gap-4 sm:grid-cols-3'>
            <StatCard
              label={t('overview.stats.reportedPosts')}
              value={data.reportedPosts.pagination.total}
              icon='flag'
              tone={data.reportedPosts.pagination.total > 0 ? 'warning' : 'default'}
              href='/admin/posts?view=reported'
            />
            <StatCard
              label={t('overview.stats.reportedUsers')}
              value={data.reportedUsers.pagination.total}
              icon='users'
              tone={data.reportedUsers.pagination.total > 0 ? 'warning' : 'default'}
              href='/admin/users?reported=true'
            />
            <StatCard
              label={t('overview.stats.bannedUsers')}
              value={data.bannedUsers.pagination.total}
              icon='circle-alert'
              tone='danger'
              href='/admin/users?status=BANNED'
            />
          </div>

          <Panel
            title={t('overview.topReported')}
            actions={
              <ButtonLink href='/admin/posts?view=reported' variant='ghost' size='sm'>
                {t('overview.viewAll')}
                <Icon name='chevron-right' className='size-4' />
              </ButtonLink>
            }
          >
            {data.reportedPosts.data.length === 0 ? (
              <p className='text-body-sm text-ink-muted'>{t('overview.noPending')}</p>
            ) : (
              <ul className='flex flex-col divide-y divide-line'>
                {data.reportedPosts.data.map((post) => (
                  <li key={post.id} className='flex items-center justify-between gap-3 py-3'>
                    <div className='min-w-0'>
                      <Link
                        href={`/admin/posts/${post.id}`}
                        className='font-medium text-ink hover:underline max-sm:line-clamp-2 sm:block sm:truncate'
                      >
                        {post.title}
                      </Link>
                      <p className='text-body-sm text-ink-muted'>
                        {post.author?.displayName ?? t('shared.deletedAccount')}
                      </p>
                    </div>
                    <PendingCount count={post.pendingReportCount} />
                  </li>
                ))}
              </ul>
            )}
          </Panel>
        </>
      )}
    </DashboardPage>
  );
};

AdminHomePage.getLayout = function getLayout(page: React.ReactElement) {
  return <AdminLayout>{page}</AdminLayout>;
};

export default AdminHomePage;
