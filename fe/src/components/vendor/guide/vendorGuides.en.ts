import data from '@shared/vendor-knowledge/vendorGuides.en.json';
import type { VendorGuide } from './vendorGuides';

// English version of vendorGuides.vi.ts: same ids, videos and timestamps (checked by components/vendor/help/__tests__/contentParity.test.ts).
export const VENDOR_GUIDES_EN: readonly VendorGuide[] = data;
