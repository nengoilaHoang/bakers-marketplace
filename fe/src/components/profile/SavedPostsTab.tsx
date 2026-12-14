import { useTranslations } from 'next-intl';
import { useEffect, useState } from 'react';

import PostCard, { PostCardSkeleton } from '@/components/posts/PostCard';
import KienEmpty from '@/components/feed/KienEmpty';
import { KIEN_BOOKMARK } from '@/components/feed/kienHoldings';
import Alert from '@/components/ui/Alert';
import Button, { ButtonLink } from '@/components/ui/Button';
import { getSavedPosts, unsavePost } from '@/services/posts';
import type { Post, PostCursor } from '@/types/post';
import { errorMessage } from '@/lib/api';

export default function SavedPostsTab() {
  const t = useTranslations('community.savedPosts');
  const tErrors = useTranslations('community.errors');
  const tCommon = useTranslations('common');
  const [posts, setPosts] = useState<Post[]>([]);
  const [cursor, setCursor] = useState<PostCursor | null>(null);
  const [isLoading, setIsLoading] = useState(true);
  const [isLoadingMore, setIsLoadingMore] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    let ignore = false;

    async function loadFirstPage() {
      try {
        const page = await getSavedPosts();

        if (!ignore) {
          setPosts(page.posts);
          setCursor(page.cursor);
        }
      } catch (requestError) {
        if (!ignore) setError(errorMessage(requestError, tErrors('generic')));
      } finally {
        if (!ignore) setIsLoading(false);
      }
    }

    void loadFirstPage();

    return () => {
      ignore = true;
    };
  }, [tErrors]);

  async function handleLoadMore() {
    if (!cursor) return;

    setIsLoadingMore(true);

    try {
      const page = await getSavedPosts({ cursor });
      setPosts((current) => [...current, ...page.posts]);
      setCursor(page.cursor);
    } catch (requestError) {
      window.alert(errorMessage(requestError, tErrors('generic')));
    } finally {
      setIsLoadingMore(false);
    }
  }

  async function handleUnsave(post: Post) {
    try {
      await unsavePost(post.id);
      setPosts((current) => current.filter((item) => item.id !== post.id));
    } catch (requestError) {
      window.alert(errorMessage(requestError, tErrors('generic')));
    }
  }

  if (isLoading) {
    return (
      <div role='status' aria-label={t('loading')} className='flex flex-col gap-5'>
        <PostCardSkeleton />
        <PostCardSkeleton />
      </div>
    );
  }

  if (error) return <Alert tone='danger'>{error}</Alert>;

  if (posts.length === 0) {
    return (
      <KienEmpty
        title={t('empty.title')}
        description={t('empty.description')}
        line={t('empty.kien')}
        kien={{ pose: 'idle', expression: 'smile', holding: KIEN_BOOKMARK }}
        action={<ButtonLink href='/'>{t('empty.action')}</ButtonLink>}
      />
    );
  }

  return (
    <>
      <ul className='flex flex-col gap-5'>
        {posts.map((post) => (
          <li key={post.id}>
            <PostCard post={post} onToggleSave={(item) => void handleUnsave(item)} />
          </li>
        ))}
      </ul>

      {cursor && (
        <div className='mt-8 flex justify-center'>
          <Button variant='outline' onClick={() => void handleLoadMore()} disabled={isLoadingMore}>
            {isLoadingMore ? tCommon('states.loading') : t('loadMore')}
          </Button>
        </div>
      )}
    </>
  );
}
