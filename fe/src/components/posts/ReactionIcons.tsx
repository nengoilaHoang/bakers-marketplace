import { m } from 'motion/react';
import { useState } from 'react';

import { SPRINGS } from '@/components/mascot/springs';
import Icon from '@/components/ui/Icon';

// Đếm số lần bấm để chạy lại hiệu ứng nhỏ trên icon (state chỉ phục vụ animation).
// key = 0: chưa bấm lần nào → không chạy hiệu ứng lúc vừa hiện.
export function usePulse() {
  const [key, setKey] = useState(0);
  return { key, fire: () => setKey((value) => value + 1) };
}

type ReactionIconProps = Readonly<{ filled: boolean; pulse: number; className?: string }>;

// Tim: mỗi lần bấm thì nảy (SPRINGS.pop). Thao tác lặp nên chỉ là hiệu ứng nhỏ trên icon.
// Chạy ngay lúc bấm (không đợi API) để phản hồi tức thì.
export function HeartIcon({ filled, pulse, className }: ReactionIconProps) {
  return (
    <m.span
      key={pulse}
      aria-hidden
      className='inline-grid place-items-center'
      initial={pulse ? { scale: 0.55 } : false}
      animate={{ scale: 1 }}
      transition={SPRINGS.pop}
    >
      <Icon name='heart' fill={filled ? 'currentColor' : 'none'} className={className} />
    </m.span>
  );
}

// Dấu lưu: bấm lưu thì "rơi" nhẹ vào chỗ, như được cất vào túi.
export function BookmarkIcon({ filled, pulse, className }: ReactionIconProps) {
  return (
    <m.span
      key={pulse}
      aria-hidden
      className='inline-grid place-items-center'
      initial={pulse ? { y: -7, scaleY: 1.2 } : false}
      animate={{ y: 0, scaleY: 1 }}
      transition={SPRINGS.pop}
    >
      <Icon name='bookmark' fill={filled ? 'currentColor' : 'none'} className={className} />
    </m.span>
  );
}
