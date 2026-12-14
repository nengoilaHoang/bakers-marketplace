import Link from 'next/link';

import { cn } from '@/lib/cn';

import Icon, { type IconName } from './Icon';
import ImagePlaceholder from './ImagePlaceholder';

export type CategoryCircleTone = 'peach' | 'sage' | 'rose' | 'khaki' | 'plum';

type CategoryCircleProps = Readonly<{
  label: string;
  href: string;
  // Ô cuối "Xem tất cả" có mũi tên.
  withArrow?: boolean;
  // photo (mặc định): ảnh + lớp tối + chữ trắng. macaron: bánh tròn pastel, chữ serif (trang chủ khu người dùng).
  variant?: 'photo' | 'macaron';
  // Màu bánh của biến thể macaron.
  tone?: CategoryCircleTone;
  // Biểu tượng chủ đề đặt giữa lớp kem (biến thể macaron).
  icon?: IconName;
  className?: string;
}>;

// Mỗi tông: vỏ bánh (ngoài) + lớp kem (trong) + hạt trang trí.
const MACARON_TONES: Record<CategoryCircleTone, { crust: string; cream: string; dot: string }> = {
  peach: { crust: 'bg-peach-400', cream: 'bg-peach-100', dot: 'bg-rose-400' },
  sage: { crust: 'bg-sage-400', cream: 'bg-sage-100', dot: 'bg-peach-400' },
  rose: { crust: 'bg-rose-300', cream: 'bg-rose-50', dot: 'bg-rose-500' },
  khaki: { crust: 'bg-khaki-400', cream: 'bg-khaki-100', dot: 'bg-sage-500' },
  plum: { crust: 'bg-plum-400', cream: 'bg-plum-100', dot: 'bg-rose-400' },
};

// Ô danh mục hình tròn.
export default function CategoryCircle({
  label,
  href,
  withArrow = false,
  variant = 'photo',
  tone = 'peach',
  icon,
  className,
}: CategoryCircleProps) {
  if (variant === 'macaron') {
    return (
      <Link
        href={href}
        className={cn(
          'group flex flex-col items-center gap-3 rounded-card p-1 text-center outline-none focus-visible:ring-2 focus-visible:ring-accent',
          className,
        )}
      >
        <span
          aria-hidden
          className={cn(
            'relative grid aspect-square w-full max-w-28 place-items-center rounded-full border-4 shadow-rest transition duration-200 group-hover:-translate-y-1 group-hover:-rotate-6 group-hover:shadow-lift motion-reduce:transition-none motion-reduce:group-hover:transform-none',
            withArrow ? 'border-dashed border-primary-soft bg-card' : cn('border-card', MACARON_TONES[tone].crust),
          )}
        >
          {withArrow ? (
            <Icon name='arrow-right' strokeWidth={2} className='size-7 text-primary' />
          ) : (
            // Bánh tart nhìn từ trên xuống: vỏ, lớp kem có viền bắt bông nét đứt, một hạt trang trí.
            <>
              <span className={cn('absolute inset-2.5 rounded-full', MACARON_TONES[tone].cream)} />
              <span className='absolute inset-4 rounded-full border-2 border-dashed border-card' />
              {icon ? (
                <Icon name={icon} strokeWidth={1.75} className='relative size-7 text-primary-deep sm:size-9' />
              ) : (
                <span className={cn('absolute top-1/4 right-1/4 size-3.5 rounded-full border-2 border-card', MACARON_TONES[tone].dot)} />
              )}
            </>
          )}
        </span>
        <span className='text-body-sm font-medium text-ink-muted transition-colors group-hover:text-primary-deep'>
          {label}
        </span>
      </Link>
    );
  }

  return (
    <Link
      href={href}
      className={cn(
        'group relative block aspect-square overflow-hidden rounded-full outline-none focus-visible:ring-4 focus-visible:ring-accent',
        className,
      )}
    >
      <ImagePlaceholder iconSize='none' tone='primary-soft' className='absolute inset-0' />
      <span className='absolute inset-0 bg-ink/35 transition-colors group-hover:bg-ink/20' />
      <span className='absolute inset-0 grid place-items-center p-3 text-center'>
        <span className='inline-flex items-center gap-2 text-h4 font-semibold text-on-primary'>
          {label}
          {withArrow && <Icon name='arrow-right' strokeWidth={2.25} className='size-6' />}
        </span>
      </span>
    </Link>
  );
}
