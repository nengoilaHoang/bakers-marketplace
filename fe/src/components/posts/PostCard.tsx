import { useTranslations } from 'next-intl';
import Link from 'next/link';

import Avatar from '@/components/ui/Avatar';
import Chip from '@/components/ui/Chip';
import Icon from '@/components/ui/Icon';
import { cn } from '@/lib/cn';
import type { Post } from '@/types/post';
import { useFormat } from '@/utils/format';
import { stripRecipeToken } from '@/utils/postContent';

import { BookmarkIcon, HeartIcon, usePulse } from './ReactionIcons';

type PostCardProps = Readonly<{
  post: Post;
  // Không truyền → chỉ hiện số lượt thích, không có nút (ví dụ trên landing).
  onToggleLike?: (post: Post) => void;
  onToggleSave?: (post: Post) => void;
  className?: string;
}>;

const ACTION_CLASSES =
  'inline-flex h-9 items-center gap-1.5 rounded-full px-3 font-medium text-ink-muted outline-none transition-colors hover:bg-plum-50 hover:text-ink focus-visible:ring-2 focus-visible:ring-accent';

// Thẻ bài viết diễn đàn (hướng B): thẻ trắng bo mềm; tác giả + ngày, tiêu đề, trích đoạn,
// công thức đính kèm thu nhỏ, tag, tương tác.
export default function PostCard({ post, onToggleLike, onToggleSave, className }: PostCardProps) {
  const t = useTranslations('community.post');
  const { formatDate } = useFormat();
  const href = `/posts/${post.id}`;
  const postedAt = formatDate(post.createdAt);
  const likePulse = usePulse();
  const savePulse = usePulse();

  return (
    <article
      className={cn(
        'flex h-full flex-col gap-4 rounded-card bg-card p-5 shadow-rest transition-shadow duration-200 hover:shadow-lift sm:p-6',
        className,
      )}
    >
      <div className='flex items-center gap-3'>
        <Avatar
          size='sm'
          src={post.author?.avatarImgUrl ?? null}
          label={post.author ? t('avatar', { name: post.author.displayName }) : t('avatarFallback')}
        />
        <p className='flex min-w-0 flex-col text-body-sm leading-tight'>
          {post.author ? (
            <Link
              href={`/users/${post.author.id}`}
              className='truncate rounded-tick font-semibold text-ink outline-none hover:underline hover:underline-offset-4 focus-visible:ring-2 focus-visible:ring-accent'
            >
              {post.author.displayName}
            </Link>
          ) : (
            <span className='font-semibold text-ink-muted'>{t('deletedUser')}</span>
          )}
          {postedAt && (
            <time dateTime={post.createdAt} className='mt-0.5 text-caption text-ink-subtle'>
              {postedAt}
            </time>
          )}
        </p>
      </div>

      <div className='flex flex-col gap-2'>
        <h2 className='font-heading text-h4 font-semibold text-primary-deep'>
          <Link
            href={href}
            className='rounded-control outline-none hover:underline hover:decoration-accent hover:underline-offset-4 focus-visible:ring-2 focus-visible:ring-accent'
          >
            {post.title}
          </Link>
        </h2>
        <p className='line-clamp-3 text-body-sm whitespace-pre-line text-ink-muted'>
          {stripRecipeToken(post.content)}
        </p>
      </div>

      {post.recipe && (
        <Link
          href={`/recipes/${encodeURIComponent(post.recipe.id)}`}
          className='group/recipe flex items-center gap-3 rounded-box bg-highlight-soft/60 p-2 pr-4 outline-none transition-colors hover:bg-highlight-soft focus-visible:ring-2 focus-visible:ring-accent'
        >
          {post.recipe.coverImgUrl ? (
            // eslint-disable-next-line @next/next/no-img-element
            <img
              src={post.recipe.coverImgUrl}
              alt=''
              loading='lazy'
              className='aspect-4/3 w-20 shrink-0 rounded-media object-cover'
            />
          ) : (
            <span aria-hidden className='grid aspect-4/3 w-20 shrink-0 place-items-center rounded-media bg-highlight-soft text-primary'>
              <Icon name='chef-hat' className='size-6' />
            </span>
          )}
          <span className='flex min-w-0 flex-col'>
            <span className='truncate text-body-sm font-semibold text-ink group-hover/recipe:underline group-hover/recipe:underline-offset-4'>
              <span className='sr-only'>{t('recipePrefix')} </span>
              {post.recipe.title}
            </span>
            <span aria-hidden className='inline-flex items-center gap-1 text-caption text-ink-muted'>
              <Icon name='chef-hat' className='size-3.5' />
              {t('attachedRecipe')}
            </span>
          </span>
        </Link>
      )}

      {post.tags.length > 0 && (
        <ul aria-label={t('tags')} className='flex flex-wrap gap-2'>
          {post.tags.map((tag) => (
            <li key={tag.id}>
              <Chip size='sm' href={{ pathname: '/', query: { tag: tag.name } }}>
                #{tag.name}
              </Chip>
            </li>
          ))}
        </ul>
      )}

      <div className='mt-auto flex items-center justify-between gap-4 border-t border-line pt-3 text-caption'>
        <div className='-ml-3 flex items-center gap-1'>
          {onToggleLike ? (
            <button
              type='button'
              aria-pressed={post.isLiked}
              aria-label={t(post.isLiked ? 'unlikeLabel' : 'likeLabel', { count: post.likeCount })}
              onClick={() => {
                likePulse.fire();
                onToggleLike(post);
              }}
              className={cn(ACTION_CLASSES, post.isLiked && 'text-rose-700')}
            >
              <HeartIcon filled={post.isLiked} pulse={likePulse.key} className='size-4.5' />
              {post.likeCount}
            </button>
          ) : (
            <span className='inline-flex h-9 items-center gap-1.5 px-3 font-medium text-ink-muted'>
              <Icon name='heart' className='size-4.5' />
              {post.likeCount}
              <span className='sr-only'>{t('likesSr')}</span>
            </span>
          )}
          <Link href={`${href}#comments`} className={ACTION_CLASSES}>
            <Icon name='message' className='size-4.5' />
            {post.commentCount}
            <span className='sr-only'>{t('commentsSr')}</span>
          </Link>
        </div>
        {onToggleSave && (
          <button
            type='button'
            aria-pressed={post.isSaved}
            onClick={() => {
              savePulse.fire();
              onToggleSave(post);
            }}
            className={cn(ACTION_CLASSES, '-mr-3', post.isSaved && 'text-primary-deep')}
          >
            <BookmarkIcon filled={post.isSaved} pulse={savePulse.key} className='size-4.5' />
            {post.isSaved ? t('saved') : t('save')}
          </button>
        )}
      </div>
    </article>
  );
}

// Khung giữ chỗ khi đang tải bài viết.
export function PostCardSkeleton() {
  return (
    <div aria-hidden className='flex flex-col gap-4 rounded-card bg-card p-5 shadow-rest motion-safe:animate-pulse sm:p-6'>
      <div className='flex items-center gap-3'>
        <div className='size-10 rounded-full bg-plum-50' />
        <div className='flex flex-col gap-2'>
          <div className='h-3 w-32 rounded-full bg-plum-50' />
          <div className='h-3 w-20 rounded-full bg-plum-50' />
        </div>
      </div>
      <div className='h-6 w-3/4 rounded-full bg-plum-50' />
      <div className='h-4 w-full rounded-full bg-plum-50' />
      <div className='h-4 w-5/6 rounded-full bg-plum-50' />
    </div>
  );
}
