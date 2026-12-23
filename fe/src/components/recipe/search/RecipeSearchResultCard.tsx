import { m } from 'motion/react';
import { useTranslations } from 'next-intl';
import Link from 'next/link';

import { SPRINGS } from '@/components/mascot/springs';
import Icon from '@/components/ui/Icon';
import CoverMedia from '@/components/ui/CoverMedia';
import ImagePlaceholder from '@/components/ui/ImagePlaceholder';
import { cn } from '@/lib/cn';
import type { RecipeSearchResult } from '@/types/recipe';

function MatchRow({
  label,
  matched,
  total,
  missing,
}: {
  label: string;
  matched: number;
  total: number;
  missing: string[];
}) {
  const t = useTranslations('community.recipeSearch.card');
  const isComplete = missing.length === 0;
  const ratio = total === 0 ? 1 : matched / total;

  return (
    <div className='min-w-0 rounded-box bg-surface-soft/50 px-3 py-2.5'>
      <div className='flex items-center justify-between gap-3 text-caption'>
        <span className='font-medium text-ink'>{label}</span>
        <span className={cn('inline-flex shrink-0 items-center gap-1 font-medium whitespace-nowrap', isComplete ? 'text-success-strong' : 'text-warning-strong')}>
          <Icon name={isComplete ? 'circle-check' : 'circle-alert'} className='size-3.5' />
          {t('matched', { matched, total })}
        </span>
      </div>
      <div className='mt-2 h-1.5 overflow-hidden rounded-full bg-line'>
        {/* Độ dài thanh = tỉ lệ khớp (scaleX, chỉ animate transform) */}
        <m.div
          className={cn('h-full w-full origin-left rounded-full', isComplete ? 'bg-success' : 'bg-warning')}
          initial={{ scaleX: 0 }}
          animate={{ scaleX: ratio }}
          transition={SPRINGS.gentle}
        />
      </div>
      {missing.length > 0 && (
        <p className='mt-2 line-clamp-2 text-micro text-ink-muted' title={missing.join(', ')}>
          {t('missing', { items: missing.join(', ') })}
        </p>
      )}
    </div>
  );
}

export default function RecipeSearchResultCard({
  result,
}: {
  result: RecipeSearchResult;
}) {
  const t = useTranslations('community.recipeSearch.card');
  const isComplete = result.matchMode === 'complete';

  return (
    <article className='group relative flex h-full flex-col overflow-hidden rounded-card bg-card shadow-rest transition duration-200 ease-out focus-within:shadow-lift hover:-translate-y-0.5 hover:shadow-lift motion-reduce:transition-none motion-reduce:hover:translate-y-0'>
      <div className='relative aspect-4/3 overflow-hidden bg-media'>
        {result.coverImgUrl ? (
          <CoverMedia
            src={result.coverImgUrl}
            alt={t('imageAlt', { title: result.title })}
            autoPlay
            className='size-full object-cover transition-transform duration-500 ease-out group-hover:scale-105 motion-reduce:transition-none motion-reduce:group-hover:scale-100'
          />
        ) : (
          <ImagePlaceholder label={t('imageAlt', { title: result.title })} className='size-full' />
        )}
        <span
          className={cn(
            'absolute top-3 left-3 inline-flex items-center gap-1 rounded-full px-2.5 py-1 text-meta font-medium shadow-rest',
            isComplete ? 'bg-secondary text-on-secondary' : 'bg-highlight text-ink',
          )}
        >
          <Icon name={isComplete ? 'check' : 'repeat'} className='size-3.5' />
          {t(result.matchMode)}
        </span>
      </div>

      <div className='flex flex-1 flex-col gap-2 px-4 pt-3.5 pb-4'>
        <div className='flex items-start justify-between gap-3'>
          <h2 className='line-clamp-2 font-heading text-h5 font-semibold text-ink'>
            <Link
              href={`/recipes/${encodeURIComponent(result.id)}`}
              className='outline-none after:absolute after:inset-0 after:rounded-card focus-visible:after:ring-2 focus-visible:after:ring-accent'
            >
              {result.title}
            </Link>
          </h2>
          {result.portion ? (
            <p className='inline-flex shrink-0 items-center gap-1 pt-1 text-meta text-ink-muted'>
              <Icon name='users' className='size-3.5' />
              {t('servings', { count: result.portion })}
            </p>
          ) : null}
        </div>
        <p className='line-clamp-2 text-caption text-ink-muted'>
          {result.description || t('noDescription')}
        </p>

        {/* grid-cols-1 = minmax(0,1fr): không để dòng "Thiếu: …" dài đẩy khung tràn ra ngoài thẻ */}
        <div className='mt-auto grid grid-cols-1 gap-2 pt-1'>
          <MatchRow label={t('ingredients')} {...result.ingredientMatch} />
          <MatchRow label={t('tools')} {...result.toolMatch} />
        </div>
      </div>
    </article>
  );
}
