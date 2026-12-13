import type { Locale } from '@/i18n/config';

import type { FaqSection } from './faqSearch';
import { VENDOR_FAQ_EN } from './vendorFaq.en';
import { VENDOR_FAQ_VI } from './vendorFaq.vi';

// Hỏi đáp cho người bán, mỗi ngôn ngữ một bản (vendorFaq.vi.ts là bản gốc, vendorFaq.en.ts cùng cấu trúc).
const FAQ_BY_LOCALE: Record<Locale, readonly FaqSection[]> = { vi: VENDOR_FAQ_VI, en: VENDOR_FAQ_EN };

export function vendorFaqFor(locale: Locale): readonly FaqSection[] {
  return FAQ_BY_LOCALE[locale];
}

// Bản gốc: id nhóm và đường dẫn giống nhau ở mọi ngôn ngữ (dùng cho link "?" trên tiêu đề trang).
export const VENDOR_FAQ: readonly FaqSection[] = VENDOR_FAQ_VI;
