import { describe, expect, it } from 'vitest';

import { expressionForStars, truckProgress } from '../shopMood';

describe('expressionForStars', () => {
  it('đổi mặt Kiến theo số sao: 1 mếu → 5 mắt sao', () => {
    expect(expressionForStars(1)).toBe('sad');
    expect(expressionForStars(2)).toBe('worried');
    expect(expressionForStars(3)).toBe('smile');
    expect(expressionForStars(4)).toBe('happy');
    expect(expressionForStars(5)).toBe('star');
  });

  it('chưa chọn sao hoặc số lạ thì cười bình thường', () => {
    expect(expressionForStars(0)).toBe('smile');
    expect(expressionForStars(Number.NaN)).toBe('smile');
    expect(expressionForStars(-3)).toBe('smile');
  });

  it('kẹp số ngoài khoảng về 1–5', () => {
    expect(expressionForStars(9)).toBe('star');
    expect(expressionForStars(0.6)).toBe('sad');
  });
});

describe('truckProgress', () => {
  it('xe đứng ở tâm bước hiện tại, tính theo phần trăm chiều ngang (5 cột đều nhau)', () => {
    expect(truckProgress(0, 5)).toBe(10);
    expect(truckProgress(2, 5)).toBe(50);
    expect(truckProgress(4, 5)).toBe(90);
  });

  it('bước không hợp lệ thì đứng ở bước đầu', () => {
    expect(truckProgress(-1, 5)).toBe(10);
    expect(truckProgress(7, 5)).toBe(90);
    expect(truckProgress(0, 0)).toBe(0);
  });
});
