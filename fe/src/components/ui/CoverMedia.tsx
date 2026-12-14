import type { MouseEvent } from 'react';
import Icon from '@/components/ui/Icon';
import { cn } from '@/lib/cn';
import { isVideoUrl } from '@/utils/media';

type CoverMediaProps = Readonly<{
  src: string;
  // '' khi hình chỉ để trang trí (đã có chữ bên cạnh)
  alt: string;
  // Khung: kích thước, tỉ lệ, bo góc, bóng… (ảnh thì gắn thẳng lên <img>)
  className?: string;
  loading?: 'lazy' | 'eager';
  // thumbnail: khung hình đầu của video kèm dấu phát (thẻ, ô nhỏ); player: video có nút điều khiển
  variant?: 'thumbnail' | 'player';
}>;

// Ảnh bìa hoặc video bìa (công thức, từng bước). Video nhận ra qua đuôi tệp trong URL.
export default function CoverMedia({
  src,
  alt,
  className,
  loading,
  variant = 'thumbnail',
}: CoverMediaProps) {
  if (!isVideoUrl(src)) {
    // eslint-disable-next-line @next/next/no-img-element
    return <img src={src} alt={alt} loading={loading} className={className} />;
  }

  if (variant === 'player') {
    return (
      <video
        // #t=0.1: hiện khung hình đầu thay vì khung trống trước khi bấm phát
        src={`${src}#t=0.1`}
        controls
        playsInline
        preload='metadata'
        aria-label={alt || undefined}
        // Bấm nút điều khiển video không kích hoạt việc của khung bên ngoài (ví dụ sang bước sau)
        onClick={(event: MouseEvent) => event.stopPropagation()}
        className={cn('bg-media object-contain', className)}
      />
    );
  }

  return (
    <span className={cn('relative block overflow-hidden bg-media', className)}>
      {/* #t=0.1: trình duyệt hiện khung hình đầu làm ảnh xem trước */}
      <video
        src={`${src}#t=0.1`}
        muted
        playsInline
        preload='metadata'
        aria-label={alt || undefined}
        aria-hidden={alt ? undefined : true}
        className='size-full object-cover'
      />
      <span aria-hidden className='pointer-events-none absolute inset-0 grid place-items-center'>
        <span className='grid size-9 place-items-center rounded-full bg-card/90 text-ink shadow-rest'>
          <Icon name='play' className='size-4' />
        </span>
      </span>
    </span>
  );
}
