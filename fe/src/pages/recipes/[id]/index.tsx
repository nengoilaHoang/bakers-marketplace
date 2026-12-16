import { useTranslations } from 'next-intl';
import { useRouter } from 'next/router';
import { useState } from 'react';

import AppLayout from '@/components/layout/AppLayout';
import RecipeDetailSkeleton from '@/components/recipe/detail/RecipeDetailSkeleton';
import RecipeDetailView from '@/components/recipe/detail/RecipeDetailView';
import Alert from '@/components/ui/Alert';
import Breadcrumb from '@/components/ui/Breadcrumb';
import Button, { ButtonLink } from '@/components/ui/Button';
import Container from '@/components/ui/Container';
import EmptyState from '@/components/ui/EmptyState';
import { ErrorState } from '@/components/ui/ErrorState';
import Icon from '@/components/ui/Icon';
import PageTitle from '@/components/ui/PageTitle';
import { useRecipeDetail } from '@/hooks/useRecipeDetail';
import useAuth from '@/hooks/user/useAuthContext';
import { deleteRecipe } from '@/services/recipes';

export default function RecipeDetailPage() {
  const t = useTranslations('community.recipePage');
  const tCommon = useTranslations('common');
  const router = useRouter();
  const id = typeof router.query.id === 'string' ? router.query.id : undefined;
  const { account, isAuthenticating } = useAuth();
  const { recipe, error, isLoading, isNotFound, retry } = useRecipeDetail(id, router.isReady && !isAuthenticating, account?.id);
  const [isDeleting, setIsDeleting] = useState(false);
  const [deleteError, setDeleteError] = useState<string | null>(null);

  const isOwner = Boolean(recipe?.userId && recipe.userId === account?.id);

  async function handleDelete() {
    if (!recipe || !window.confirm(t('confirmDelete', { title: recipe.title }))) {
      return;
    }

    setDeleteError(null);
    setIsDeleting(true);

    try {
      await deleteRecipe(recipe.id);
      await router.replace('/me?tab=recipes');
    } catch (requestError) {
      setDeleteError(
        requestError instanceof Error
          ? requestError.message
          : t('deleteError'),
      );
      setIsDeleting(false);
    }
  }

  return (
    <>
      <PageTitle
        title={recipe?.title ?? t('detailTitle')}
        description={recipe?.description || t('metaDescription')}
      />

      {/* Trải bề ngang trang như trang danh sách công thức */}
      <Container className='pt-5 pb-20'>
        <Breadcrumb
          className='-ml-2'
          items={[
            { label: t('breadcrumb.home'), href: '/' },
            { label: t('breadcrumb.recipes'), href: '/recipes' },
            { label: recipe?.title ?? t('breadcrumb.detail') },
          ]}
        />

        {deleteError && (
          <Alert tone='danger' className='mt-4'>
            {deleteError}
          </Alert>
        )}

        {isLoading ? (
          <RecipeDetailSkeleton />
        ) : isNotFound ? (
          <EmptyState
            icon='search'
            className='mt-8'
            title={t('notFound.title')}
            description={t('notFound.description')}
            action={<ButtonLink href='/recipes'>{t('notFound.action')}</ButtonLink>}
          />
        ) : error ? (
          <div className='mt-8'>
            <ErrorState title={t('loadError')} message={error} onRetry={retry} />
          </div>
        ) : recipe ? (
          <RecipeDetailView
            recipe={recipe}
            actions={
              isOwner && (
                <>
                  <ButtonLink
                    href={`/recipes/${encodeURIComponent(recipe.id)}/edit`}
                    variant='outline'
                  >
                    <Icon name='edit' className='size-5' />
                    {tCommon('actions.edit')}
                  </ButtonLink>
                  <Button
                    variant='outline'
                    onClick={() => void handleDelete()}
                    disabled={isDeleting}
                  >
                    <Icon name='trash' className='size-5' />
                    {isDeleting ? t('deleting') : t('delete')}
                  </Button>
                </>
              )
            }
          />
        ) : null}
      </Container>
    </>
  );
}

RecipeDetailPage.getLayout = function getLayout(page: React.ReactElement) {
  return <AppLayout>{page}</AppLayout>;
};
