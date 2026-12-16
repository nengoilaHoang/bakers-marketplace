import { m } from 'motion/react';

import Mascot from '@/components/mascot/Mascot';
import { onceInSession } from '@/components/mascot/session';
import { bumpCartLink } from '@/components/ui/CartLink';

import { KIEN_PARCEL } from './kienShop';

export type Flight = { key: number; from: { x: number; y: number }; to: { x: number; y: number } };

const SIZE = 56;

// Gọi trong handler "Thêm vào giỏ": lần đầu mỗi phiên (và không giảm chuyển động) trả về đường bay
// từ nút tới icon giỏ trên header; các lần sau chỉ cho số trên giỏ nảy rồi trả về null.
export function startCartFlight(from: HTMLElement | null, key: number): Flight | null {
  const target = document.querySelector<HTMLElement>("header a[href='/cart']");
  const reduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  // Icon giỏ đã cuộn khỏi màn hình (header chỉ dính từ lg): không bay, cũng không tiêu lượt bay của phiên.
  const b = target?.getBoundingClientRect();
  const targetVisible = b != null && b.bottom > 0 && b.top < window.innerHeight;
  if (!from || !targetVisible || reduced || !onceInSession('shop:cart-flight')) {
    bumpCartLink();
    return null;
  }
  const a = from.getBoundingClientRect();
  return {
    key,
    from: { x: a.left + a.width / 2 - SIZE / 2, y: a.top - SIZE * 0.6 },
    to: { x: b.left + b.width / 2 - SIZE / 2, y: b.top + b.height / 2 - SIZE / 2 },
  };
}

// Kiến nhỏ vác hộp hàng bay vòng cung vào icon giỏ (≤ 0,9 giây, không chặn bấm), tới nơi thì số trên giỏ nảy.
export default function CartFlight({ flight, onDone }: Readonly<{ flight: Flight | null; onDone: () => void }>) {
  if (!flight) return null;
  const { from, to } = flight;
  // Đỉnh vòng cung cao hơn điểm thấp nhất nhưng không lọt khỏi mép trên màn hình.
  const peak = Math.max(0, Math.min(from.y, to.y) - 90);

  return (
    <m.div
      key={flight.key}
      aria-hidden
      className='pointer-events-none fixed top-0 left-0 z-50'
      initial={{ x: from.x, y: from.y, scale: 0.6, opacity: 0, rotate: 0 }}
      animate={{
        x: [from.x, (from.x + to.x) / 2, to.x],
        y: [from.y, peak, to.y],
        scale: [0.6, 1, 0.35],
        opacity: [0, 1, 1, 1, 1, 0],
        rotate: [0, -8, 12],
      }}
      transition={{ duration: 0.85, ease: 'easeInOut' }}
      onAnimationComplete={() => {
        bumpCartLink();
        onDone();
      }}
    >
      <Mascot size={SIZE} holding={KIEN_PARCEL} expression='happy' idle={false} />
    </m.div>
  );
}
