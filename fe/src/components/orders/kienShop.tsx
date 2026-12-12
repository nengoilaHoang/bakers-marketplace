import { m } from 'motion/react';
import type { ReactNode } from 'react';

import Mascot, { type MascotProps } from '@/components/mascot/Mascot';
import { SPRINGS } from '@/components/mascot/springs';
import { cn } from '@/lib/cn';

// Đồ tự vẽ cho Kiến cầm ở khu mua hàng (prop `holding` của <Mascot>). Gốc toạ độ = bàn tay,
// vẽ hướng lên trên; viền neutral-700 dày như thân Kiến, chỉ dùng màu token.
const LINE = 'var(--color-neutral-700)';
const tk = (name: string) => `var(--color-${name})`;

// Lật trang lịch quanh mép trên (vị trí/biến hình, không phải màu).
const FLIP_ORIGIN = { originX: 0.5, originY: 0, transformBox: 'fill-box' } as const;

// Giỏ mây rỗng: giỏ hàng trống.
export const KIEN_BASKET = (
  <g transform='rotate(-6) scale(1.25)'>
    <path d='M -24,-34 C -24,-74 24,-74 24,-34' fill='none' stroke={LINE} strokeWidth={5.5} strokeLinecap='round' />
    <path
      d='M -34,-36 L 34,-36 L 26,-4 Q 0,4 -26,-4 Z'
      fill={tk('khaki-300')}
      stroke={LINE}
      strokeWidth={5}
      strokeLinejoin='round'
    />
    <path d='M -20,-28 L -16,-8 M 0,-28 V -4 M 20,-28 L 16,-8 M -28,-20 H 28' stroke={tk('khaki-700')} strokeWidth={3} strokeLinecap='round' />
    <rect x={-38} y={-44} width={76} height={11} rx={5.5} fill={tk('khaki-500')} stroke={LINE} strokeWidth={5} />
  </g>
);

// Hộp quà nhỏ có dây rose: Kiến vác món hàng bay vào giỏ.
export const KIEN_PARCEL = (
  <g transform='rotate(-4)'>
    <rect x={-28} y={-54} width={56} height={46} rx={6} fill={tk('peach-500')} stroke={LINE} strokeWidth={5} />
    <path d='M 0,-54 V -8 M -28,-34 H 28' stroke={tk('rose-500')} strokeWidth={6} />
    <path d='M 0,-56 C -14,-72 -24,-58 -6,-54 M 0,-56 C 14,-72 24,-58 6,-54' fill='none' stroke={LINE} strokeWidth={4} strokeLinecap='round' />
  </g>
);

// Đồng hồ báo thức: chờ tiệm duyệt đơn.
export const KIEN_CLOCK = (
  <g transform='scale(1.35)'>
    <path d='M -22,-62 L -30,-70 M 22,-62 L 30,-70' stroke={LINE} strokeWidth={6} strokeLinecap='round' />
    <circle cx={-20} cy={-62} r={8} fill={tk('rose-500')} stroke={LINE} strokeWidth={4} />
    <circle cx={20} cy={-62} r={8} fill={tk('rose-500')} stroke={LINE} strokeWidth={4} />
    <circle cx={0} cy={-36} r={26} fill={tk('neutral-50')} stroke={LINE} strokeWidth={5.5} />
    <path d='M 0,-36 V -52 M 0,-36 L 12,-30' stroke={LINE} strokeWidth={4.5} strokeLinecap='round' />
    <circle cx={0} cy={-36} r={3} fill={LINE} />
    <path d='M -16,-10 L -20,-4 M 16,-10 L 20,-4' stroke={LINE} strokeWidth={5} strokeLinecap='round' />
  </g>
);

