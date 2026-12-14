import data from '@shared/vendor-knowledge/vendorFaq.en.json';
import type { FaqSection } from './faqSearch';

// English version of vendorFaq.vi.ts: same section ids and item counts (checked by __tests__/contentParity.test.ts).
export const VENDOR_FAQ_EN: readonly FaqSection[] = data;
