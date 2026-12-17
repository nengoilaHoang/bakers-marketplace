import type confetti from 'canvas-confetti';

import { readTokenHex } from './colors';
import { onceInSession } from './session';

export type CelebrateKind = 'order' | 'recipe-done' | 'level-up' | 'email-verified' | 'published';

// Chỉ cần phần "bắn" của canvas-confetti (test truyền hàm giả).
type Fire = (options: confetti.Options) => unknown;

type CelebrateOptions = {
  // Điểm bắn (0–1 theo màn hình). Bỏ trống: bắn từ hai bên dưới màn hình.
  origin?: { x: number; y: number };
  matchMedia?: (query: string) => { matches: boolean };
  storage?: Storage | null;
  fire?: Fire;
};

const TOKENS = ['--color-rose-500', '--color-sage-500', '--color-peach-500', '--color-plum-500', '--color-khaki-500'];

// Bắn pháo giấy màu token. Mỗi loại tối đa 1 lần/phiên; không bắn khi người dùng giảm chuyển động.
// Trả về true nếu đã bắn. canvas-confetti chỉ tải khi cần.
export async function celebrate(kind: CelebrateKind, opts: CelebrateOptions = {}): Promise<boolean> {
  const mm = opts.matchMedia ?? (typeof window !== 'undefined' ? window.matchMedia.bind(window) : null);
  if (!mm || mm('(prefers-reduced-motion: reduce)').matches) return false;
  if (!onceInSession(`celebrate:${kind}`, opts.storage)) return false;

  const fire = opts.fire ?? (await import('canvas-confetti')).default;
  const colors = readTokenHex(TOKENS);
  const base = { particleCount: 60, spread: 70, startVelocity: 45, ticks: 220, disableForReducedMotion: true, ...(colors.length ? { colors } : {}) };
  const left = opts.origin ?? { x: 0.15, y: 0.7 };
  const right = opts.origin ?? { x: 0.85, y: 0.7 };
  void fire({ ...base, angle: 60, origin: left });
  void fire({ ...base, angle: 120, origin: right });
  return true;
}
