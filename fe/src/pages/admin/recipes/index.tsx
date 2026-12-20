import { useTranslations } from 'next-intl';
import Link from 'next/link';

import KeywordSearch from '@/components/admin/KeywordSearch';
import Pagination from '@/components/ui/Pagination';
import { PanelSkeleton } from '@/components/dashboard/Panel';
import DashboardPage from '@/components/dashboard/DashboardPage';
import AdminLayout from '@/components/layout/AdminLayout';
import { ButtonLink } from '@/components/ui/Button';
import EmptyState from '@/components/ui/EmptyState';
import { ErrorState } from '@/components/ui/ErrorState';
import Icon from '@/components/ui/Icon';
import Table, { Td, Th } from '@/components/ui/Table';
import { useApiData } from '@/hooks/useApiData';
import { readPage, readString, useUrlFilters } from '@/hooks/useUrlFilters';
import type { NextPageWithLayout } from '@/pages/_app';
import { getAdminRecipes } from '@/services/admin';
import { useFormat } from '@/utils/format';

const AdminRecipesPage: NextPageWithLayout = () => {
  const t = useTranslations('admin');
  const { formatDate } = useFormat();
  const { query, isReady, update } = useUrlFilters();
  const keyword = readString(query.keyword);
  const page = readPage(query.page);

  const { data, isLoading, error, reload } = useApiData(
    (signal) => getAdminRecipes({ keyword, page }, { signal }),
    `${keyword}|${page}`,
    isReady,
  );

  return (
    <DashboardPage
      title={t('recipes.title')}
      description={t('recipes.description')}
    >
      <div className='flex flex-wrap items-center gap-3'>
        {isReady && (
          <KeywordSearch
            value={keyword ?? ''}
            placeholder={t('recipes.searchPlaceholder')}
            onSearch={(value) => update({ keyword: value })}
          />
        )}
      </div>

      {isLoading ? (
        <PanelSkeleton className='h-80' />
      ) : error || !data ? (
        <ErrorState
          title={t('recipes.loadError')}
          message={error ?? t('shared.genericError')}
          onRetry={reload}
        />
      ) : data.data.length === 0 ? (
        <EmptyState icon='chef-hat' title={t('recipes.empty')} />
      ) : (
        <>
          <Table caption={t('recipes.caption')} stack>
            <thead>
              <tr>
                <Th>{t('recipes.columns.recipe')}</Th>
                <Th>{t('recipes.columns.author')}</Th>
                <Th>{t('recipes.columns.createdAt')}</Th>
                <Th>
                  <span className='sr-only'>{t('shared.details')}</span>
                </Th>
              </tr>
            </thead>
            <tbody>
              {data.data.map((recipe) => (
                <tr key={recipe.id} className='hover:bg-surface-soft/60'>
                  <Td className='max-w-96'>
                    <Link
                      href={`/admin/recipes/${recipe.id}`}
                      className='block font-medium text-ink hover:underline lg:truncate'
                    >
                      {recipe.title}
                    </Link>
                    {recipe.description && (
                      <span className='text-ink-muted max-lg:line-clamp-2 lg:block lg:truncate'>{recipe.description}</span>
                    )}
                  </Td>
                  <Td label={t('recipes.columns.author')} className='whitespace-nowrap'>
                    {recipe.author ? (
                      <Link href={`/admin/users/${recipe.author.id}`} className='hover:underline'>
                        {recipe.author.displayName}
                      </Link>
                    ) : (
                      <span className='text-ink-subtle'>{t('shared.deletedAccount')}</span>
                    )}
                  </Td>
                  <Td label={t('recipes.columns.createdAt')} className='whitespace-nowrap text-ink-muted'>
                    {formatDate(recipe.createdAt)}
                  </Td>
                  <Td align='right'>
                    <div className='max-lg:flex max-lg:justify-end'>
                      <ButtonLink href={`/admin/recipes/${recipe.id}`} variant='ghost' size='sm' className='max-lg:h-10'>
                        {t('recipes.view')}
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

AdminRecipesPage.getLayout = function getLayout(page: React.ReactElement) {
  return <AdminLayout>{page}</AdminLayout>;
};

export default AdminRecipesPage;
