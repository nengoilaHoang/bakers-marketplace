import { useTranslations } from 'next-intl';
import { useRouter } from 'next/router';
import { useMemo, useState } from 'react';

import AppLayout from '@/components/layout/AppLayout';
import RecipeSearchHero from '@/components/recipe/search/RecipeSearchHero';
import RecipeSearchEmpty from '@/components/recipe/search/RecipeSearchEmpty';
import RecipeSearchPanel from '@/components/recipe/search/RecipeSearchPanel';
import RecipeSearchResultCard from '@/components/recipe/search/RecipeSearchResultCard';
import Container from '@/components/ui/Container';
import { ErrorState } from '@/components/ui/ErrorState';
import PageTitle from '@/components/ui/PageTitle';
import { RecipeGridSkeleton } from '@/components/ui/RecipeGrid';
import SectionHeading from '@/components/ui/SectionHeading';
import Select from '@/components/ui/Select';
import { useRecipeSearch } from '@/hooks/useRecipeSearch';
import type {
  RecipeSearchMatchMode,
  RecipeSearchResult,
} from '@/types/recipe';

type RecipeSearchSort = 'relevance' | 'missing' | 'newest';

function readQueryValue(value: string | string[] | undefined) {
  return typeof value === 'string' ? value : value?.[0] ?? '';
}

function readQueryList(value: string | string[] | undefined) {
  if (Array.isArray(value)) return value;
  return value ? [value] : [];
}

function getMissingCount(result: RecipeSearchResult): number {
  return result.ingredientMatch.missing.length + result.toolMatch.missing.length;
}

function getCreatedAtTime(result: RecipeSearchResult): number {
  const createdAt = result.createdAt
    ? new Date(result.createdAt).getTime()
    : 0;

  return Number.isNaN(createdAt) ? 0 : createdAt;
}

export default function RecipeSearchPage() {
  const t = useTranslations('community.recipeSearch');
  const router = useRouter();
  const [sort, setSort] = useState<RecipeSearchSort>('relevance');
  const queryText = readQueryValue(router.query.q);
  const selectedTools = readQueryList(router.query.tools);
  const selectedIngredients = readQueryList(router.query.ingredients);
  const matchModeValue = readQueryValue(router.query.matchMode);
  const matchMode: RecipeSearchMatchMode =
    matchModeValue === 'partial' || matchModeValue === 'flexible' ? matchModeValue : 'complete';
  const { results, isLoading, error, retry } = useRecipeSearch({
    query: queryText,
    tools: selectedTools,
    ingredients: selectedIngredients,
    matchMode,
    enabled: router.isReady,
  });
  const displayedResults = useMemo(() => {
    const sortedResults = [...results];

    if (sort === 'missing') {
      return sortedResults.sort(
        (first, second) =>
          getMissingCount(first) - getMissingCount(second)
          || second.rankScore - first.rankScore,
      );
    }

    if (sort === 'newest') {
      return sortedResults.sort(
        (first, second) =>
          getCreatedAtTime(second) - getCreatedAtTime(first)
          || second.rankScore - first.rankScore,
      );
    }

    return sortedResults.sort(
      (first, second) => second.rankScore - first.rankScore,
    );
  }, [results, sort]);
  const pageTitle = queryText ? t('resultsFor', { query: queryText }) : t('title');

  return (
    <>
      <PageTitle
        title={pageTitle}
        description={t('metaDescription')}
      />

      <RecipeSearchHero
        breadcrumb={[
          { label: t('breadcrumb.home'), href: '/' },
          { label: t('breadcrumb.recipes'), href: '/recipes' },
          { label: t('title') },
        ]}
        title={t('title')}
        description={
          queryText ? (
            t.rich('descriptionWithQuery', {
              query: queryText,
              strong: (chunks) => <strong className='font-semibold'>{chunks}</strong>,
            })
          ) : (
            t('description')
          )
        }
      >
        <RecipeSearchPanel
          key={router.isReady ? router.asPath : 'search-loading'}
          initialQuery={queryText}
          initialTools={selectedTools}
          initialIngredients={selectedIngredients}
          initialMatchMode={matchMode}
        />
      </RecipeSearchHero>

      <Container as='section' className='py-12 lg:py-16'>
        <div className='flex flex-col justify-between gap-4 sm:flex-row sm:items-end'>
          <div>
            <SectionHeading title={t('forYou')} />
            <p className='mt-1 text-caption text-ink-muted' aria-live='polite'>
              {isLoading
                ? t('searching')
                : error
                  ? t('resultsUnavailable')
                  : t('resultCount', { count: displayedResults.length })}
            </p>
          </div>
          {!isLoading && !error && displayedResults.length > 0 && (
            <div className='flex items-center gap-2 self-start rounded-full bg-card py-1 pr-1 pl-4 shadow-rest sm:self-auto'>
              <label htmlFor='search-sort' className='shrink-0 text-body-sm text-ink-muted'>
                {t('sort.label')}
              </label>
              <Select
                id='search-sort'
                tone='plain'
                wrapperClassName='w-52'
                value={sort}
                onChange={(event) => setSort(event.target.value as RecipeSearchSort)}
              >
                <option value='relevance'>{t('sort.relevance')}</option>
                <option value='missing'>{t('sort.missing')}</option>
                <option value='newest'>{t('sort.newest')}</option>
              </Select>
            </div>
          )}
        </div>

        <div className='mt-8'>
          {isLoading ? (
            <RecipeGridSkeleton columns={3} count={3} />
          ) : error ? (
            <ErrorState
              title={t('loadError')}
              message={error}
              onRetry={retry}
            />
          ) : displayedResults.length === 0 ? (
            <RecipeSearchEmpty
              title={t('empty.title')}
              description={t('empty.description')}
            />
          ) : (
            <ul className='grid gap-x-6 gap-y-8 md:grid-cols-2 lg:grid-cols-3 lg:gap-x-7 lg:gap-y-10'>
              {displayedResults.map((result) => (
                <li key={result.id}>
                  <RecipeSearchResultCard result={result} />
                </li>
              ))}
            </ul>
          )}
        </div>
      </Container>
    </>
  );
}

RecipeSearchPage.getLayout = function getLayout(page: React.ReactElement) {
  return <AppLayout>{page}</AppLayout>;
};
