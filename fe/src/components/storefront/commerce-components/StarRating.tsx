import Icon from '@/components/ui/Icon';
import { cn } from '@/lib/cn';
import { useTranslations } from 'next-intl';
import { useId } from 'react';

type StarRatingProps = Readonly<{
  rating: number;
  color: string;
  className?: string;
}>;

export default function StarRating({
  rating,
  color,
  className,
}: StarRatingProps) {
  const t = useTranslations('storefront.product');
  const uid = useId();
  const clamped = Math.max(
    0,
    Math.min(5, Number.isFinite(rating) ? rating : 0),
  );

  return (
    <span
      className={cn('inline-flex items-center gap-0.5', className)}
      aria-label={t('starsAria', { rating: clamped })}
    >
      {Array.from({ length: 5 }, (_, idx) => {
        const filled = clamped >= idx + 1;
        return (
          <Icon
            key={`${uid}-star-${idx}`}
            name='star'
            style={filled ? { color } : undefined}
            className={cn(
              'size-4',
              filled ? 'fill-current' : 'text-ink-subtle',
            )}
          />
        );
      })}
    </span>
  );
}
