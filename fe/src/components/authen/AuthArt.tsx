// Mảng minh hoạ trang đăng nhập / đăng ký: đĩa ren peach, Kiến ở giữa, vài món đồ làm bánh
// vẽ bằng SVG màu token. Toàn bộ là trang trí (aria-hidden).
import type { ReactNode } from 'react';

import { tk } from '@/components/mascot/parts';
import { cn } from '@/lib/cn';

const STROKE = tk('plum-700');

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

function RollingPin({ className }: { className?: string }) {
  return (
    <svg viewBox='0 0 180 60' aria-hidden focusable='false' className={className}>
      <g transform='rotate(-14 90 30)' stroke={STROKE} strokeWidth={3} strokeLinejoin='round'>
        <rect x={6} y={23} width={34} height={14} rx={7} fill={tk('khaki-400')} />
        <rect x={140} y={23} width={34} height={14} rx={7} fill={tk('khaki-400')} />
        <rect x={34} y={12} width={112} height={36} rx={14} fill={tk('khaki-200')} />
        <path d='M 52,22 L 128,22' stroke={tk('white')} strokeWidth={4} strokeLinecap='round' opacity={0.8} />
      </g>
    </svg>
  );
}

function Whisk({ className }: { className?: string }) {
  return (
    <svg viewBox='0 0 80 170' aria-hidden focusable='false' className={className}>
      <g transform='rotate(18 40 90)' fill='none' stroke={STROKE} strokeWidth={3} strokeLinecap='round'>
        <path d='M 40,104 C 8,74 12,18 40,8 C 68,18 72,74 40,104' />
        <path d='M 40,104 C 24,74 26,22 40,8 C 54,22 56,74 40,104' />
        <path d='M 40,104 L 40,8' />
        <rect x={33} y={100} width={14} height={62} rx={7} fill={tk('rose-300')} />
      </g>
    </svg>
  );
}

function Wheat({ className }: { className?: string }) {
  const grains = [0, 1, 2, 3];
  return (
    <svg viewBox='0 0 70 160' aria-hidden focusable='false' className={className}>
      <g transform='rotate(-10 35 80)'>
        <path d='M 35,156 C 35,110 35,60 35,24' fill='none' stroke={STROKE} strokeWidth={3} strokeLinecap='round' />
        {grains.map((i) => (
          <g key={i} fill={tk('khaki-500')} stroke={STROKE} strokeWidth={2.5}>
            <ellipse cx={24} cy={44 + i * 22} rx={8} ry={14} transform={`rotate(-30 24 ${44 + i * 22})`} />
            <ellipse cx={46} cy={44 + i * 22} rx={8} ry={14} transform={`rotate(30 46 ${44 + i * 22})`} />
          </g>
        ))}
        <ellipse cx={35} cy={22} rx={8} ry={15} fill={tk('khaki-500')} stroke={STROKE} strokeWidth={2.5} />
      </g>
    </svg>
  );
}

// Cốm rắc bánh: vài vạch tròn đầu, màu pastel của bảng màu.
function Sprinkles({ className }: { className?: string }) {
  const bits = [
    { x: 14, y: 20, r: -30, c: 'rose-400' },
    { x: 58, y: 10, r: 20, c: 'sage-500' },
    { x: 96, y: 34, r: -60, c: 'peach-500' },
    { x: 30, y: 62, r: 45, c: 'plum-300' },
    { x: 80, y: 76, r: -10, c: 'rose-300' },
    { x: 118, y: 64, r: 70, c: 'sage-400' },
  ];
  return (
    <svg viewBox='0 0 140 96' aria-hidden focusable='false' className={className}>
      {bits.map((bit) => (
        <rect
          key={`${bit.x}-${bit.y}`}
          x={bit.x - 9}
          y={bit.y - 3.5}
          width={18}
          height={7}
          rx={3.5}
          fill={tk(bit.c)}
          transform={`rotate(${bit.r} ${bit.x} ${bit.y})`}
        />
      ))}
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
