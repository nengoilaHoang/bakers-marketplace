import { describe, expect, it } from 'vitest';

import { FIDGET_FIRST_MS, FIDGET_GAP_MS, fidgetsFor, nextFidgetDelay, pickFidget } from '../fidget';

// rand() luôn trả cùng một số: chọn phần tử đầu (0) hoặc cuối (0.999).
const fixed = (n: number) => () => n;

describe('fidgetsFor', () => {
  it('lets a sleeping ant only breathe', () => {
    expect(fidgetsFor('sleep', { canLook: true })).toEqual([]);
  });

  it('keeps hands over the eyes: only the antennae move', () => {
    expect(fidgetsFor('cover-eyes', { canLook: true })).toEqual(['antenna']);
    expect(fidgetsFor('peek', { canLook: true })).toEqual(['antenna']);
  });

  it('does not wave the arm that is already waving', () => {
    expect(fidgetsFor('wave', { canLook: true })).not.toContain('wave-once');
  });

  it('gives an idle ant the full set', () => {
    expect(fidgetsFor('idle', { canLook: true })).toEqual(
      expect.arrayContaining(['look', 'tilt', 'hop', 'wave-once', 'antenna', 'stretch', 'giggle']),
    );
  });

  it('skips looking around when the gaze is set by the page', () => {
    expect(fidgetsFor('idle', { canLook: false })).not.toContain('look');
  });
});

describe('pickFidget', () => {
  it('returns null when the pose has no fidget', () => {
    expect(pickFidget('sleep', { canLook: true }, fixed(0.5))).toBeNull();
  });

  it('never repeats the previous fidget when there is another choice', () => {
    const all = fidgetsFor('idle', { canLook: true });
    for (let i = 0; i < all.length; i++) {
      const r = fixed(i / all.length);
      const first = pickFidget('idle', { canLook: true }, r);
      expect(pickFidget('idle', { canLook: true }, r, first)).not.toBe(first);
    }
  });

  it('repeats when it is the only choice', () => {
    expect(pickFidget('peek', { canLook: true }, fixed(0), 'antenna')).toBe('antenna');
  });
});

describe('nextFidgetDelay', () => {
  it('waits 4–9s between fidgets', () => {
    expect(nextFidgetDelay(fixed(0))).toBe(FIDGET_GAP_MS[0]);
    expect(nextFidgetDelay(fixed(0.999))).toBeLessThan(FIDGET_GAP_MS[1]);
    expect(FIDGET_GAP_MS).toEqual([4000, 9000]);
  });

  it('starts sooner the first time (1.5–4s)', () => {
    expect(nextFidgetDelay(fixed(0), true)).toBe(FIDGET_FIRST_MS[0]);
    expect(nextFidgetDelay(fixed(0.999), true)).toBeLessThan(FIDGET_FIRST_MS[1]);
    expect(FIDGET_FIRST_MS).toEqual([1500, 4000]);
  });
});
