// Mọi chuỗi giao diện, gộp theo ngôn ngữ. Mỗi khu (namespace) một file JSON; bản vi là gốc.
import viCommon from './vi/common.json';
import viAuth from './vi/auth.json';
import viShop from './vi/shop.json';
import viCommunity from './vi/community.json';
import viVendor from './vi/vendor.json';
import viVendorHelp from './vi/vendorHelp.json';
import viAdmin from './vi/admin.json';
import viMascot from './vi/mascot.json';
import viStorefront from './vi/storefront.json';
import enCommon from './en/common.json';
import enAuth from './en/auth.json';
import enShop from './en/shop.json';
import enCommunity from './en/community.json';
import enVendor from './en/vendor.json';
import enVendorHelp from './en/vendorHelp.json';
import enAdmin from './en/admin.json';
import enMascot from './en/mascot.json';
import enStorefront from './en/storefront.json';

import type { Locale } from '../config';

const vi = {
  common: viCommon,
  auth: viAuth,
  shop: viShop,
  community: viCommunity,
  vendor: viVendor,
  vendorHelp: viVendorHelp,
  admin: viAdmin,
  mascot: viMascot,
  storefront: viStorefront,
};

export type Messages = typeof vi;

// en phải có đúng bộ key như vi (test messages.test.ts kiểm)
const en: Messages = {
  common: enCommon as Messages['common'],
  auth: enAuth as Messages['auth'],
  shop: enShop as Messages['shop'],
  community: enCommunity as Messages['community'],
  vendor: enVendor as Messages['vendor'],
  vendorHelp: enVendorHelp as Messages['vendorHelp'],
  admin: enAdmin as Messages['admin'],
  mascot: enMascot as Messages['mascot'],
  storefront: enStorefront as Messages['storefront'],
};

export const messages: Record<Locale, Messages> = { vi, en };
