import { useTranslations } from 'next-intl';
import Link from 'next/link';

import KeywordSearch from '@/components/admin/KeywordSearch';
import Pagination from '@/components/ui/Pagination';
import { PendingCount, PostStatusBadge } from '@/components/admin/StatusBadges';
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
import { getAdminPosts } from '@/services/admin';
import type { AdminPostQuery } from '@/types/admin';
import { useFormat } from '@/utils/format';

const VIEWS = ['reported', 'all', 'removed'] as const;
type View = (typeof VIEWS)[number];

const VIEW_QUERIES: Record<View, AdminPostQuery> = {
  reported: { reported: true, status: 'VISIBLE' },
  all: {},
  removed: { status: 'REMOVED' },
};

const AdminPostsPage: NextPageWithLayout = () => {
  const t = useTranslations('admin');
  const { formatDate } = useFormat();
  const { query, isReady, update } = useUrlFilters();
  const view = readEnum(query.view, VIEWS) ?? 'all';
  const keyword = readString(query.keyword);
  const page = readPage(query.page);

  const { data, isLoading, error, reload } = useApiData(
    (signal) => getAdminPosts({ ...VIEW_QUERIES[view], keyword, page }, { signal }),
    `${view}|${keyword}|${page}`,
    isReady,
  );

  return (
    <DashboardPage
      title={t('posts.title')}
      description={t('posts.description')}
    >
      <div className='grid grid-cols-1 gap-3 sm:grid-cols-2 lg:flex lg:flex-wrap lg:items-center'>
        {isReady && (
          <KeywordSearch
            value={keyword ?? ''}
            placeholder={t('posts.searchPlaceholder')}
            onSearch={(value) => update({ keyword: value })}
          />
        )}
        <Select
          aria-label={t('posts.filterLabel')}
          value={view}
          onChange={(event) => update({ view: event.target.value })}
        >
          {VIEWS.map((item) => (
            <option key={item} value={item}>
              {t(`posts.views.${item}`)}
            </option>
          ))}
        </Select>
      </div>

      {isLoading ? (
        <PanelSkeleton className='h-80' />
      ) : error || !data ? (
        <ErrorState
          title={t('posts.loadError')}
          message={error ?? t('shared.genericError')}
          onRetry={reload}
        />
      ) : data.data.length === 0 ? (
        <EmptyState icon='message' title={t(`posts.empty.${view}`)} />
      ) : (
        <>
          <Table caption={t('posts.caption')} stack>
            <thead>
              <tr>
                <Th>{t('posts.columns.post')}</Th>
                <Th>{t('posts.columns.author')}</Th>
                <Th>{t('posts.columns.status')}</Th>
                <Th>{t('posts.columns.reports')}</Th>
                <Th>{t('posts.columns.createdAt')}</Th>
                <Th>
                  <span className='sr-only'>{t('shared.details')}</span>
                </Th>
              </tr>
            </thead>
            <tbody>
              {data.data.map((post) => (
                <tr key={post.id} className='hover:bg-surface-soft/60'>
                  <Td className='lg:max-w-80'>
                    <Link
                      href={`/admin/posts/${post.id}`}
                      className='block font-medium text-ink hover:underline lg:truncate'
                    >
                      {post.title}
                    </Link>
                  </Td>
                  <Td label={t('posts.columns.author')} className='whitespace-nowrap'>
                    {post.author ? (
                      <Link href={`/admin/users/${post.author.id}`} className='hover:underline'>
                        {post.author.displayName}
                      </Link>
                    ) : (
                      <span className='text-ink-subtle'>{t('shared.deletedAccount')}</span>
                    )}
                  </Td>
                  <Td label={t('posts.columns.status')}>
                    <PostStatusBadge status={post.status} />
                  </Td>
                  <Td label={t('posts.columns.reports')} className='whitespace-nowrap'>
                    <div>
                      <PendingCount count={post.pendingReportCount} />
                      {post.reportCount > post.pendingReportCount && (
                        <span className='ml-2 text-ink-muted'>
                          {t('posts.reportTotal', { count: post.reportCount })}
                        </span>
                      )}
                    </div>
                  </Td>
                  <Td label={t('posts.columns.createdAt')} className='whitespace-nowrap text-ink-muted'>
                    {formatDate(post.createdAt)}
                  </Td>
                  <Td align='right'>
                    <div className='max-lg:flex max-lg:justify-end'>
                      <ButtonLink href={`/admin/posts/${post.id}`} variant='ghost' size='sm' className='max-lg:h-10'>
                        {t('posts.review')}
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

AdminPostsPage.getLayout = function getLayout(page: React.ReactElement) {
  return <AdminLayout>{page}</AdminLayout>;
};

export default AdminPostsPage;