// Lịch để bàn, tờ trên cùng lật liên tục (giảm chuyển động thì đứng yên): đặt định kỳ.
export const KIEN_CALENDAR = (
  <g transform='rotate(-6)'>
    <rect x={-32} y={-74} width={64} height={64} rx={8} fill={tk('neutral-50')} stroke={LINE} strokeWidth={5} />
    <path d='M -16,-46 H -8 M -2,-46 H 6 M 12,-46 H 20 M -16,-34 H -8 M -2,-34 H 6 M 12,-34 H 20 M -16,-22 H -8 M -2,-22 H 6' stroke={tk('khaki-700')} strokeWidth={4} strokeLinecap='round' />
    <circle cx={16} cy={-22} r={6} fill={tk('rose-300')} stroke={LINE} strokeWidth={3} />
    <m.rect
      x={-32}
      y={-74}
      width={64}
      height={18}
      rx={6}
      fill={tk('rose-500')}
      stroke={LINE}
      strokeWidth={5}
      style={FLIP_ORIGIN}
      animate={{ scaleY: [1, 1, -1, -1, 1] }}
      transition={{ duration: 3.2, times: [0, 0.55, 0.7, 0.9, 1], repeat: Infinity, ease: 'easeInOut' }}
    />
    <path d='M -18,-80 V -68 M 18,-80 V -68' stroke={LINE} strokeWidth={5} strokeLinecap='round' />
  </g>
);

// Ống heo đất có đồng xu: thống kê chi tiêu.
export const KIEN_PIGGY = (
  <g transform='translate(6 0) scale(1.3)'>
    <circle cx={0} cy={-74} r={9} fill={tk('khaki-400')} stroke={LINE} strokeWidth={4} />
    <path d='M -3,-74 H 3' stroke={tk('khaki-700')} strokeWidth={3} strokeLinecap='round' />
    <path d='M -20,-52 L -14,-62 L -8,-52 Z' fill={tk('rose-300')} stroke={LINE} strokeWidth={4} strokeLinejoin='round' />
    <ellipse cx={0} cy={-34} rx={34} ry={24} fill={tk('rose-300')} stroke={LINE} strokeWidth={5} />
    <rect x={-8} y={-60} width={16} height={5} rx={2.5} fill={LINE} />
    <ellipse cx={34} cy={-36} rx={8} ry={10} fill={tk('rose-200')} stroke={LINE} strokeWidth={4} />
    <circle cx={32} cy={-38} r={1.8} fill={LINE} />
    <circle cx={36} cy={-34} r={1.8} fill={LINE} />
    <circle cx={18} cy={-44} r={3} fill={LINE} />
    <path d='M -22,-14 V -6 M 14,-14 V -6' stroke={LINE} strokeWidth={7} strokeLinecap='round' />
    <path d='M -34,-38 C -44,-40 -44,-30 -38,-30' fill='none' stroke={LINE} strokeWidth={3.5} strokeLinecap='round' />
  </g>
);

type ShopEmptyProps = Readonly<{
  title: ReactNode;
  description?: ReactNode;
  // Câu Kiến nói (chữ thật trong DOM, bong bóng nhỏ cạnh Kiến).
  line?: string;
  kien?: Omit<MascotProps, 'size' | 'className' | 'ref'>;
  action?: ReactNode;
  as?: 'h1' | 'h2' | 'h3';
  className?: string;
}>;

// Trạng thái rỗng khu mua hàng: thẻ trắng, Kiến + tiêu đề + mô tả + một hướng làm tiếp.
export function ShopEmpty({ title, description, line, kien, action, as: Heading = 'h2', className }: ShopEmptyProps) {
  return (
    <section className={cn('flex flex-col items-center rounded-card bg-card px-6 py-12 text-center shadow-rest', className)}>
      <div className='flex items-end gap-1'>
        <Mascot size={128} {...kien} className='h-auto w-28 sm:w-32' />
        {line && (
          <p className='mb-16 max-w-44 rounded-t-card rounded-br-card rounded-bl-tick bg-highlight-soft px-3.5 py-2 text-left text-caption font-medium text-primary-deep'>
            {line}
          </p>
        )}
      </div>
      <Heading className='mt-4 font-heading text-h4 font-semibold text-primary-deep'>{title}</Heading>
      {description && <p className='mt-2 max-w-md text-body-sm text-ink-muted'>{description}</p>}
      {action && <div className='mt-6 flex flex-wrap justify-center gap-3'>{action}</div>}
    </section>
  );
}

// Kiến nhỏ bật lên một lần khi khối được gắn (lò xo pop), dùng cạnh banner / tiêu đề.
export function KienPop({ className, ...kien }: Omit<MascotProps, 'ref'>) {
  return (
    <m.div
      aria-hidden
      className={cn('shrink-0', className)}
      initial={{ scale: 0.6, opacity: 0, y: 8 }}
      animate={{ scale: 1, opacity: 1, y: 0 }}
      transition={SPRINGS.pop}
    >
      <Mascot {...kien} />
    </m.div>
  );
}
