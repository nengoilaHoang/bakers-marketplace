import { useTranslations } from 'next-intl';
import Link from 'next/link';
import { useEffect, useState } from 'react';

import KienEmpty from '@/components/feed/KienEmpty';
import { KIEN_NOTE } from '@/components/feed/kienHoldings';
import Alert from '@/components/ui/Alert';
import Button, { ButtonLink } from '@/components/ui/Button';
import Icon from '@/components/ui/Icon';
import { deletePost, getMyPosts, getUserPosts } from '@/services/posts';
import type { Post, PostCursor } from '@/types/post';
import { useFormat } from '@/utils/format';
import { errorMessage } from '@/lib/api';

export default function UserPostsTab({
  userId,
}: Readonly<{ userId?: string }>) {
  const t = useTranslations('community.userPosts');
  const tPost = useTranslations('community.post');
  const tErrors = useTranslations('community.errors');
  const tCommon = useTranslations('common');
  const { formatDate } = useFormat();
  const [posts, setPosts] = useState<Post[]>([]);
  const [cursor, setCursor] = useState<PostCursor | null>(null);
  const [isLoading, setIsLoading] = useState(true);
  const [isLoadingMore, setIsLoadingMore] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    let ignore = false;

    async function loadFirstPage() {
      try {
        const page = userId ? await getUserPosts(userId) : await getMyPosts();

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
  }, [userId, tErrors]);

  async function handleLoadMore() {
    if (!cursor) return;

    setIsLoadingMore(true);

    try {
      const page = userId
        ? await getUserPosts(userId, { cursor })
        : await getMyPosts({ cursor });
      setPosts((current) => [...current, ...page.posts]);
      setCursor(page.cursor);
    } catch (requestError) {
      window.alert(errorMessage(requestError, tErrors('generic')));
    } finally {
      setIsLoadingMore(false);
    }
  }

  async function handleDelete(post: Post) {
    if (!window.confirm(t('confirmDelete', { title: post.title }))) return;

    try {
      await deletePost(post.id);
      setPosts((current) => current.filter((item) => item.id !== post.id));
    } catch (requestError) {
      window.alert(errorMessage(requestError, tErrors('generic')));
    }
  }

  if (isLoading) {
    return (
      <div
        role='status'
        aria-label={t('loading')}
        className='flex flex-col gap-px overflow-hidden rounded-card bg-card shadow-rest motion-safe:animate-pulse'
      >
        <div className='h-22 bg-plum-50/60' />
        <div className='h-22 bg-plum-50/60' />
        <div className='h-22 bg-plum-50/60' />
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
        kien={{ pose: 'wave', expression: 'happy', holding: KIEN_NOTE }}
        action={<ButtonLink href='/posts/new'>{t('empty.action')}</ButtonLink>}
      />
    );
  }

  return (
    <>
      <ul className='divide-y divide-line overflow-hidden rounded-card bg-card shadow-rest'>
        {posts.map((post) => (
          <li
            key={post.id}
            className='flex flex-col gap-3 px-5 py-4 transition-colors hover:bg-page/60 sm:flex-row sm:items-center sm:justify-between sm:px-6'
          >
            <div className='min-w-0'>
              <Link
                href={`/posts/${post.id}`}
                className='rounded-control font-heading text-h5 font-semibold text-primary-deep outline-none hover:underline hover:decoration-accent hover:underline-offset-4 focus-visible:ring-2 focus-visible:ring-accent'
              >
                {post.title}
              </Link>
              <p className='mt-1 flex flex-wrap items-center gap-x-4 text-caption text-ink-subtle'>
                <time dateTime={post.createdAt}>
                  {formatDate(post.createdAt)}
                </time>
                <span className='inline-flex items-center gap-1'>
                  <Icon name='heart' className='size-3.5' />
                  {post.likeCount}
                  <span className='sr-only'>{tPost('likesSr')}</span>
                </span>
                <span className='inline-flex items-center gap-1'>
                  <Icon name='message' className='size-3.5' />
                  {post.commentCount}
                  <span className='sr-only'>{tPost('commentsSr')}</span>
                </span>
              </p>
            </div>
            <div className='flex shrink-0 gap-2'>
              <ButtonLink
                href={`/posts/${post.id}/edit`}
                variant='outline'
                size='sm'
              >
                <Icon name='edit' className='size-4' />
                {tCommon('actions.edit')}
              </ButtonLink>
              <Button
                variant='ghost'
                size='sm'
                onClick={() => void handleDelete(post)}
              >
                <Icon name='trash' className='size-4' />
                {tCommon('actions.delete')}
              </Button>
            </div>
          </li>
        ))}
      </ul>

      {cursor && (
        <div className='mt-8 flex justify-center'>
          <Button
            variant='outline'
            onClick={() => void handleLoadMore()}
            disabled={isLoadingMore}
          >
            {isLoadingMore ? tCommon('states.loading') : t('loadMore')}
          </Button>
        </div>
      )}
    </>
  );
}
