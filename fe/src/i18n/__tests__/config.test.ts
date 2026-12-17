import { describe, expect, it } from 'vitest';

import { localeFromCookieHeader, resolveLocale } from '../config';

describe('resolveLocale', () => {
  it('nhận vi và en', () => {
    expect(resolveLocale('en')).toBe('en');
    expect(resolveLocale('vi')).toBe('vi');
  });

  it('giá trị lạ hoặc trống thì về vi', () => {
    expect(resolveLocale('fr')).toBe('vi');
    expect(resolveLocale(undefined)).toBe('vi');
    expect(resolveLocale(null)).toBe('vi');
  });
});

describe('localeFromCookieHeader', () => {
  it('đọc NEXT_LOCALE trong chuỗi cookie', () => {
    expect(localeFromCookieHeader('a=1; NEXT_LOCALE=en')).toBe('en');
    expect(localeFromCookieHeader('NEXT_LOCALE=en; b=2')).toBe('en');
  });

  it('không có cookie thì về vi', () => {
    expect(localeFromCookieHeader(undefined)).toBe('vi');
    expect(localeFromCookieHeader('XNEXT_LOCALE=en')).toBe('vi');
  });
});
