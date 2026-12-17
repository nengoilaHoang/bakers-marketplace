import { useTranslations } from 'next-intl';

// Khung giữ chỗ trang chi tiết công thức, cùng bố cục với trang thật.
export default function RecipeDetailSkeleton() {
  const t = useTranslations('community.recipeDetail');
  return (
    <div role='status' aria-label={t('loading')}>
      <span className='sr-only'>{t('loadingText')}</span>
      <div aria-hidden className='mt-4 flex flex-col gap-4 motion-safe:animate-pulse'>
        <div className='h-11 w-2/3 rounded-full bg-surface-soft' />
        <div className='h-4 w-56 rounded-full bg-surface-soft/70' />
        <div className='mt-3 aspect-4/3 w-full rounded-card bg-media/60 sm:aspect-1420/730' />
        <div className='mt-4 h-20 w-full rounded-card bg-card shadow-rest' />
        <div className='mt-8 grid gap-8 lg:grid-cols-[minmax(0,21rem)_minmax(0,1fr)]'>
          <div className='h-72 rounded-card bg-card shadow-rest' />
          <div className='h-96 rounded-card bg-card shadow-rest' />
        </div>
      </div>
    </div>
  );
}
