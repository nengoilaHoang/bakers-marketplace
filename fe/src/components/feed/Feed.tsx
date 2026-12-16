import { useTranslations } from 'next-intl';
import { useRouter } from 'next/router';

import Mascot from '@/components/mascot/Mascot';
import PostCard, { PostCardSkeleton } from '@/components/posts/PostCard';
import Button, { ButtonLink } from '@/components/ui/Button';
import Container from '@/components/ui/Container';
import { ErrorState } from '@/components/ui/ErrorState';
import Icon from '@/components/ui/Icon';
import PageTitle from '@/components/ui/PageTitle';
import SearchBar from '@/components/ui/SearchBar';
import {
  getFeedPostElementId,
  useBidirectionalPosts,
} from '@/hooks/useBidirectionalPosts';
import {
  likePost,
  savePost,
  unlikePost,
  unsavePost,
} from '@/services/posts';
import type { Post, PostSearchParams } from '@/types/post';
import { errorMessage } from '@/lib/api';
import useAuth from '@/hooks/user/useAuthContext';

import { KienHopping, KienSleeping, useLocalHour } from './FeedKien';
import { greetingFor } from './greeting';
import KienEmpty from './KienEmpty';
import { KIEN_NOTE } from './kienHoldings';

function readQueryValue(value: string | string[] | undefined): string {
  return typeof value === 'string' ? value : '';
}

// "#tag" → lọc theo tag, còn lại → tìm theo từ khoá.
function parseSearchInput(value: string): PostSearchParams {
  if (value.startsWith('#')) return { tag: value.slice(1).trim() };
  return { q: value };
}

