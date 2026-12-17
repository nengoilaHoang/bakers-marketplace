import { useEffect, useState, type ReactNode } from 'react';

import { cn } from '@/lib/cn';

import Mascot from './Mascot';

type Scene = 'not-found' | 'error' | 'loading';

type MascotSceneProps = Readonly<{
  scene: Scene;
  title: ReactNode;
  description?: ReactNode;
  // Nút / link hành động đặt dưới câu chữ.
  action?: ReactNode;
  // Thẻ tiêu đề (trang lỗi dùng h1).
  as?: 'h1' | 'h2';
  className?: string;
}>;

// Khối minh hoạ lớn có Kiến: trang 404, lỗi, đang tải. Câu chữ là chữ thật trong DOM,
// Kiến chỉ để trang trí (aria-hidden).
export default function MascotScene({ scene, title, description, action, as: Heading = 'h2', className }: MascotSceneProps) {
  return (
    <div className={cn('flex flex-col items-center text-center', className)}>
      {scene === 'not-found' && <Mascot pose='scratch' prop='map' expression='surprised' reaction='tilt' size={208} className='h-auto w-42 lg:w-52' />}
      {/* Lỗi: mặt lo lắng, không nảy nhót */}
      {scene === 'error' && <Mascot expression='worried' size={208} className='h-auto w-42 lg:w-52' />}
      {scene === 'loading' && <Mascot prop='whisk-bowl' expression='happy' size={140} />}
      <Heading className='mt-6 font-heading text-h2 font-semibold text-primary-deep'>{title}</Heading>
      {description && <p className='mt-2 max-w-md text-body text-ink-muted'>{description}</p>}
      {action && <div className='mt-8 flex flex-wrap justify-center gap-3'>{action}</div>}
    </div>
  );
}

// Trạng thái tải "êm": chỉ báo đang tải sau 400ms, và đã báo thì giữ ít nhất 500ms
// để màn hình không nháy.
export function useCalmLoading(loading: boolean, delayMs = 400, minMs = 500): boolean {
  const [shown, setShown] = useState(false);
  const [since, setSince] = useState(0);

  useEffect(() => {
    if (loading && !shown) {
      const t = setTimeout(() => {
        setShown(true);
        setSince(Date.now());
      }, delayMs);
      return () => clearTimeout(t);
    }
    if (!loading && shown) {
      const t = setTimeout(() => setShown(false), Math.max(0, minMs - (Date.now() - since)));
      return () => clearTimeout(t);
    }
  }, [loading, shown, since, delayMs, minMs]);

  return shown;
}
