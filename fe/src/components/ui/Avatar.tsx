import { useTranslations } from 'next-intl';

import { cn } from '@/lib/cn';

import Icon from './Icon';

type AvatarSize = 'sm' | 'md' | 'lg';

type AvatarProps = Readonly<{
  size?: AvatarSize;
  src?: string | null;
  // Hiện nút máy ảnh để đổi ảnh đại diện.
  editable?: boolean;
  onEditClick?: () => void;
  disabled?: boolean;
  label?: string;
  className?: string;
}>;

const SIZES: Record<AvatarSize, string> = {
  sm: 'size-10',
  md: 'size-22',
  lg: 'size-38',
};

// Ảnh đại diện tròn (placeholder hình người khi chưa có ảnh).
export default function Avatar({
  size = 'md',
  src,
  editable = false,
  onEditClick,
  disabled = false,
  label: labelProp,
  className,
}: AvatarProps) {
  const t = useTranslations('common.avatar');
  const label = labelProp ?? t('label');
  return (
    <div className={cn('relative shrink-0', SIZES[size], className)}>
      <div
        role={src ? undefined : 'img'}
        aria-label={src ? undefined : label}
        className='grid size-full place-items-center overflow-hidden rounded-full bg-primary-soft text-page'
      >
        {src ? (
          <img src={src} alt={label} className='size-full object-cover' />
        ) : (
          <Icon name='user' strokeWidth={1.5} className='size-[46%]' />
        )}
      </div>
      {editable && (
        <button
          type='button'
          aria-label={t('change')}
          disabled={disabled}
          onClick={onEditClick}
          className='absolute right-[2%] bottom-[3%] grid size-[28%] place-items-center rounded-full border border-ink bg-page text-ink outline-none hover:bg-highlight-soft focus-visible:ring-2 focus-visible:ring-accent disabled:cursor-not-allowed disabled:opacity-50'
        >
          <Icon name='camera' className='size-[60%]' />
        </button>
      )}
    </div>
  );
}
