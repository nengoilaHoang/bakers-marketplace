import { describe, expect, it } from 'vitest';

import { TOUR_LAYOUTS, vendorToursFor } from '@/components/tour/vendorTours';
import { VENDOR_TOUR_TEXT_EN } from '@/components/tour/vendorTours.en';
import { VENDOR_TOUR_TEXT_VI } from '@/components/tour/vendorTours.vi';
import type { FaqSection } from '@/components/vendor/help/faqSearch';
import { VENDOR_FAQ_EN } from '@/components/vendor/help/vendorFaq.en';
import { VENDOR_FAQ_VI } from '@/components/vendor/help/vendorFaq.vi';
import type { VendorGuide } from '@/components/vendor/guide/vendorGuides';
import { VENDOR_GUIDES_EN } from '@/components/vendor/guide/vendorGuides.en';
import { VENDOR_GUIDES_VI } from '@/components/vendor/guide/vendorGuides.vi';

// Nội dung dài viết riêng từng ngôn ngữ: bản tiếng Anh phải cùng cấu trúc với bản tiếng Việt
// (id/neo, đường dẫn, link, số bước, mốc video, số bước tour), chỉ khác chữ.

function faqShape(sections: readonly FaqSection[]) {
  return sections.map((section) => ({
    id: section.id,
    paths: section.paths,
    items: section.items.map((item) => ({
      id: item.id,
      steps: item.steps?.length ?? 0,
      links: item.links?.map((link) => link.href) ?? [],
    })),
  }));
}

function guideShape(guides: readonly VendorGuide[]) {
  return guides.map((guide) => ({
    id: guide.id,
    src: guide.src,
    poster: guide.poster,
    chapters: guide.chapters.map((chapter) => chapter.at),
  }));
}

function allText(value: unknown): string[] {
  if (typeof value === 'string') return [value];
  if (Array.isArray(value)) return value.flatMap(allText);
  if (value && typeof value === 'object') return Object.values(value).flatMap(allText);
  return [];
}

describe('FAQ vi/en', () => {
  it('cùng nhóm, câu hỏi, đường dẫn, link và số bước', () => {
    expect(faqShape(VENDOR_FAQ_EN)).toEqual(faqShape(VENDOR_FAQ_VI));
  });

  it('không có chữ rỗng', () => {
    for (const text of [...allText(VENDOR_FAQ_VI), ...allText(VENDOR_FAQ_EN)]) expect(text.trim()).not.toBe('');
  });
});

describe('video hướng dẫn vi/en', () => {
  it('cùng id, video, ảnh bìa và mốc thời gian', () => {
    expect(guideShape(VENDOR_GUIDES_EN)).toEqual(guideShape(VENDOR_GUIDES_VI));
  });
});

describe('tour vi/en', () => {
  const ids = TOUR_LAYOUTS.map((layout) => layout.id).sort();

  it.each([
    ['vi', VENDOR_TOUR_TEXT_VI],
    ['en', VENDOR_TOUR_TEXT_EN],
  ] as const)('%s: đúng bộ tour và số bước như TOUR_LAYOUTS', (_, texts) => {
    expect(Object.keys(texts).sort()).toEqual(ids);
    for (const layout of TOUR_LAYOUTS) {
      expect(texts[layout.id].steps.length, layout.id).toBe(layout.steps.length);
    }
  });

  it('hai ngôn ngữ cùng trang và cùng phần tử khoanh', () => {
    const shape = (locale: 'vi' | 'en') =>
      vendorToursFor(locale).map((tour) => ({
        id: tour.id,
        steps: tour.steps.map(({ path, target, highlight }) => ({ path, target, highlight })),
      }));
    expect(shape('en')).toEqual(shape('vi'));
    for (const tour of vendorToursFor('en')) {
      for (const step of tour.steps) {
        expect(step.title.trim(), tour.id).not.toBe('');
        expect(step.body.trim(), tour.id).not.toBe('');
      }
    }
  });
});
