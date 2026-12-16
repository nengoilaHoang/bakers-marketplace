import { describe, expect, it } from 'vitest';

import { expressionForScore } from '../detail/ratingMood';

describe('expressionForScore', () => {
  it('đổi mặt Kiến theo từng mức sao', () => {
    expect(expressionForScore(1)).toBe('sad');
    expect(expressionForScore(2)).toBe('worried');
    expect(expressionForScore(3)).toBe('smile');
    expect(expressionForScore(4)).toBe('happy');
    expect(expressionForScore(5)).toBe('star');
  });

  it('điểm lẻ làm tròn về mức gần nhất', () => {
    expect(expressionForScore(1.4)).toBe('sad');
    expect(expressionForScore(1.5)).toBe('worried');
    expect(expressionForScore(3.7)).toBe('happy');
    expect(expressionForScore(4.5)).toBe('star');
  });

  it('chưa chấm (0), NaN, vô cực hoặc số âm thì giữ mặt cười mặc định', () => {
    expect(expressionForScore(0)).toBe('smile');
    expect(expressionForScore(Number.NaN)).toBe('smile');
    expect(expressionForScore(Number.POSITIVE_INFINITY)).toBe('smile');
    expect(expressionForScore(-3)).toBe('smile');
  });

  it('ngoài khoảng 1–5 thì kẹp lại', () => {
    expect(expressionForScore(0.3)).toBe('sad');
    expect(expressionForScore(9)).toBe('star');
  });
});
