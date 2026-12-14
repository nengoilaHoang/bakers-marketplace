import { describe, expect, it } from 'vitest';

import { DEFAULT_PREFS, readMascotPrefs, writeMascotPrefs } from '../prefs';
import { fakeStorage } from './fakeStorage';

describe('mascot prefs', () => {
  it('returns defaults without storage', () => {
    expect(readMascotPrefs(null)).toEqual(DEFAULT_PREFS);
  });

  it('returns defaults for broken JSON', () => {
    expect(readMascotPrefs(fakeStorage({ 'kien-tho-prefs': '{bad' }))).toEqual(DEFAULT_PREFS);
  });

  it('round-trips a written value', () => {
    const s = fakeStorage();
    writeMascotPrefs({ ...DEFAULT_PREFS, mode: 'minimized' }, s);
    expect(readMascotPrefs(s).mode).toBe('minimized');
  });

  it('ignores an unknown mode', () => {
    const s = fakeStorage({ 'kien-tho-prefs': JSON.stringify({ mode: 'party', greeted: true }) });
    const p = readMascotPrefs(s);
    expect(p.mode).toBe('shown');
    expect(p.greeted).toBe(true);
  });
});
