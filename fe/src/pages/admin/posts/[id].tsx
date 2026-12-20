import { useTranslations } from 'next-intl';
import Link from 'next/link';
import { useRouter } from 'next/router';
import { useState } from 'react';

import ReasonForm from '@/components/dashboard/ReasonForm';
import {
  IngredientList,
  NoteList,
  StepList,
  TagList,
  ToolList,
} from '@/components/admin/RecipeLists';
import ReportTable from '@/components/admin/ReportTable';
import TakedownHistory from '@/components/admin/TakedownHistory';
import { PostStatusBadge } from '@/components/admin/StatusBadges';
import AdminLayout from '@/components/layout/AdminLayout';
import Alert from '@/components/ui/Alert';
import Button from '@/components/ui/Button';
import { ErrorState } from '@/components/ui/ErrorState';
import ApiErrorAlert from '@/components/dashboard/ApiErrorAlert';
import Panel, { PanelSkeleton } from '@/components/dashboard/Panel';
import DashboardPage from '@/components/dashboard/DashboardPage';
import { useApiData } from '@/hooks/useApiData';
import { readString } from '@/hooks/useUrlFilters';
import type { NextPageWithLayout } from '@/pages/_app';
import {
  dismissPostReports,
  getAdminPost,
  removePost,
  restorePost,
  warnUser,
} from '@/services/admin';
import { useFormat } from '@/utils/format';
import { stripRecipeToken } from '@/utils/postContent';

function RecipeSection({ title, children }: { title: string; children: React.ReactNode }) {
  return (
    <section>
      <h3 className='mb-3 text-meta font-semibold text-ink-muted uppercase'>{title}</h3>
      {children}
    </section>
  );
}

