import { useTranslations } from 'next-intl';
import Link from 'next/link';
import { useRouter } from 'next/router';
import { useEffect, useState, type FormEvent, type ReactNode } from 'react';

import AppLayout from '@/components/layout/AppLayout';
import AuthorProfileButton from '@/components/posts/AuthorProfileButton';
import Alert from '@/components/ui/Alert';
import CoverMedia from '@/components/ui/CoverMedia';
import Avatar from '@/components/ui/Avatar';
import Breadcrumb from '@/components/ui/Breadcrumb';
import Button, { ButtonLink } from '@/components/ui/Button';
import Chip from '@/components/ui/Chip';
import Container from '@/components/ui/Container';
import EmptyState from '@/components/ui/EmptyState';
import Field from '@/components/ui/Field';
import Icon from '@/components/ui/Icon';
import Input, { Textarea } from '@/components/ui/Input';
import PageTitle from '@/components/ui/PageTitle';
import KienEmpty from '@/components/feed/KienEmpty';
import { KIEN_NOTE } from '@/components/feed/kienHoldings';
import { BookmarkIcon, HeartIcon, usePulse } from '@/components/posts/ReactionIcons';
import { ApiError, errorMessage } from '@/lib/api';
import {
  createPostComment,
  deletePost,
  deletePostComment,
  getCurrentUser,
  getPostById,
  getPostComments,
  likePost,
  reportPost,
  savePost,
  unlikePost,
  unsavePost,
} from '@/services/posts';
import type { Post, PostComment, SessionUser } from '@/types/post';
import { useFormat } from '@/utils/format';
import { stripRecipeToken } from '@/utils/postContent';

