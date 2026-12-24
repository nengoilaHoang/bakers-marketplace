import { useTranslations } from 'next-intl';
import CoverMedia from '@/components/ui/CoverMedia';
import Link from 'next/link';

import { cn } from '@/lib/cn';

import Icon from './Icon';
import ImagePlaceholder from './ImagePlaceholder';
import RatingStars from './RatingStars';

// Chỉ `id` và `title` là bắt buộc: trường nào không có dữ liệu thì phần đó tự ẩn.
export type RecipeCardData = {
  id: string;
  title: string;
  coverImgUrl?: string;
  href?: string;
  category?: string;
  description?: string;
  author?: string;
  // Ngày đăng đã định dạng (ví dụ "12/09/2026").
  postedAt?: string;
  duration?: string;
  servings?: string;
  level?: string;
  rating?: number;
  ratingCount?: number;
};

type RecipeCardProps = Readonly<{
  recipe: RecipeCardData;
  href?: string;
  saved?: boolean;
  // Ẩn nút lưu khi tính năng lưu công thức chưa có.
  savable?: boolean;
  className?: string;
}>;

// Thẻ công thức (khu người dùng, hướng B): ảnh 4:3, tên Playfair 2 dòng, mô tả, sao (nếu có),
// tác giả hoặc ngày đăng, khẩu phần. Chỉ hiện dữ liệu có thật, không bịa thời gian / độ khó.
export default function RecipeCard({
  recipe,
  href,
  saved = false,
  savable = true,
  className,
}: RecipeCardProps) {
  const t = useTranslations('community.recipeCard');
  const quickFact = recipe.duration
    ? { icon: 'clock' as const, text: recipe.duration }
    : recipe.servings
      ? { icon: 'users' as const, text: recipe.servings }
      : null;

  return (
    <article
      className={cn(
        'group relative flex flex-col overflow-hidden rounded-card bg-card shadow-rest transition duration-200 ease-out focus-within:shadow-lift hover:-translate-y-0.5 hover:shadow-lift motion-reduce:transition-none motion-reduce:hover:translate-y-0',
        className,
      )}
    >
      <div className='relative aspect-4/3 overflow-hidden bg-media'>
        {recipe.coverImgUrl ? (
          <CoverMedia
            src={recipe.coverImgUrl}
            alt={t('imageAlt', { title: recipe.title })}
            autoPlay
            loading='lazy'
            className='size-full object-cover transition-transform duration-500 ease-out group-hover:scale-105 motion-reduce:transition-none motion-reduce:group-hover:scale-100'
          />
        ) : (
          <ImagePlaceholder label={t('imageAlt', { title: recipe.title })} className='size-full' />
        )}
        {recipe.level && (
          <span className='absolute top-3 left-3 inline-flex items-center gap-1 rounded-full bg-card/90 px-2.5 py-1 text-meta font-medium text-ink shadow-rest'>
            {recipe.level}
          </span>
        )}
        {savable && (
          <button
            type='button'
            aria-label={saved ? t('unsave') : t('save')}
            aria-pressed={saved}
            className='absolute top-2.5 right-2.5 z-10 grid size-9 place-items-center rounded-full bg-card/90 text-ink shadow-rest outline-none transition-colors hover:bg-card focus-visible:ring-2 focus-visible:ring-accent'
          >
            <Icon name='bookmark' className={cn('size-5', saved && 'fill-current text-primary')} />
          </button>
        )}
      </div>

      <div className='flex flex-1 flex-col gap-1.5 px-4 pt-3.5 pb-4'>
        {recipe.category && (
          <p className='text-meta font-medium text-ink-muted'>{recipe.category}</p>
        )}
        <h3 className='line-clamp-2 font-heading text-h5 font-semibold text-ink'>
          <Link
            href={href ?? recipe.href ?? '/mockup/recipe'}
            className='outline-none after:absolute after:inset-0 after:rounded-card focus-visible:after:ring-2 focus-visible:after:ring-accent'
          >
            {recipe.title}
          </Link>
        </h3>
        {recipe.description && (
          <p className='line-clamp-2 text-caption text-ink-muted'>{recipe.description}</p>
        )}
        {recipe.rating !== undefined && (
          <RatingStars value={recipe.rating} count={recipe.ratingCount} className='mt-0.5' />
        )}
        {(recipe.author || recipe.postedAt || quickFact) && (
          <div className='mt-auto flex items-center justify-between gap-3 border-t border-line pt-3 text-meta text-ink-muted'>
            {recipe.author ? (
              <span className='inline-flex min-w-0 items-center gap-1.5'>
                <Icon name='user' className='size-3.5 shrink-0' />
                <span className='truncate'>{recipe.author}</span>
              </span>
            ) : recipe.postedAt ? (
              <span className='inline-flex items-center gap-1.5'>
                <Icon name='calendar' className='size-3.5 shrink-0' />
                {recipe.postedAt}
              </span>
            ) : (
              <span />
            )}
            {quickFact && (
              <span className='inline-flex shrink-0 items-center gap-1.5'>
                <Icon name={quickFact.icon} className='size-3.5' />
                {quickFact.text}
              </span>
            )}
          </div>
        )}
      </div>
    </article>
  );
}

// Khung giữ chỗ khi đang tải, cùng hình khối với thẻ thật.
export function RecipeCardSkeleton() {
  return (
    <div aria-hidden className='flex flex-col overflow-hidden rounded-card bg-card shadow-rest'>
      <div className='aspect-4/3 w-full bg-media/60 motion-safe:animate-pulse' />
      <div className='flex flex-col gap-2.5 px-4 pt-4 pb-4'>
        <div className='h-5 w-4/5 rounded-full bg-surface-soft motion-safe:animate-pulse' />
        <div className='h-3.5 w-full rounded-full bg-surface-soft/70 motion-safe:animate-pulse' />
        <div className='h-3.5 w-2/3 rounded-full bg-surface-soft/70 motion-safe:animate-pulse' />
        <div className='mt-2 h-px w-full bg-line' />
        <div className='h-3 w-1/3 rounded-full bg-surface-soft motion-safe:animate-pulse' />
      </div>
    </div>
  );
}
