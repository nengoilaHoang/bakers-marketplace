import { describe, expect, it } from 'vitest';

import { pupilOffset } from '../eyeMath';

const box = { left: 0, top: 0, width: 100, height: 100 };

describe('pupilOffset', () => {
  it('points toward the target with length max', () => {
    const r = pupilOffset({ x: 0, y: 0 }, box, 6);
    expect(r.x).toBeCloseTo(-6 * Math.SQRT1_2);
    expect(r.y).toBeCloseTo(-6 * Math.SQRT1_2);
  });

  it('is zero when the target is at the centre of the box', () => {
    const r = pupilOffset({ x: 50, y: 50 }, box, 6);
    expect(r.x).toBeCloseTo(0);
    expect(r.y).toBeCloseTo(0);
  });

  it('never exceeds max for far targets', () => {
    const r = pupilOffset({ x: 10_000, y: -7_000 }, box, 6);
    expect(Math.hypot(r.x, r.y)).toBeLessThanOrEqual(6 + 1e-9);
  });

  it('scales down for targets close to the centre', () => {
    const r = pupilOffset({ x: 55, y: 50 }, box, 6);
    expect(r.x).toBeGreaterThan(0);
    expect(r.x).toBeLessThan(6);
  });
});
