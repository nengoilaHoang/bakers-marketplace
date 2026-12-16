import type { MascotExpression } from '@/components/mascot/types';

const BY_STAR: Record<1 | 2 | 3 | 4 | 5, MascotExpression> = {
  1: 'sad',
  2: 'worried',
  3: 'smile',
  4: 'happy',
  5: 'star',
};

// Mặt Kiến theo điểm đang chấm/rê: 1 mếu → 5 mắt sao. Chưa chấm (≤ 0) hoặc số không hợp lệ: mặt cười.
export function expressionForScore(score: number): MascotExpression {
  if (!Number.isFinite(score) || score <= 0) return 'smile';
  const star = Math.round(Math.min(5, Math.max(1, score))) as 1 | 2 | 3 | 4 | 5;
  return BY_STAR[star];
}
