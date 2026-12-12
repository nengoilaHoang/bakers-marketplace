import type { MascotPose } from './types';

// Động tác vặt Kiến tự làm khi đứng rảnh, để trông "sống" thay vì đứng đơ.
export type Fidget = 'look' | 'tilt' | 'hop' | 'wave-once' | 'antenna' | 'stretch' | 'giggle';

// Khoảng chờ giữa hai động tác (ms); lần đầu sớm hơn để người xem kịp thấy.
export const FIDGET_GAP_MS = [4000, 9000] as const;
export const FIDGET_FIRST_MS = [1500, 4000] as const;

const FULL: Fidget[] = ['look', 'tilt', 'hop', 'wave-once', 'antenna', 'stretch', 'giggle'];

// canLook: trang không tự đặt hướng nhìn (không track / lookAt) thì Kiến mới được liếc quanh.
export function fidgetsFor(pose: MascotPose, { canLook }: { canLook: boolean }): Fidget[] {
  let pool: Fidget[];
  switch (pose) {
    case 'sleep':
      return [];
    case 'cover-eyes':
    case 'peek':
      return ['antenna'];
    case 'wave':
      pool = FULL.filter((f) => f !== 'wave-once');
      break;
    default:
      pool = FULL;
  }
  return canLook ? pool : pool.filter((f) => f !== 'look');
}

export function pickFidget(
  pose: MascotPose,
  opts: { canLook: boolean },
  rand: () => number = Math.random,
  previous: Fidget | null = null,
): Fidget | null {
  const all = fidgetsFor(pose, opts);
  if (all.length === 0) return null;
  const pool = all.length > 1 && previous ? all.filter((f) => f !== previous) : all;
  return pool[Math.min(pool.length - 1, Math.floor(rand() * pool.length))];
}

export function nextFidgetDelay(rand: () => number = Math.random, first = false): number {
  const [min, max] = first ? FIDGET_FIRST_MS : FIDGET_GAP_MS;
  return Math.round(min + rand() * (max - min));
}
