import Icon from '@/components/ui/Icon';
import { resolveThemeColor } from '@/utils/buildThemeStyle';
import { cn } from '@/lib/cn';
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
  const uid = useId();
  const clamped = Math.max(
    0,
    Math.min(5, Number.isFinite(rating) ? rating : 0),
  );

  return (
    <span
      className={cn('inline-flex items-center gap-0.5', className)}
      aria-label={`${clamped} out of 5 stars`}
    >
      {Array.from({ length: 5 }, (_, idx) => {
        const filled = clamped >= idx + 1;
        return (
          <Icon
            key={`${uid}-star-${idx}`}
            name='star'
            style={filled ? { color: resolveThemeColor(color) } : undefined}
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
