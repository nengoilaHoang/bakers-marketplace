// Mảng minh hoạ trang đăng nhập / đăng ký: đĩa ren peach, Kiến ở giữa, vài món đồ làm bánh
// vẽ bằng SVG màu token. Toàn bộ là trang trí (aria-hidden).
import type { ReactNode } from 'react';

import { RollingPin, Sprinkles, Wheat, Whisk } from '@/components/decor/BakingDoodles';
import { tk } from '@/components/mascot/parts';
import { cn } from '@/lib/cn';

// Đĩa lót bánh: nền peach nhạt, viền chấm trắng kiểu giấy ren.
function Doily({ className }: { className?: string }) {
  return (
    <svg viewBox='0 0 200 200' aria-hidden focusable='false' className={className}>
      <circle cx={100} cy={100} r={96} fill={tk('peach-100')} />
      <circle cx={100} cy={100} r={92} fill='none' stroke={tk('white')} strokeWidth={5} strokeLinecap='round' strokeDasharray='0 11' />
      <circle cx={100} cy={100} r={80} fill='none' stroke={tk('peach-300')} strokeWidth={1.5} />
    </svg>
  );
}

type AuthArtProps = Readonly<{
  mascot: ReactNode;
  // band: dải ngang thấp (đầu form dài / mobile). panel: cột minh hoạ cao ở desktop.
  variant?: 'panel' | 'band';
  className?: string;
}>;

// Cột minh hoạ (desktop) — trên mobile thu thành dải thấp, Kiến nhỏ ngồi trên mép form.
export default function AuthArt({ mascot, variant = 'panel', className }: AuthArtProps) {
  const band = variant === 'band';
  return (
    <div
      aria-hidden
      className={cn(
        'relative isolate flex justify-center overflow-hidden bg-highlight-soft',
        band ? 'items-end pt-5' : 'items-end pt-6 lg:items-center lg:py-14',
        className,
      )}
    >
      {!band && (
        <>
          <RollingPin className='absolute top-10 -left-6 hidden w-40 lg:block' />
          <Wheat className='absolute top-8 right-8 hidden w-12 lg:block' />
          <Sprinkles className='absolute bottom-24 left-8 hidden w-28 lg:block' />
          <Whisk className='absolute -right-2 bottom-8 hidden w-16 lg:block' />
        </>
      )}
      <Sprinkles className={cn('absolute w-24 opacity-80', band ? 'top-3 right-6' : 'top-4 right-5 lg:hidden')} />
      <div className={cn('relative grid place-items-center', band ? 'w-28 sm:w-36' : 'w-28 lg:w-64')}>
        <Doily
          className={cn(
            'absolute -z-10',
            band ? 'top-2 size-32 sm:size-44' : 'top-2 size-32 lg:top-auto lg:size-80',
          )}
        />
        <div className='w-full [&>svg]:h-auto [&>svg]:w-full'>{mascot}</div>
      </div>
    </div>
  );
}
