import { describe, expect, it } from 'vitest';

import { cssColorToHex } from '../colors';

describe('cssColorToHex', () => {
  it('converts space-separated rgb()', () => {
    expect(cssColorToHex('rgb(239 149 157)')).toBe('#ef959d');
  });
  it('converts comma rgb()', () => {
    expect(cssColorToHex('rgb(105, 88, 95)')).toBe('#69585f');
  });
  it('expands short hex and lowercases', () => {
    expect(cssColorToHex('#ABC')).toBe('#aabbcc');
  });
  it('keeps long hex', () => {
    expect(cssColorToHex(' #EF959D ')).toBe('#ef959d');
  });
  it('rejects other formats', () => {
    expect(cssColorToHex('oklch(1 0 0)')).toBeNull();
    expect(cssColorToHex('')).toBeNull();
  });
});
