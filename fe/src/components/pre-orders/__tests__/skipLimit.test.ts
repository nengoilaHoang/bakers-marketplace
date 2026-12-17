import { describe, expect, it } from 'vitest';

import { maxSkippedCycles, skipsLeft } from '../skipLimit';

describe('maxSkippedCycles', () => {
  it('cho bỏ qua một phần ba số kỳ, làm tròn lên', () => {
    expect(maxSkippedCycles(3)).toBe(1);
    expect(maxSkippedCycles(4)).toBe(2);
    expect(maxSkippedCycles(5)).toBe(2);
    expect(maxSkippedCycles(6)).toBe(2);
    expect(maxSkippedCycles(12)).toBe(4);
    expect(maxSkippedCycles(24)).toBe(8);
  });

  it('gói ngắn vẫn được bỏ qua ít nhất 1 kỳ', () => {
    expect(maxSkippedCycles(1)).toBe(1);
    expect(maxSkippedCycles(2)).toBe(1);
  });
});

describe('skipsLeft', () => {
  it('trừ các kỳ đã bỏ qua, không xuống dưới 0', () => {
    const cycles = (statuses: string[]) => statuses.map((currentStatus) => ({ currentStatus }));

    expect(skipsLeft(cycles(['SCHEDULED', 'SCHEDULED', 'SCHEDULED', 'SCHEDULED', 'SCHEDULED']))).toBe(2);
    expect(skipsLeft(cycles(['ORDER_CREATED', 'SKIPPED', 'SCHEDULED', 'SCHEDULED', 'SCHEDULED']))).toBe(1);
    expect(skipsLeft(cycles(['SKIPPED', 'SKIPPED', 'SCHEDULED', 'SCHEDULED', 'SCHEDULED']))).toBe(0);
    expect(skipsLeft(cycles(['SKIPPED', 'SCHEDULED']))).toBe(0);
  });
});
