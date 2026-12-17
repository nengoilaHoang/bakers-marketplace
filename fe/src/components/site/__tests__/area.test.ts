import { describe, expect, it } from 'vitest';

import { isCustomerArea, isQuietPath } from '../area';

describe('isCustomerArea', () => {
  it('is true for customer pages', () => {
    for (const p of [
      '/',
      '/recipes',
      '/recipes/abc',
      '/cart',
      '/khong-ton-tai',
      '/vendorsx',
    ])
      expect(isCustomerArea(p)).toBe(true);
  });
  it('is false for vendor, admin and storefront pages', () => {
    for (const p of [
      '/vendors',
      '/vendors/orders',
      '/admin',
      '/admin/users',
      '/store/abc',
      '/store',
    ])
      expect(isCustomerArea(p)).toBe(false);
  });
  it('ignores query and hash', () => {
    expect(isCustomerArea('/admin?tab=1')).toBe(false);
    expect(isCustomerArea('/recipes#top')).toBe(true);
  });
});

describe('isCustomerArea — vendor pages outside /vendors', () => {
  it('treats /vendors/storefronts (vendor brand editor) as vendor area', () => {
    expect(isCustomerArea('/vendors/storefronts/brand')).toBe(false);
    expect(isCustomerArea('/vendors/storefronts')).toBe(false);
  });
});

describe('isQuietPath', () => {
  it('is quiet on checkout and payment result pages', () => {
    expect(isQuietPath('/checkout')).toBe(true);
    expect(isQuietPath('/payments/vnpay/return')).toBe(true);
    expect(isQuietPath('/recipes')).toBe(false);
  });
});
