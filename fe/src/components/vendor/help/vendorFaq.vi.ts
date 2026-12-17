import data from '@shared/vendor-knowledge/vendorFaq.vi.json';
import type { FaqSection } from './faqSearch';

// Hỏi đáp cho người bán, bản tiếng Việt (bản gốc). Bản tiếng Anh ở vendorFaq.en.ts: cùng id nhóm và số lượng câu
// (test __tests__/contentParity.test.ts kiểm).
export const VENDOR_FAQ_VI: readonly FaqSection[] = data;
