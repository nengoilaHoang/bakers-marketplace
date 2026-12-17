import data from '@shared/vendor-knowledge/vendorGuides.vi.json';
import type { VendorGuide } from './vendorGuides';

// Video hướng dẫn, bản tiếng Việt (bản gốc). Bản tiếng Anh ở vendorGuides.en.ts: cùng id, video và mốc thời gian
// (test components/vendor/help/__tests__/contentParity.test.ts kiểm).
export const VENDOR_GUIDES_VI: readonly VendorGuide[] = data;
