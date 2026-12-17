import type { Locale } from '@/i18n/config';

import { VENDOR_GUIDES_EN } from './vendorGuides.en';
import { VENDOR_GUIDES_VI } from './vendorGuides.vi';

// Video hướng dẫn cho người bán (trang /vendors/guide). File video nằm trong public/videos.
// Video tạo cửa hàng quay bằng localWork/demo-video (reset.sh + record.cjs); quay lại thì nhớ
// sửa thời lượng và mốc thời gian các bước ở cả vendorGuides.vi.ts và vendorGuides.en.ts.
export type GuideChapter = Readonly<{
  // Giây bắt đầu trong video (lúc chú thích "Bước n" đầu tiên hiện ra).
  at: number;
  title: string;
}>;

export type VendorGuide = Readonly<{
  id: string;
  title: string;
  description: string;
  duration: string;
  src: string;
  poster: string;
  chapters: readonly GuideChapter[];
}>;

export const GUIDE_PATH = '/vendors/guide';

// Mỗi ngôn ngữ một bản (vendorGuides.vi.ts là bản gốc, vendorGuides.en.ts cùng cấu trúc).
const GUIDES_BY_LOCALE: Record<Locale, readonly VendorGuide[]> = { vi: VENDOR_GUIDES_VI, en: VENDOR_GUIDES_EN };

export function vendorGuidesFor(locale: Locale): readonly VendorGuide[] {
  return GUIDES_BY_LOCALE[locale];
}

export const VENDOR_GUIDES: readonly VendorGuide[] = VENDOR_GUIDES_VI;

export function formatTime(seconds: number): string {
  const m = Math.floor(seconds / 60);
  const s = Math.floor(seconds % 60);
  return `${m}:${String(s).padStart(2, '0')}`;
}
