import { m } from 'motion/react';
import { useSyncExternalStore } from 'react';

import Mascot from '@/components/mascot/Mascot';

const noopSubscribe = () => () => {};

// Giờ địa phương của trình duyệt; null khi render phía server (tránh lệch giờ server/máy người dùng).
export function useLocalHour(): number | null {
  return useSyncExternalStore(
    noopSubscribe,
    () => new Date().getHours(),
    () => null,
  );
}

// Kiến nhỏ nhún nhảy cạnh chữ "Đang tải…". Giảm chuyển động: MotionConfig tắt nhún, Kiến đứng yên.
export function KienHopping() {
  return (
    <m.span
      aria-hidden
      className='inline-block origin-bottom'
      animate={{ y: [0, -7, 0, 0], scaleY: [1, 1.05, 0.94, 1] }}
      transition={{ duration: 0.7, repeat: Infinity, ease: 'easeInOut' }}
    >
      <Mascot size={44} expression='happy' prop='whisk-bowl' idle={false} className='h-auto w-11' />
    </m.span>
  );
}

// Kiến ngủ: hết bài để xem.
export function KienSleeping() {
  return <Mascot size={96} pose='sleep' expression='closed' className='h-auto w-24' />;
}
