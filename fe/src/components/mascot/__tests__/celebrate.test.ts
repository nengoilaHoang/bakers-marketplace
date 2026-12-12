import { describe, expect, it, vi } from 'vitest';

import { celebrate } from '../celebrate';
import { fakeStorage } from './fakeStorage';

const noReduce = () => ({ matches: false });

describe('celebrate', () => {
  it('does not fire when reduced motion is requested', async () => {
    const fire = vi.fn();
    const fired = await celebrate('order', { matchMedia: () => ({ matches: true }), storage: fakeStorage(), fire });
    expect(fired).toBe(false);
    expect(fire).not.toHaveBeenCalled();
  });

  it('fires both sides once per session per kind', async () => {
    const fire = vi.fn();
    const storage = fakeStorage();
    expect(await celebrate('order', { matchMedia: noReduce, storage, fire })).toBe(true);
    expect(fire).toHaveBeenCalledTimes(2);
    expect(await celebrate('order', { matchMedia: noReduce, storage, fire })).toBe(false);
    expect(fire).toHaveBeenCalledTimes(2);
    expect(await celebrate('recipe-done', { matchMedia: noReduce, storage, fire })).toBe(true);
  });

  it('passes the confetti options from the plan', async () => {
    const fire = vi.fn();
    await celebrate('level-up', { matchMedia: noReduce, storage: fakeStorage(), fire });
    const [left, right] = fire.mock.calls.map((c) => c[0]);
    expect(left).toMatchObject({ particleCount: 60, angle: 60, origin: { x: 0.15, y: 0.7 }, disableForReducedMotion: true });
    expect(right).toMatchObject({ particleCount: 60, angle: 120, origin: { x: 0.85, y: 0.7 } });
  });
});
