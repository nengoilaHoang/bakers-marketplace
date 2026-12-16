import { type MouseEvent, type RefObject, useEffect, useRef, useState } from 'react';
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
  // Video tự phát (tắt tiếng, lặp lại) khi lướt tới, dừng khi lướt qua.
  // Với player, người xem vẫn bật tiếng / dừng được bằng nút điều khiển.
  autoPlay?: boolean;
}>;

// Ảnh bìa hoặc video bìa (công thức, từng bước). Video nhận ra qua đuôi tệp trong URL.
export default function CoverMedia({
  src,
  alt,
  className,
  loading,
  variant = 'thumbnail',
  autoPlay = false,
}: CoverMediaProps) {
  if (!isVideoUrl(src)) {
    // eslint-disable-next-line @next/next/no-img-element
    return <img src={src} alt={alt} loading={loading} className={className} />;
  }

  if (variant === 'player') {
    return <VideoPlayer src={src} alt={alt} className={className} autoPlay={autoPlay} />;
  }

  return <VideoThumbnail src={src} alt={alt} className={className} autoPlay={autoPlay} />;
}

// Phần lớn video phải nằm trong màn hình mới phát, tránh phát khi chỉ ló một mép
const VISIBLE_RATIO = 0.6;

/**
 * Phát video khi lướt tới, dừng khi lướt qua. Người xem tự bấm dừng thì không tự phát lại nữa
 * (tới khi họ bấm phát). Bật giảm chuyển động thì không tự phát.
 */
function useAutoPlayWhenVisible(videoRef: RefObject<HTMLVideoElement | null>, enabled: boolean) {
  // Lần dừng do chính hook gây ra (lướt qua) không tính là người xem tự dừng
  const pausingRef = useRef(false);
  const userPausedRef = useRef(false);

  useEffect(() => {
    const video = videoRef.current;
    if (!enabled || !video) return;
    if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) return;

    const onPause = () => {
      if (pausingRef.current) pausingRef.current = false;
      else userPausedRef.current = true;
    };
    const onPlay = () => {
      userPausedRef.current = false;
    };
    video.addEventListener('pause', onPause);
    video.addEventListener('play', onPlay);

    const observer = new IntersectionObserver(
      ([entry]) => {
        if (entry.isIntersecting) {
          if (userPausedRef.current) return;
          // Trình duyệt có thể chặn tự phát (tiết kiệm pin…): khi đó giữ khung hình đầu
          video.play().catch(() => {});
        } else if (!video.paused) {
          pausingRef.current = true;
          video.pause();
        }
      },
      { threshold: VISIBLE_RATIO },
    );
    observer.observe(video);
    return () => {
      observer.disconnect();
      video.removeEventListener('pause', onPause);
      video.removeEventListener('play', onPlay);
    };
  }, [videoRef, enabled]);
}

type VideoProps = Readonly<{ src: string; alt: string; className?: string; autoPlay: boolean }>;

function VideoPlayer({ src, alt, className, autoPlay }: VideoProps) {
  const videoRef = useRef<HTMLVideoElement>(null);
  useAutoPlayWhenVisible(videoRef, autoPlay);

  return (
    <video
      ref={videoRef}
      // #t=0.1: hiện khung hình đầu thay vì khung trống trước khi bấm phát
      src={`${src}#t=0.1`}
      controls
      // Trình duyệt chỉ cho tự phát khi tắt tiếng; người xem bật tiếng bằng nút điều khiển
      muted={autoPlay}
      loop={autoPlay}
      playsInline
      preload='metadata'
      aria-label={alt || undefined}
      // Bấm nút điều khiển video không kích hoạt việc của khung bên ngoài (ví dụ sang bước sau)
      onClick={(event: MouseEvent) => event.stopPropagation()}
      className={cn('bg-media object-contain', className)}
    />
  );
}

function VideoThumbnail({ src, alt, className, autoPlay }: VideoProps) {
  const videoRef = useRef<HTMLVideoElement>(null);
  const [isPlaying, setIsPlaying] = useState(false);
  useAutoPlayWhenVisible(videoRef, autoPlay);

  return (
    <span className={cn('relative block overflow-hidden bg-media', className)}>
      {/* #t=0.1: trình duyệt hiện khung hình đầu làm ảnh xem trước */}
      <video
        ref={videoRef}
        src={`${src}#t=0.1`}
        muted
        loop={autoPlay}
        playsInline
        preload='metadata'
        aria-label={alt || undefined}
        aria-hidden={alt ? undefined : true}
        onPlaying={() => setIsPlaying(true)}
        onPause={() => setIsPlaying(false)}
        className='size-full object-cover'
      />
      {!isPlaying && (
        <span aria-hidden className='pointer-events-none absolute inset-0 grid place-items-center'>
          <span className='grid size-9 place-items-center rounded-full bg-card/90 text-ink shadow-rest sm:size-12'>
            <Icon name='play' className='size-4 sm:size-5' />
          </span>
        </span>
      )}
    </span>
  );
}
