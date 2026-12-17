import { useTranslations } from 'next-intl';

import AppLayout from '@/components/layout/AppLayout';
import RecipeSearchHero from '@/components/recipe/search/RecipeSearchHero';
import RecipeSearchPanel from '@/components/recipe/search/RecipeSearchPanel';
import Button, { ButtonLink } from '@/components/ui/Button';
import Container from '@/components/ui/Container';
import EmptyState from '@/components/ui/EmptyState';
import { ErrorState } from '@/components/ui/ErrorState';
import PageTitle from '@/components/ui/PageTitle';
import RecipeGrid, { RecipeGridSkeleton } from '@/components/ui/RecipeGrid';
import SectionHeading from '@/components/ui/SectionHeading';
import { useInfiniteRecipes } from '@/hooks/useInfiniteRecipes';
import { useFormat } from '@/utils/format';
import { toRecipeCardData } from '@/utils/recipeCard';

export default function RecipesPage() {
  const t = useTranslations('community.recipeList');
  const tCard = useTranslations('community.recipeCard');
  const format = useFormat();
  const {
    recipes,
    isInitialLoading,
    isLoadingMore,
    error,
    hasMore,
    loadMore,
    retry,
    sentinelRef,
  } = useInfiniteRecipes();

  return (
    <>
      <PageTitle
        title={t('title')}
        description={t('metaDescription')}
      />

      <RecipeSearchHero
        breadcrumb={[{ label: t('home'), href: '/' }, { label: t('title') }]}
        title={t('heroTitle')}
        description={t('heroDescription')}
      >
        <RecipeSearchPanel />
      </RecipeSearchHero>

      <Container as='section' className='py-12 lg:py-16'>
        <SectionHeading title={t('latest')} />
        {!isInitialLoading && recipes.length > 0 && (
          <p className='mt-1 text-caption text-ink-muted' aria-live='polite'>
            {t('loadedCount', { count: recipes.length })}
          </p>
        )}

        <div className='mt-8'>
          {isInitialLoading ? (
            <RecipeGridSkeleton />
          ) : error && recipes.length === 0 ? (
            <ErrorState message={error} onRetry={retry} />
          ) : recipes.length === 0 ? (
            <EmptyState
              title={t('empty.title')}
              description={t('empty.description')}
              action={<ButtonLink href='/recipes/new'>{t('empty.action')}</ButtonLink>}
            />
          ) : (
            <>
              <RecipeGrid
                recipes={recipes.map((recipe) => toRecipeCardData(recipe, tCard, format))}
                savable={false}
              />

              {error && (
                <div className='mt-8'>
                  <ErrorState
                    title={t('loadMoreError')}
                    message={error}
                    onRetry={retry}
                    compact
                  />
                </div>
              )}

              <div
                ref={sentinelRef}
                className='flex min-h-24 items-center justify-center py-6 text-center'
                aria-live='polite'
              >
                {isLoadingMore ? (
                  <p className='flex items-center gap-3 text-body-sm text-ink-muted'>
                    <span
                      aria-hidden
                      className='size-5 rounded-full border-2 border-line border-t-primary motion-safe:animate-spin'
                    />
                    {t('loadingMore')}
                  </p>
                ) : hasMore && !error ? (
                  <Button variant='outline' onClick={() => void loadMore()}>
                    {t('loadMore')}
                  </Button>
                ) : !hasMore ? (
                  <p className='text-body-sm text-ink-muted'>
                    {t('end')}
                  </p>
                ) : null}
              </div>
            </>
          )}
        </div>
      </Container>
    </>
  );
}

RecipesPage.getLayout = function getLayout(page: React.ReactElement) {
  return <AppLayout>{page}</AppLayout>;
};
