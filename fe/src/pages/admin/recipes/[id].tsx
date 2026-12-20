import { useTranslations } from 'next-intl';
import Link from 'next/link';
import { useRouter } from 'next/router';

import {
  IngredientList,
  NoteList,
  StepList,
  TagList,
  ToolList,
} from '@/components/admin/RecipeLists';
import DashboardPage from '@/components/dashboard/DashboardPage';
import Panel, { PanelSkeleton } from '@/components/dashboard/Panel';
import AdminLayout from '@/components/layout/AdminLayout';
import { ButtonLink } from '@/components/ui/Button';
import { ErrorState } from '@/components/ui/ErrorState';
import Icon from '@/components/ui/Icon';
import { useApiData } from '@/hooks/useApiData';
import { readString } from '@/hooks/useUrlFilters';
import type { NextPageWithLayout } from '@/pages/_app';
import { getAdminRecipe } from '@/services/admin';
import { useFormat } from '@/utils/format';

// Admin chỉ xem công thức và người tạo, không sửa hay xoá.
const AdminRecipeDetailPage: NextPageWithLayout = () => {
  const t = useTranslations('admin');
  const { formatDateTime } = useFormat();
  const router = useRouter();
  const id = readString(router.query.id);
  const { data, isLoading, error, reload } = useApiData(
    (signal) => getAdminRecipe(id!, { signal }).then((response) => response.data),
    id ?? '',
    Boolean(id),
  );

  const breadcrumb = [
    { label: t('recipeDetail.title'), href: '/admin/recipes' },
    { label: data?.title ?? t('shared.details') },
  ];

  if (isLoading || !id) {
    return (
      <DashboardPage title={t('recipeDetail.title')} breadcrumb={breadcrumb}>
        <PanelSkeleton className='h-96' />
      </DashboardPage>
    );
  }

  if (error || !data) {
    return (
      <DashboardPage title={t('recipeDetail.title')} breadcrumb={breadcrumb}>
        <ErrorState
          title={t('recipeDetail.loadError')}
          message={error ?? t('shared.genericError')}
          onRetry={reload}
        />
      </DashboardPage>
    );
  }

  return (
    <DashboardPage
      title={data.title}
      description={t('recipeDetail.description', {
        created: formatDateTime(data.createdAt) ?? '',
        updated: formatDateTime(data.updatedAt) ?? '',
      })}
      breadcrumb={breadcrumb}
      actions={
        <ButtonLink href={`/recipes/${data.id}`} variant='outline' size='sm'>
          {t('recipeDetail.viewPublic')}
          <Icon name='arrow-right' className='size-4' />
        </ButtonLink>
      }
    >
      <div className='grid grid-cols-1 items-start gap-6 lg:grid-cols-3'>
        <div className='flex flex-col gap-6 lg:col-span-2'>
          <Panel
            title={t('recipeDetail.intro')}
            description={data.portion ? t('recipe.portion', { portion: data.portion }) : undefined}
          >
            <p className='text-body whitespace-pre-line text-ink'>
              {data.description || <span className='text-ink-muted'>{t('recipeDetail.noDescription')}</span>}
            </p>
            {data.recipeTags.length > 0 && (
              <div className='mt-4'>
                <TagList items={data.recipeTags} />
              </div>
            )}
          </Panel>

          <div className='grid gap-6 sm:grid-cols-2'>
            <Panel title={t('recipe.ingredients', { count: data.recipeIngredients.length })}>
              <IngredientList items={data.recipeIngredients} />
            </Panel>

            <Panel title={t('recipe.tools', { count: data.recipeTools.length })}>
              <ToolList items={data.recipeTools} />
            </Panel>
          </div>

          <Panel title={t('recipe.steps', { count: data.steps.length })}>
            <StepList items={data.steps} />
          </Panel>

          {data.recipeNotes.length > 0 && (
            <Panel title={t('recipe.notes')}>
              <NoteList items={data.recipeNotes} />
            </Panel>
          )}
        </div>

        <Panel title={t('recipeDetail.author')}>
          {data.author ? (
            <div className='flex flex-col items-start gap-3'>
              <Link
                href={`/admin/users/${data.author.id}`}
                className='font-medium text-ink hover:underline'
              >
                {data.author.displayName}
              </Link>
              <ButtonLink href={`/admin/users/${data.author.id}`} variant='outline' size='sm'>
                {t('recipeDetail.viewAccount')}
                <Icon name='chevron-right' className='size-4' />
              </ButtonLink>
            </div>
          ) : (
            <p className='text-body-sm text-ink-muted'>{t('recipeDetail.authorDeleted')}</p>
          )}
        </Panel>
      </div>
    </DashboardPage>
  );
};

AdminRecipeDetailPage.getLayout = function getLayout(page: React.ReactElement) {
  return <AdminLayout>{page}</AdminLayout>;
};

export default AdminRecipeDetailPage;
