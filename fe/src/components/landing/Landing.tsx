import { useTranslations } from 'next-intl';

import PostCard, { PostCardSkeleton } from '@/components/posts/PostCard';
import { ButtonLink } from '@/components/ui/Button';
import Container from '@/components/ui/Container';
import EmptyState from '@/components/ui/EmptyState';
import { ErrorState } from '@/components/ui/ErrorState';
import PageTitle from '@/components/ui/PageTitle';
import RecipeGrid, { RecipeGridSkeleton } from '@/components/ui/RecipeGrid';
import { useLatestPosts } from '@/hooks/useLatestPosts';
import { useLatestRecipes } from '@/hooks/useLatestRecipes';
import { useFormat } from '@/utils/format';
import { toRecipeCardData } from '@/utils/recipeCard';

import HomeHeading from './HomeHeading';
import LandingHero from './LandingHero';
import PeekKien from './PeekKien';
import TopicSection from './TopicSection';

// Trang chủ cho khách (hướng B): hero có Kiến, chủ đề, công thức mới, bài viết diễn đàn, lời mời đăng ký.
export default function Landing() {
  const t = useTranslations('shop.landing');
  const tRecipeCard = useTranslations('community.recipeCard');
  const format = useFormat();
  const { recipes, isLoading, error, retry } = useLatestRecipes(8);
  const latestPosts = useLatestPosts(3);

  return (
    <>
      <PageTitle
        title={t('pageTitle')}
        description={t('pageDescription')}
      />

      <LandingHero />

      <TopicSection />

      <Container as='section' className='pt-20 pb-20 lg:pt-24'>
        <HomeHeading
          title={t('latest.title')}
          actionHref='/recipes'
          aside={<PeekKien className='-mb-1 hidden w-16 sm:block' size={64} />}
        />
        <div className='mt-6'>
          {isLoading ? (
            <RecipeGridSkeleton />
          ) : error ? (
            <ErrorState title={t('latest.error')} message={error} onRetry={retry} />
          ) : recipes.length === 0 ? (
            <EmptyState title={t('latest.empty')} />
          ) : (
            <RecipeGrid recipes={recipes.map((recipe) => toRecipeCardData(recipe, tRecipeCard, format))} savable={false} />
          )}
        </div>
      </Container>

      <section
        id='featured-posts'
        className='scallop-edge scallop-edge-top scroll-mt-8 bg-sage-100 py-14 [--scallop-color:var(--color-sage-100)] lg:py-16'
      >
        <Container>
          <HomeHeading
            title={t('forum.title')}
            description={t('forum.description')}
            actionHref='/authen/login?next=%2F'
            actionLabel={t('forum.action')}
          />
          <div className='mt-8'>
            {latestPosts.isLoading ? (
              <div role='status' aria-label={t('forum.loading')} className='grid gap-5 lg:grid-cols-3'>
                <PostCardSkeleton />
                <PostCardSkeleton />
              </div>
            ) : latestPosts.hasError || latestPosts.posts.length === 0 ? (
              <EmptyState icon='message' title={t('forum.empty')} className='bg-card' />
            ) : (
              <ul className='grid gap-5 lg:grid-cols-3'>
                {latestPosts.posts.map((post) => (
                  <li key={post.id}>
                    <PostCard post={post} />
                  </li>
                ))}
              </ul>
            )}
          </div>
        </Container>
      </section>

      <section className='pt-20 pb-6 lg:pt-28'>
        <Container size='narrow'>
          <div className='relative flex flex-col items-center gap-6 overflow-hidden rounded-card bg-highlight-soft px-6 pt-10 pb-0 text-center shadow-rest sm:flex-row sm:items-end sm:gap-10 sm:px-12 sm:pt-12 sm:text-left'>
            <div className='flex flex-col items-center gap-5 sm:items-start sm:pb-12'>
              <p className='max-w-sm font-heading text-h1 font-bold text-balance text-primary-deep'>
                {t('cta.title')}
              </p>
              <ButtonLink href='/authen/register' size='lg'>
                {t('cta.action')}
              </ButtonLink>
            </div>
            <PeekKien
              className='w-48 shrink-0 pr-8 sm:ml-auto sm:w-56'
              size={192}
              kien={{ pose: 'idle', prop: 'whisk-bowl', expression: 'happy' }}
            />
          </div>
        </Container>
      </section>
    </>
  );
}