export default function PostDetailPage() {
  const t = useTranslations('community.postDetail');
  const tPost = useTranslations('community.post');
  const tErrors = useTranslations('community.errors');
  const tCommon = useTranslations('common');
  const { formatDateTime } = useFormat();
  const getErrorMessage = (error: unknown) => errorMessage(error, tErrors('generic'));
  const router = useRouter();
  const id = typeof router.query.id === 'string' ? router.query.id : undefined;

  const [post, setPost] = useState<Post | null>(null);
  const [comments, setComments] = useState<PostComment[]>([]);
  const [currentUser, setCurrentUser] = useState<SessionUser | null>(null);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const [commentInput, setCommentInput] = useState('');
  const [replyToId, setReplyToId] = useState<string | null>(null);
  const [replyInput, setReplyInput] = useState('');
  const [reportReason, setReportReason] = useState('');
  const [reportMessage, setReportMessage] = useState<{
    tone: 'success' | 'danger';
    text: string;
  } | null>(null);
  // Chỉ phục vụ hiệu ứng: tim nảy / dấu lưu rơi, và cho Kiến góc im lặng khi mở khung báo cáo.
  const likePulse = usePulse();
  const savePulse = usePulse();
  // Bài đang mở khung báo cáo (theo id: chuyển sang bài khác thì tự hết im lặng).
  const [reportOpenFor, setReportOpenFor] = useState<string | null>(null);

  useEffect(() => {
    if (!router.isReady || !id) return;

    let ignore = false;

    async function loadPost(postId: string) {
      try {
        // Lấy user trước để làm mới token (nếu cần), nhờ vậy isLiked/isSaved đúng
        const user = await getCurrentUser().catch(() => null);
        const [loadedPost, loadedComments] = await Promise.all([
          getPostById(postId),
          getPostComments(postId),
        ]);

        if (!ignore) {
          setCurrentUser(user);
          setPost(loadedPost);
          setComments(loadedComments);
          setError(null);
        }
      } catch (requestError) {
        if (!ignore) {
          setError(
            requestError instanceof ApiError && requestError.status === 404
              ? t('notFound')
              : errorMessage(requestError, tErrors('generic')),
          );
        }
      } finally {
        if (!ignore) {
          setIsLoading(false);
        }
      }
    }

    void loadPost(id);

    return () => {
      ignore = true;
    };
  }, [id, router.isReady, t, tErrors]);

  async function reloadComments(postId: string) {
    const loadedComments = await getPostComments(postId);

    setComments(loadedComments);
    setPost((current) =>
      current ? { ...current, commentCount: loadedComments.length } : current,
    );
  }

  async function handleToggleLike() {
    if (!post) return;

    // Khách: chuyển sang đăng nhập rồi quay lại bài viết này
    if (!currentUser) {
      void router.push({
        pathname: '/authen/login',
        query: { next: router.asPath },
      });
      return;
    }

    try {
      const status = post.isLiked
        ? await unlikePost(post.id)
        : await likePost(post.id);

      setPost({ ...post, isLiked: status.liked, likeCount: status.likeCount });
    } catch (requestError) {
      window.alert(getErrorMessage(requestError));
    }
  }

  async function handleToggleSave() {
    if (!post) return;

    // Khách: chuyển sang đăng nhập rồi quay lại bài viết này
    if (!currentUser) {
      void router.push({
        pathname: '/authen/login',
        query: { next: router.asPath },
      });
      return;
    }

    try {
      const status = post.isSaved
        ? await unsavePost(post.id)
        : await savePost(post.id);

      setPost({ ...post, isSaved: status.saved });
    } catch (requestError) {
      window.alert(getErrorMessage(requestError));
    }
  }

  async function handleDeletePost() {
    if (!post || !window.confirm(t('confirmDelete'))) return;

    try {
      await deletePost(post.id);
      await router.push('/me');
    } catch (requestError) {
      window.alert(getErrorMessage(requestError));
    }
  }

  async function handleReportSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!post || !reportReason.trim()) return;

    try {
      await reportPost(post.id, reportReason.trim());
      setReportReason('');
      setReportMessage({ tone: 'success', text: t('report.sent') });
    } catch (requestError) {
      setReportMessage({ tone: 'danger', text: getErrorMessage(requestError) });
    }
  }

  async function handleCommentSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!post || !commentInput.trim()) return;

    try {
      await createPostComment(post.id, commentInput.trim());
      setCommentInput('');
      await reloadComments(post.id);
    } catch (requestError) {
      window.alert(getErrorMessage(requestError));
    }
  }

  async function handleReplySubmit(
    event: FormEvent<HTMLFormElement>,
    parentCommentId: string,
  ) {
    event.preventDefault();
    if (!post || !replyInput.trim()) return;

    try {
      await createPostComment(post.id, replyInput.trim(), parentCommentId);
      setReplyInput('');
      setReplyToId(null);
      await reloadComments(post.id);
    } catch (requestError) {
      window.alert(getErrorMessage(requestError));
    }
  }

  async function handleDeleteComment(commentId: string) {
    if (
      !post ||
      !window.confirm(t('comments.confirmDelete'))
    ) {
      return;
    }

    try {
      await deletePostComment(post.id, commentId);
      await reloadComments(post.id);
    } catch (requestError) {
      window.alert(getErrorMessage(requestError));
    }
  }

  const isOwner = Boolean(post && post.authorId === currentUser?.id);

  // Gom comment theo comment cha để hiển thị dạng cây (null = comment gốc)
  const commentsByParentId = new Map<string | null, PostComment[]>();
  for (const comment of comments) {
    const siblings = commentsByParentId.get(comment.parentCommentId) ?? [];
    siblings.push(comment);
    commentsByParentId.set(comment.parentCommentId, siblings);
  }

  function renderComments(parentId: string | null): ReactNode {
    const items = commentsByParentId.get(parentId) ?? [];

    if (items.length === 0) return null;

    return (
      <ul
        className={
          parentId
            ? // Điện thoại: kéo nhánh trả lời lùi về dưới ảnh đại diện của bình luận cha để
              // mỗi tầng chỉ thụt một chút, bình luận lồng sâu vẫn còn chỗ đọc.
              'mt-3 flex flex-col gap-1 border-l-2 border-plum-100 pl-3 max-sm:-ml-8 sm:pl-4'
            : 'flex flex-col divide-y divide-line'
        }
      >
        {items.map((comment) => {
          const authorName = comment.author?.displayName ?? tPost('deletedUser');
          const canDelete = Boolean(
            currentUser &&
            (comment.userId === currentUser.id ||
              post?.authorId === currentUser.id),
          );

          return (
            <li key={comment.id} className={parentId ? 'py-2' : 'py-5'}>
              <div className='flex gap-3 sm:gap-4'>
                <Avatar
                  size='sm'
                  src={comment.author?.avatarImgUrl}
                  label={tPost('avatar', { name: authorName })}
                />
                <div className='flex min-w-0 flex-1 flex-col gap-1.5'>
                  <div className='flex flex-wrap items-baseline gap-x-3 gap-y-0.5'>
                    <p className='text-body-sm font-semibold text-ink'>
                      <AuthorProfileButton
                        author={comment.author}
                        currentUserId={currentUser?.id ?? null}
                      >
                        {authorName}
                      </AuthorProfileButton>
                    </p>
                    <time
                      dateTime={comment.createdAt}
                      className='text-caption text-ink-subtle'
                    >
                      {formatDateTime(comment.createdAt)}
                    </time>
                  </div>
                  <p className='text-body-sm wrap-break-word whitespace-pre-line text-ink'>
                    {comment.content}
                  </p>

                  {(currentUser || canDelete) && (
                    <div className='-ml-2 flex items-center gap-1 text-caption'>
                      {currentUser && (
                        <button
                          type='button'
                          aria-expanded={replyToId === comment.id}
                          onClick={() => {
                            setReplyToId(
                              replyToId === comment.id ? null : comment.id,
                            );
                            setReplyInput('');
                          }}
                          className='inline-flex h-8 items-center gap-1.5 rounded-full px-2 font-medium text-ink-muted outline-none transition-colors hover:bg-plum-50 hover:text-ink focus-visible:ring-2 focus-visible:ring-accent'
                        >
                          <Icon name='reply' className='size-4' />
                          {t('comments.reply')}
                        </button>
                      )}
                      {canDelete && (
                        <button
                          type='button'
                          onClick={() => void handleDeleteComment(comment.id)}
                          className='inline-flex h-8 items-center gap-1.5 rounded-full px-2 font-medium text-danger-strong outline-none transition-colors hover:bg-danger-soft focus-visible:ring-2 focus-visible:ring-accent'
                        >
                          <Icon name='trash' className='size-4' />
                          {tCommon('actions.delete')}
                        </button>
                      )}
                    </div>
                  )}

                  {replyToId === comment.id && (
                    <form
                      onSubmit={(event) =>
                        void handleReplySubmit(event, comment.id)
                      }
                      className='flex flex-col gap-2 sm:flex-row'
                    >
                      <Input
                        aria-label={t('comments.replyTo', { name: authorName })}
                        size='sm'
                        autoFocus
                        value={replyInput}
                        onChange={(event) => setReplyInput(event.target.value)}
                        placeholder={t('comments.replyPlaceholder', { name: authorName })}
                      />
                      <Button type='submit' disabled={!replyInput.trim()}>
                        {t('comments.send')}
                      </Button>
                    </form>
                  )}

                  {renderComments(comment.id)}
                </div>
              </div>
            </li>
          );
        })}
      </ul>
    );
  }

  return (
    <>
      <PageTitle title={post?.title ?? t('post')} />

      {/* Trải bề ngang trang như trang công thức; riêng đoạn chữ giữ dòng vừa mắt (max-w-3xl) */}
      <Container className='pt-6 pb-20'>
        <div>
          <Breadcrumb
            className='-ml-2'
            items={[
              { label: t('forum'), href: '/' },
              { label: post?.title ?? t('post') },
            ]}
          />

          {isLoading ? (
            <div
              role='status'
              aria-label={t('loading')}
              className='mt-4 flex flex-col gap-4 rounded-card bg-card p-6 shadow-rest motion-safe:animate-pulse sm:p-10'
            >
              <div className='h-10 w-2/3 rounded-full bg-plum-50' />
              <div className='flex items-center gap-3'>
                <div className='size-10 rounded-full bg-plum-50' />
                <div className='h-4 w-48 rounded-full bg-plum-50' />
              </div>
              <div className='mt-6 h-4 w-full rounded-full bg-plum-50' />
              <div className='h-4 w-5/6 rounded-full bg-plum-50' />
              <div className='h-4 w-3/4 rounded-full bg-plum-50' />
            </div>
          ) : error ? (
            <EmptyState
              icon='search'
              className='mt-8 bg-card'
              title={error}
              action={<ButtonLink href='/'>{t('backToForum')}</ButtonLink>}
            />
          ) : post ? (
            <>
              <article className='mt-4 rounded-card bg-card p-5 shadow-rest sm:p-10'>
                <h1 className='font-heading text-h1 font-bold wrap-break-word text-primary-deep'>
                  {post.title}
                </h1>
                <div className='mt-5 flex items-center gap-3'>
                  <Avatar
                    size='sm'
                    src={post.author?.avatarImgUrl ?? null}
                    label={
                      post.author
                        ? tPost('avatar', { name: post.author.displayName })
                        : tPost('avatarFallback')
                    }
                  />
                  <p className='flex flex-col text-caption text-ink-subtle'>
                    <span className='text-body-sm text-ink-muted'>
                      {t.rich('byAuthor', {
                        author: () => (
                          <AuthorProfileButton
                            author={post.author}
                            currentUserId={currentUser?.id ?? null}
                          >
                            <span className='font-semibold text-ink'>
                              {post.author?.displayName ?? tPost('deletedUser')}
                            </span>
                          </AuthorProfileButton>
                        ),
                      })}
                    </span>
                    <span className='flex flex-wrap items-center gap-x-1.5'>
                      <time dateTime={post.createdAt}>
                        {formatDateTime(post.createdAt)}
                      </time>
                      {post.updatedAt !== post.createdAt && (
                        <span>{t('edited')}</span>
                      )}
                    </span>
                  </p>
                </div>

                <div className='mt-6 flex flex-wrap items-center justify-between gap-3 border-y border-line py-3'>
                  <div className='flex flex-wrap gap-2'>
                    <Button
                      variant='outline'
                      aria-pressed={post.isLiked}
                      onClick={() => {
                        likePulse.fire();
                        void handleToggleLike();
                      }}
                    >
                      <HeartIcon
                        filled={post.isLiked}
                        pulse={likePulse.key}
                        className={post.isLiked ? 'size-5 text-accent-strong' : 'size-5'}
                      />
                      {t(post.isLiked ? 'liked' : 'like', { count: post.likeCount })}
                    </Button>
                    <Button
                      variant='outline'
                      aria-pressed={post.isSaved}
                      onClick={() => {
                        savePulse.fire();
                        void handleToggleSave();
                      }}
                    >
                      <BookmarkIcon
                        filled={post.isSaved}
                        pulse={savePulse.key}
                        className={post.isSaved ? 'size-5 text-primary' : 'size-5'}
                      />
                      {post.isSaved ? tPost('saved') : tPost('save')}
                    </Button>
                  </div>
                  {isOwner && (
                    <div className='flex flex-wrap gap-1'>
                      <ButtonLink href={`/posts/${post.id}/edit`} variant='ghost'>
                        <Icon name='edit' className='size-5' />
                        {tCommon('actions.edit')}
                      </ButtonLink>
                      <Button
                        variant='ghost'
                        onClick={() => void handleDeletePost()}
                      >
                        <Icon name='trash' className='size-5' />
                        {t('deletePost')}
                      </Button>
                    </div>
                  )}
                </div>
                <div className='mt-8 max-w-3xl text-body wrap-break-word whitespace-pre-line text-ink'>
                  {stripRecipeToken(post.content)}
                </div>

                {post.recipe && (
                  // Có ảnh/video bìa: hiện to hết bề ngang bài (video tự phát khi cuộn tới), tên công thức
                  // và nút xem ở dưới. Không có ảnh bìa: một dòng gọn như cũ.
                  <section className='mt-8 flex flex-col gap-4 rounded-box bg-highlight-soft/70 p-3'>
                    {post.recipe.coverImgUrl && (
                      <CoverMedia
                        src={post.recipe.coverImgUrl}
                        alt=''
                        autoPlay
                        className='aspect-4/3 w-full rounded-media object-cover sm:aspect-video'
                      />
                    )}
                    <div className='flex flex-col gap-4 sm:flex-row sm:items-center sm:pr-3'>
                      {!post.recipe.coverImgUrl && (
                        <span
                          aria-hidden
                          className='grid aspect-4/3 w-full shrink-0 place-items-center rounded-media bg-highlight-soft text-primary sm:w-36'
                        >
                          <Icon name='chef-hat' strokeWidth={1.5} className='size-10' />
                        </span>
                      )}
                      <div className='min-w-0 flex-1 px-1'>
                        <p className='inline-flex items-center gap-1.5 text-caption text-ink-muted'>
                          <Icon name='chef-hat' className='size-4' />
                          {tPost('attachedRecipe')}
                        </p>
                        <p className='mt-0.5 font-heading text-h5 font-semibold text-primary-deep'>
                          {post.recipe.title}
                        </p>
                      </div>
                      <ButtonLink
                        href={`/recipes/${encodeURIComponent(post.recipe.id)}`}
                        variant='outline'
                        className='mx-1 mb-1 sm:m-0'
                      >
                        {t('viewRecipe')}
                      </ButtonLink>
                    </div>
                  </section>
                )}

                {post.tags.length > 0 && (
                  <section className='mt-8'>
                    <h2 className='text-body-sm font-semibold text-ink-muted'>{tPost('tags')}</h2>
                    <ul className='mt-2 flex flex-wrap gap-2'>
                      {post.tags.map((tag) => (
                        <li key={tag.id}>
                          <Chip
                            size='sm'
                            href={{ pathname: '/', query: { tag: tag.name } }}
                          >
                            #{tag.name}
                          </Chip>
                        </li>
                      ))}
                    </ul>
                  </section>
                )}

              </article>

              <section
                id='comments'
                aria-labelledby='comments-title'
                className='mt-6 flex scroll-mt-24 flex-col gap-5 rounded-card bg-card p-5 shadow-rest sm:p-8'
              >
                <h2
                  id='comments-title'
                  className='font-heading text-h3 font-semibold text-primary-deep'
                >
                  {t('comments.title', { count: post.commentCount })}
                </h2>

                {currentUser ? (
                  <form
                    onSubmit={handleCommentSubmit}
                    className='flex flex-col gap-3 rounded-box bg-page p-4 sm:p-5'
                  >
                    <Field label={t('comments.yourComment')} htmlFor='comment-input'>
                      <Textarea
                        id='comment-input'
                        rows={3}
                        value={commentInput}
                        onChange={(event) => setCommentInput(event.target.value)}
                        placeholder={t('comments.placeholder')}
                      />
                    </Field>
                    <Button
                      type='submit'
                      className='self-end'
                      disabled={!commentInput.trim()}
                    >
                      {t('comments.submit')}
                    </Button>
                  </form>
                ) : (
                  <p className='rounded-box bg-page px-4 py-5 text-body-sm text-ink sm:px-5'>
                    {t.rich('comments.loginPrompt', {
                      link: (chunks) => (
                        <Link
                          href={{
                            pathname: '/authen/login',
                            query: { next: `/posts/${post.id}` },
                          }}
                          className='rounded-control font-semibold text-rose-700 underline decoration-accent underline-offset-4 outline-none focus-visible:ring-2 focus-visible:ring-accent'
                        >
                          {chunks}
                        </Link>
                      ),
                    })}
                  </p>
                )}

                {comments.length === 0 ? (
                  <KienEmpty
                    surface='plain'
                    as='h3'
                    title={t('comments.empty')}
                    line={t('comments.emptyKien')}
                    kien={{ pose: 'wave', expression: 'happy', holding: KIEN_NOTE }}
                    className='py-4'
                  />
                ) : (
                  renderComments(null)
                )}
              </section>

              {!isOwner && currentUser && (
                <details
                  key={id}
                  onToggle={(event) => setReportOpenFor(event.currentTarget.open ? (id ?? null) : null)}
                  className='mt-6 rounded-card px-5 py-3 open:bg-card open:shadow-rest'
                >
                  <summary className='flex w-fit cursor-pointer list-none items-center gap-2 rounded-control text-body-sm text-ink-muted outline-none hover:text-ink focus-visible:ring-2 focus-visible:ring-accent'>
                    <Icon name='flag' className='size-4' />
                    {t('report.title')}
                  </summary>
                  {/* Đang báo cáo vi phạm: Kiến ở góc im lặng. */}
                  {reportOpenFor != null && reportOpenFor === id && <span hidden data-mascot-quiet='' />}
                  <form
                    onSubmit={handleReportSubmit}
                    className='mt-4 flex flex-col gap-3 sm:flex-row'
                  >
                    <Input
                      aria-label={t('report.reasonLabel')}
                      size='sm'
                      value={reportReason}
                      onChange={(event) => setReportReason(event.target.value)}
                      placeholder={t('report.placeholder')}
                    />
                    <Button
                      type='submit'
                      variant='outline'
                      disabled={!reportReason.trim()}
                    >
                      {t('report.submit')}
                    </Button>
                  </form>
                  {reportMessage && (
                    <Alert tone={reportMessage.tone} className='mt-3'>
                      {reportMessage.text}
                    </Alert>
                  )}
                </details>
              )}
            </>
          ) : null}
        </div>
      </Container>
    </>
  );
}

PostDetailPage.getLayout = function getLayout(page: React.ReactElement) {
  return <AppLayout>{page}</AppLayout>;
};
