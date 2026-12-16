import { describe, expect, it } from 'vitest';

import {
	homePathForRole,
	postLoginDestination,
	roleFromAccessToken,
} from '../roleHome';

describe('homePathForRole', () => {
  it('đưa vendor, admin vào khu của mình, còn lại về trang chủ', () => {
    expect(homePathForRole('VENDOR')).toBe('/vendors');
    expect(homePathForRole('ADMIN')).toBe('/admin');
    expect(homePathForRole('CUSTOMER')).toBe('/');
    expect(homePathForRole(null)).toBe('/');
  });
});

describe('postLoginDestination', () => {
  it('admin luôn vào trang quản trị, trừ khi đang mở dở một trang quản trị', () => {
    expect(postLoginDestination('ADMIN', undefined)).toBe('/admin');
    expect(postLoginDestination('ADMIN', '/')).toBe('/admin');
    expect(postLoginDestination('ADMIN', '/recipes/new')).toBe('/admin');
    expect(postLoginDestination('ADMIN', '/admin/users?page=2')).toBe(
      '/admin/users?page=2',
    );
    expect(postLoginDestination('ADMIN', '/vendors/orders')).toBe('/admin');
  });

  it('vendor luôn vào khu quản lý tiệm, trừ khi đang mở dở một trang của khu đó', () => {
    expect(postLoginDestination('VENDOR', '/')).toBe('/vendors');
    expect(postLoginDestination('VENDOR', '/recipes/new')).toBe('/vendors');
    expect(postLoginDestination('VENDOR', '/vendors/orders')).toBe(
      '/vendors/orders',
    );
    expect(postLoginDestination('VENDOR', '/vendors/storefronts/brand')).toBe(
      '/vendors/storefronts/brand',
    );
    expect(postLoginDestination('VENDOR', '/vendors/products/search')).toBe(
      '/vendors',
    );
    expect(postLoginDestination('VENDOR', '/admin')).toBe('/vendors');
  });

  it('người dùng thường quay lại trang đang xem, không vào khu vendor/admin', () => {
    expect(postLoginDestination('CUSTOMER', '/recipes/new')).toBe(
      '/recipes/new',
    );
    expect(
      postLoginDestination('CUSTOMER', '/vendors/products/search?q=bo'),
    ).toBe('/vendors/products/search?q=bo');
    expect(postLoginDestination('CUSTOMER', '/vendors')).toBe('/');
    expect(postLoginDestination('CUSTOMER', '/admin')).toBe('/');
    expect(postLoginDestination('CUSTOMER', '//evil.example')).toBe('/');
    expect(postLoginDestination('CUSTOMER', ['/a'])).toBe('/');
  });
});

describe('roleFromAccessToken', () => {
  const encode = (value: object) =>
    btoa(JSON.stringify(value))
      .replace(/\+/g, '-')
      .replace(/\//g, '_')
      .replace(/=+$/, '');

  it('đọc vai trò trong phần payload của JWT', () => {
    expect(
      roleFromAccessToken(`h.${encode({ id: 'x', role: 'ADMIN' })}.s`),
    ).toBe('ADMIN');
  });

  it('token hỏng hoặc thiếu thì trả null', () => {
    expect(roleFromAccessToken(undefined)).toBeNull();
    expect(roleFromAccessToken('abc')).toBeNull();
    expect(roleFromAccessToken('h.!!!.s')).toBeNull();
    expect(roleFromAccessToken(`h.${encode({ id: 'x' })}.s`)).toBeNull();
  });
});