export default function Feed() {
  const t = useTranslations('community.feed');
  const tErrors = useTranslations('community.errors');
  const router = useRouter();
  // Bộ lọc nằm trên URL (/?q=&tag=) để tag ở trang khác có thể dẫn thẳng về bảng tin đã lọc
  const q = readQueryValue(router.query.q);
  const tag = readQueryValue(router.query.tag);
  const searchKey = `${q}\n${tag}`;
  const {
    posts,
    isInitialLoading,
    isLoadingNewer,
    isLoadingOlder,
    initialError,
    newerError,
    olderError,
    hasMoreNewer,
    hasMoreOlder,
    topSentinelRef,
    bottomSentinelRef,
    loadNewer,
    loadOlder,
    retryInitial,
    updatePost,
  } = useBidirectionalPosts({ q, tag, enabled: router.isReady });
  const isSearching = Boolean(q || tag);
  // Lời chào theo buổi (chỉ trình bày): giờ máy người dùng + tên hiển thị.
  const { account } = useAuth();
  const greeting = greetingFor(useLocalHour(), useTranslations('community.feed.greeting'));
  const displayName = account?.displayName.trim() ?? '';

  function applySearch(nextSearch: PostSearchParams) {
    const query: Record<string, string> = {};
    if (nextSearch.q) query.q = nextSearch.q;
    if (nextSearch.tag) query.tag = nextSearch.tag;

    void router.push({ pathname: '/', query }, undefined, { shallow: true });
  }

  async function handleToggleLike(post: Post) {
    try {
      const status = post.isLiked
        ? await unlikePost(post.id)
        : await likePost(post.id);

      updatePost(
        post.id,
        (item) => ({
          ...item,
          isLiked: status.liked,
          likeCount: status.likeCount,
        }),
      );
    } catch (requestError) {
      window.alert(errorMessage(requestError, tErrors('generic')));
    }
  }

  async function handleToggleSave(post: Post) {
    try {
      const status = post.isSaved
        ? await unsavePost(post.id)
        : await savePost(post.id);

      updatePost(
        post.id,
        (item) => ({ ...item, isSaved: status.saved }),
      );
    } catch (requestError) {
      window.alert(errorMessage(requestError, tErrors('generic')));
    }
  }

  return (
    <>
      <PageTitle title={t('title')} />

      {/* Điện thoại / tablet: lời chào + khung diễn đàn ở trên, bài viết bên dưới (một cột).
          Desktop: trải bề ngang trang như trang công thức; bài viết chiếm cột chính,
          lời chào + tìm kiếm + nút viết bài thành cột phải cố định,
          dính khi cuộn, nên lướt xa vẫn tìm và viết bài được (top chừa chỗ cho header dính: lg có thêm
          hàng ô tìm kiếm, từ xl chỉ còn một hàng). */}
      <Container className='pt-6 pb-16 lg:flex lg:items-start lg:gap-8 lg:pt-8 lg:pb-24'>
        <aside className='mx-auto flex max-w-3xl flex-col gap-6 pb-6 lg:sticky lg:top-40 lg:order-last lg:mx-0 lg:w-80 lg:max-w-none lg:shrink-0 lg:pb-0 xl:top-24 xl:w-96'>
          <div className='flex items-center gap-4'>
            <span className='grid size-16 shrink-0 place-items-center rounded-full bg-highlight-soft shadow-rest'>
              <Mascot framing='head' size={52} expression='happy' className='h-auto w-13' />
            </span>
            <div className='min-w-0'>
              <p className='text-lead font-semibold text-primary-deep'>
                {greeting.title}
                {displayName && <>, {displayName}</>}
              </p>
              <p className='text-body-sm text-ink-muted'>{greeting.line}</p>
            </div>
          </div>

          <div className='flex flex-col gap-5 rounded-card bg-card p-5 shadow-rest sm:p-7'>
            <div className='flex flex-col justify-between gap-4 sm:flex-row sm:items-end lg:flex-col lg:items-start'>
              <div>
                <h1 className='font-heading text-h1 font-semibold text-primary-deep'>{t('title')}</h1>
                <p className='mt-1 text-body text-ink-muted'>
                  {t('subtitle')}
                </p>
              </div>
              <ButtonLink href='/posts/new' className='self-start sm:self-auto lg:self-start'>
                {t('newPostButton')}
              </ButtonLink>
            </div>

            <SearchBar
              key={searchKey}
              variant='pill'
              id='feed-search'
              placeholder={t('searchPlaceholder')}
              defaultValue={q || (tag ? `#${tag}` : '')}
              onSearch={(value) => applySearch(parseSearchInput(value))}
            />

            {isSearching && (
              <p className='flex flex-wrap items-center gap-x-3 gap-y-1 text-body-sm text-ink'>
                <span>
                  {t('filtering')} {q && <strong className='font-semibold'>“{q}” </strong>}
                  {tag && <strong className='font-semibold'>#{tag}</strong>}
                </span>
                <button
                  type='button'
                  onClick={() => applySearch({})}
                  className='rounded-control font-medium text-rose-700 underline decoration-accent underline-offset-4 outline-none focus-visible:ring-2 focus-visible:ring-accent'
                >
                  {t('clearFilter')}
                </button>
              </p>
            )}
          </div>
        </aside>

        <div className='mx-auto max-w-3xl lg:mx-0 lg:max-w-none lg:min-w-0 lg:flex-1'>
          {isInitialLoading ? (
            <div role='status' aria-label={t('loading')} className='flex flex-col gap-5'>
              <PostCardSkeleton />
              <PostCardSkeleton />
              <PostCardSkeleton />
            </div>
          ) : initialError ? (
            <ErrorState title={t('loadError')} message={initialError} onRetry={retryInitial} />
          ) : posts.length === 0 ? (
            <KienEmpty
              title={isSearching ? t('empty.searchTitle') : t('empty.title')}
              description={
                isSearching
                  ? t('empty.searchDescription')
                  : t('empty.description')
              }
              line={isSearching ? t('empty.searchKien') : t('empty.kien')}
              kien={
                isSearching
                  ? { pose: 'scratch', prop: 'magnifier', expression: 'surprised' }
                  : { pose: 'wave', expression: 'happy', holding: KIEN_NOTE }
              }
              action={<ButtonLink href='/posts/new'>{t('newPost')}</ButtonLink>}
            />
          ) : (
            <>
              <div
                ref={topSentinelRef}
                className='mb-4 flex min-h-9 flex-col items-center justify-center gap-3 text-center'
                aria-live='polite'
              >
                {isLoadingNewer ? (
                  <p className='flex items-center gap-2 text-body-sm text-ink-muted'>
                    <KienHopping />
                    {t('checkingNewer')}
                  </p>
                ) : newerError ? (
                  <ErrorState
                    title={t('newerError')}
                    message={newerError}
                    onRetry={() => void loadNewer()}
                    compact
                  />
                ) : (
                  <Button variant='outline' size='sm' onClick={() => void loadNewer()}>
                    <Icon name='refresh' className='size-4' />
                    {hasMoreNewer ? t('loadNewer') : t('checkNewer')}
                  </Button>
                )}
              </div>

              <ul className='flex flex-col gap-5'>
                {posts.map((post) => (
                  <li key={post.id} id={getFeedPostElementId(post.id)} className='scroll-mt-24'>
                    <PostCard
                      post={post}
                      onToggleLike={(item) => void handleToggleLike(item)}
                      onToggleSave={(item) => void handleToggleSave(item)}
                    />
                  </li>
                ))}
              </ul>

              <div
                ref={bottomSentinelRef}
                className='mt-10 flex min-h-24 flex-col items-center justify-center gap-3 text-center'
                aria-live='polite'
              >
                {isLoadingOlder ? (
                  <p className='flex items-center gap-2 text-body-sm text-ink-muted'>
                    <KienHopping />
                    {t('loadingOlder')}
                  </p>
                ) : olderError ? (
                  <ErrorState
                    title={t('olderError')}
                    message={olderError}
                    onRetry={() => void loadOlder()}
                    compact
                  />
                ) : hasMoreOlder ? (
                  <Button variant='outline' onClick={() => void loadOlder()}>
                    {t('loadOlder')}
                  </Button>
                ) : (
                  <div className='flex flex-col items-center gap-1'>
                    <KienSleeping />
                    <p className='mt-2 text-body font-medium text-primary-deep'>{t('end.title')}</p>
                    <p className='text-body-sm text-ink-muted'>{t('end.kien')}</p>
                  </div>
                )}
              </div>
            </>
          )}
        </div>
      </Container>
    </>
  );
}
