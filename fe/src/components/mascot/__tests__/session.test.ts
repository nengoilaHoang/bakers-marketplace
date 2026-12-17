import { describe, expect, it } from 'vitest';

import { onceInSession } from '../session';
import { fakeStorage } from './fakeStorage';

describe('onceInSession', () => {
  it('is true the first time and false after', () => {
    const s = fakeStorage();
    expect(onceInSession('greet', s)).toBe(true);
    expect(onceInSession('greet', s)).toBe(false);
    expect(onceInSession('other', s)).toBe(true);
  });

  it('is true without storage', () => {
    expect(onceInSession('greet', null)).toBe(true);
  });
});