const AdminPostDetailPage: NextPageWithLayout = () => {
  const t = useTranslations('admin');
  const { formatDateTime } = useFormat();
  const router = useRouter();
  const id = readString(router.query.id);
  const { data, isLoading, error, reload } = useApiData(
    (signal) => getAdminPost(id!, { signal }).then((response) => response.data),
    id ?? '',
    Boolean(id),
  );
  const [notice, setNotice] = useState<string | null>(null);
  const [actionError, setActionError] = useState<unknown>(null);
  const [isRestoring, setIsRestoring] = useState(false);

  function done(message: string) {
    setActionError(null);
    setNotice(message);
    reload();
  }

  const breadcrumb = [
    { label: t('postDetail.title'), href: '/admin/posts' },
    { label: data?.title ?? t('shared.details') },
  ];

  if (isLoading || !id) {
    return (
      <DashboardPage title={t('postDetail.title')} breadcrumb={breadcrumb}>
        <PanelSkeleton className='h-96' />
      </DashboardPage>
    );
  }

  if (error || !data) {
    return (
      <DashboardPage title={t('postDetail.title')} breadcrumb={breadcrumb}>
        <ErrorState
          title={t('postDetail.loadError')}
          message={error ?? t('shared.genericError')}
          onRetry={reload}
        />
      </DashboardPage>
    );
  }

  const pendingCount = data.reports.filter((report) => report.status === 'PENDING').length;
  const activeRemoval = data.removals.find((removal) => removal.revokedAt === null);

  async function restore() {
    setIsRestoring(true);

    try {
      await restorePost(data!.id);
      done(t('postDetail.restored'));
    } catch (restoreError) {
      setActionError(restoreError);
    } finally {
      setIsRestoring(false);
    }
  }

  return (
    <DashboardPage
      title={data.title}
      heading={
        <span className='flex flex-wrap items-center gap-3'>
          {data.title}
          <PostStatusBadge status={data.status} />
        </span>
      }
      description={
        <>
          {data.author ? (
            <Link href={`/admin/users/${data.author.id}`} className='hover:underline'>
              {data.author.displayName}
            </Link>
          ) : (
            t('shared.deletedAccount')
          )}
          {' · '}
          {formatDateTime(data.createdAt)}
        </>
      }
      breadcrumb={breadcrumb}
    >
      {notice && <Alert tone='success'>{notice}</Alert>}
      {actionError !== null && <ApiErrorAlert error={actionError} />}

      {data.status === 'REMOVED' && (
        <Alert
          tone='warning'
          title={t('postDetail.removedAlert.title')}
          action={
            <Button variant='outline' size='sm' disabled={isRestoring} onClick={() => void restore()}>
              {t('postDetail.removedAlert.restore')}
            </Button>
          }
        >
          {activeRemoval
            ? t('postDetail.removedAlert.detail', {
                name: activeRemoval.issuedBy?.displayName ?? t('shared.adminFallback'),
                time: formatDateTime(activeRemoval.issuedAt) ?? '',
                reason: activeRemoval.reason,
              })
            : t('postDetail.removedAlert.noActiveRemoval')}
        </Alert>
      )}

      <div className='grid grid-cols-1 items-start gap-6 lg:grid-cols-3'>
        <div className='flex flex-col gap-6 lg:col-span-2'>
          <Panel title={t('postDetail.content')}>
            <p className='text-body whitespace-pre-line text-ink'>
              {stripRecipeToken(data.content)}
            </p>
          </Panel>

          {/* Bản snapshot gắn vào bài, không có trong mục Công thức nên không link sang đó */}
          {data.recipe && (
            <Panel
              title={t('postDetail.attachedRecipe', { title: data.recipe.title })}
              description={t('postDetail.attachedRecipeDescription')}
            >
              <div className='flex flex-col gap-6'>
                {(data.recipe.description || data.recipe.portion) && (
                  <div className='flex flex-col gap-1'>
                    {data.recipe.description && (
                      <p className='text-body whitespace-pre-line text-ink'>
                        {data.recipe.description}
                      </p>
                    )}
                    {data.recipe.portion && (
                      <p className='text-body-sm text-ink-muted'>
                        {t('recipe.portion', { portion: data.recipe.portion })}
                      </p>
                    )}
                  </div>
                )}

                {data.recipe.recipeTags.length > 0 && <TagList items={data.recipe.recipeTags} />}

                <div className='grid gap-6 sm:grid-cols-2'>
                  <RecipeSection title={t('recipe.ingredients', { count: data.recipe.recipeIngredients.length })}>
                    <IngredientList items={data.recipe.recipeIngredients} />
                  </RecipeSection>
                  <RecipeSection title={t('recipe.tools', { count: data.recipe.recipeTools.length })}>
                    <ToolList items={data.recipe.recipeTools} />
                  </RecipeSection>
                </div>

                <RecipeSection title={t('recipe.steps', { count: data.recipe.steps.length })}>
                  <StepList items={data.recipe.steps} />
                </RecipeSection>

                {data.recipe.recipeNotes.length > 0 && (
                  <RecipeSection title={t('recipe.notes')}>
                    <NoteList items={data.recipe.recipeNotes} />
                  </RecipeSection>
                )}
              </div>
            </Panel>
          )}

          <Panel
            title={t('postDetail.reportsTitle', { count: data.reports.length })}
            description={
              pendingCount > 0 ? t('shared.pendingReports', { count: pendingCount }) : undefined
            }
          >
            <ReportTable
              reports={data.reports}
              onChanged={() => done(t('shared.reportDismissed'))}
              onError={setActionError}
            />
          </Panel>

          {data.removals.length > 0 && (
            <Panel title={t('postDetail.removalsTitle', { count: data.removals.length })}>
              <TakedownHistory
                items={data.removals}
                issuedLabel={t('postDetail.removalHistory.issued')}
                revokedLabel={t('postDetail.removalHistory.revoked')}
                emptyText={t('postDetail.removalHistory.empty')}
              />
            </Panel>
          )}
        </div>

        <div className='flex flex-col gap-6'>
          {data.status === 'VISIBLE' && (
            <ReasonForm
              title={t('postDetail.removeForm.title')}
              description={t('postDetail.removeForm.description')}
              label={t('postDetail.removeForm.reasonLabel')}
              placeholder={t('postDetail.removeForm.placeholder')}
              submitLabel={t('postDetail.removeForm.submit')}
              variant='danger'
              onSubmit={async (reason) => {
                await removePost(data.id, reason);
                done(t('postDetail.removed'));
              }}
            />
          )}

          {data.author && (
            <ReasonForm
              title={t('postDetail.warnForm.title')}
              description={t('postDetail.warnForm.description', { name: data.author.displayName })}
              label={t('shared.warnForm.reasonLabel')}
              submitLabel={t('shared.warnForm.submit')}
              variant='outline'
              onSubmit={async (reason) => {
                await warnUser(data.author!.id, reason, data.id);
                done(t('shared.warned', { name: data.author!.displayName }));
              }}
            />
          )}

          {pendingCount > 0 && (
            <ReasonForm
              title={t('shared.dismissReports.title')}
              description={t('postDetail.dismissDescription')}
              label={t('shared.dismissReports.noteLabel')}
              required={false}
              submitLabel={t('shared.dismissReports.submit', { count: pendingCount })}
              variant='ghost'
              onSubmit={async (note) => {
                await dismissPostReports(data.id, note || undefined);
                done(t('shared.pendingDismissed'));
              }}
            />
          )}
        </div>
      </div>
    </DashboardPage>
  );
};

AdminPostDetailPage.getLayout = function getLayout(page: React.ReactElement) {
  return <AdminLayout>{page}</AdminLayout>;
};

export default AdminPostDetailPage;
