import { useEffect, useState } from 'react';

const BLINK_MS = 140;
const DOUBLE_GAP_MS = 120;

// true trong 140ms mỗi lần chớp. Lịch ngẫu nhiên 2–6s, 15% chớp đôi.
// Chỉ chạy sau khi mount (SSR luôn mắt mở) và dừng khi tab ẩn hoặc `enabled` = false.
export function useBlink(enabled = true): boolean {
  const [blinking, setBlinking] = useState(false);

  useEffect(() => {
    if (!enabled) return;
    const timers = new Set<ReturnType<typeof setTimeout>>();
    const later = (fn: () => void, ms: number) => {
      const t = setTimeout(() => {
        timers.delete(t);
        fn();
      }, ms);
      timers.add(t);
    };
    const blinkOnce = (then?: () => void) => {
      setBlinking(true);
      later(() => {
        setBlinking(false);
        then?.();
      }, BLINK_MS);
    };
    const schedule = () => {
      later(() => {
        if (document.hidden) return schedule();
        if (Math.random() < 0.15) blinkOnce(() => later(() => blinkOnce(schedule), DOUBLE_GAP_MS));
        else blinkOnce(schedule);
      }, 2000 + Math.random() * 4000);
    };
    schedule();
    return () => {
      timers.forEach(clearTimeout);
      setBlinking(false);
    };
  }, [enabled]);

  return blinking;
}
