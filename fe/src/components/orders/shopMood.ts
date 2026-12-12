import type { MascotExpression } from '@/components/mascot/types';

const BY_STAR: Record<1 | 2 | 3 | 4 | 5, MascotExpression> = {
  1: 'sad',
  2: 'worried',
  3: 'smile',
  4: 'happy',
  5: 'star',
};

// Mặt Kiến theo số sao đang chọn / đang rê: 1 mếu → 5 mắt sao. Chưa chọn (≤ 0) hoặc số lạ: cười.
export function expressionForStars(stars: number): MascotExpression {
  if (!Number.isFinite(stars) || stars <= 0) return 'smile';
  const star = Math.round(Math.min(5, Math.max(1, stars))) as 1 | 2 | 3 | 4 | 5;
  return BY_STAR[star];
}

// Vị trí xe giao hàng (phần trăm chiều ngang) trên thanh `count` bước chia đều: tâm của bước `index`.
export function truckProgress(index: number, count: number): number {
  if (count <= 0) return 0;
  const step = Math.min(count - 1, Math.max(0, index));
  return ((step + 0.5) / count) * 100;
}
