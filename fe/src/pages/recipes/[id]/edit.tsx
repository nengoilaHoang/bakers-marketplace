import { useTranslations } from 'next-intl';
import { useRouter } from 'next/router';

import AppLayout from '@/components/layout/AppLayout';
import Alert from '@/components/ui/Alert';
import RecipeForm from '@/components/recipe/RecipeForm';
import Breadcrumb from '@/components/ui/Breadcrumb';
import { ButtonLink } from '@/components/ui/Button';
import Container from '@/components/ui/Container';
import EmptyState from '@/components/ui/EmptyState';
import { ErrorState } from '@/components/ui/ErrorState';
import PageTitle from '@/components/ui/PageTitle';
import { useRecipeDetail } from '@/hooks/useRecipeDetail';
import useAuth from '@/hooks/user/useAuthContext';
import { updateRecipe } from '@/services/recipes';

export default function EditRecipePage() {
  const t = useTranslations('community.recipePage');
  const tCommon = useTranslations('common');
  const router = useRouter();
  const id = typeof router.query.id === 'string' ? router.query.id : undefined;
  const { account, isAuthenticating } = useAuth();
  const { recipe, error, isLoading, isNotFound, retry } = useRecipeDetail(
    id,
    router.isReady && !isAuthenticating,
    account?.id,
  );
  const detailHref = id ? `/recipes/${encodeURIComponent(id)}` : '/recipes';

  return (
    <>
      <PageTitle title={recipe ? t('editTitleWithName', { title: recipe.title }) : t('editTitle')} />

      <Container size='narrow' className='pt-6 pb-20'>
        <Breadcrumb
          className='-ml-2'
          items={[
            { label: t('breadcrumb.recipes'), href: '/recipes' },
            { label: recipe?.title ?? t('breadcrumb.detail'), href: detailHref },
            { label: t('breadcrumb.edit') },
          ]}
        />
        <h1 className='mt-5 font-heading text-h1 font-semibold text-primary-deep'>
          {t('editTitle')}
        </h1>
        <p className='mt-2 text-body text-ink-muted'>
          {t('editSubtitle')}
        </p>

        <div className='mt-8'>
          {isLoading ? (
            <div
              role='status'
              aria-label={t('loading')}
              className='h-96 rounded-card bg-card shadow-rest motion-safe:animate-pulse'
            />
          ) : isNotFound ? (
            <EmptyState
              icon='search'
              title={t('notFound.title')}
              action={<ButtonLink href='/recipes'>{t('notFound.action')}</ButtonLink>}
            />
          ) : error ? (
            <ErrorState title={t('loadError')} message={error} onRetry={retry} />
          ) : recipe && recipe.userId !== account?.id ? (
            <Alert tone='warning'>{t('authorOnly')}</Alert>
          ) : recipe ? (
            <RecipeForm
              key={recipe.id}
              initialRecipe={recipe}
              submitLabel={tCommon('actions.saveChanges')}
              cancelHref={detailHref}
              onSubmit={async (values) => {
                await updateRecipe(recipe.id, values);
                await router.replace(`/recipes/${encodeURIComponent(recipe.id)}`);
              }}
            />
          ) : null}
        </div>
      </Container>
    </>
  );
}

EditRecipePage.getLayout = function getLayout(page: React.ReactElement) {
  return <AppLayout>{page}</AppLayout>;
};
