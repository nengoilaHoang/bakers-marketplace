import { describe, expect, it } from 'vitest';

import {
	faqSectionFor,
	normalizeVi,
	searchFaq,
	type FaqSection,
} from '../faqSearch';
import { VENDOR_FAQ } from '../vendorFaq';

const SAMPLE: FaqSection[] = [
  {
    id: 'ton-kho',
    title: 'Tồn kho',
    paths: ['/vendors/stocks'],
    items: [
      {
        id: 'nhap-kho',
        question: 'Làm sao cập nhật tồn kho?',
        answer: 'Vào Tồn kho, nhập số rồi bấm +.',
      },
      {
        id: 'canh-bao',
        question: 'Cảnh báo sắp hết hàng là gì?',
        answer: 'Đặt ngưỡng để được báo.',
        steps: ['Mở sản phẩm', 'Đặt ngưỡng'],
      },
    ],
  },
  {
    id: 'don-hang',
    title: 'Đơn hàng',
    paths: ['/vendors/orders'],
    items: [
      { id: 'duyet', question: 'Duyệt đơn thế nào?', answer: 'Bấm Duyệt đơn.' },
    ],
  },
];

describe('normalizeVi', () => {
  it('drops Vietnamese marks, lowercases and squeezes spaces', () => {
    expect(normalizeVi('  Cập NHẬT   tồn kho  ')).toBe('cap nhat ton kho');
    expect(normalizeVi('Đơn đặt định kỳ')).toBe('don dat dinh ky');
  });
});

describe('searchFaq', () => {
  it('returns everything for an empty query', () => {
    expect(searchFaq(SAMPLE, '   ')).toEqual(SAMPLE);
  });

  it('matches without diacritics and ignores case', () => {
    const result = searchFaq(SAMPLE, 'TON KHO');
    expect(result.map((s) => s.id)).toEqual(['ton-kho']);
    expect(result[0].items.map((i) => i.id)).toEqual(['nhap-kho']);
  });

  it('requires every word (AND) across question, answer and steps', () => {
    expect(
      searchFaq(SAMPLE, 'mo san pham nguong')[0].items.map((i) => i.id),
    ).toEqual(['canh-bao']);
    expect(searchFaq(SAMPLE, 'duyet kho')).toEqual([]);
  });

  it('drops sections with no matching question', () => {
    expect(searchFaq(SAMPLE, 'duyệt').map((s) => s.id)).toEqual(['don-hang']);
  });
});

describe('faqSectionFor', () => {
  it('maps vendor pages, including detail pages, to their section', () => {
    expect(faqSectionFor('/vendors/stocks', SAMPLE)).toBe('ton-kho');
    expect(faqSectionFor('/vendors/stocks/abc-123', SAMPLE)).toBe('ton-kho');
    expect(faqSectionFor('/vendors/orders/1?tab=x', SAMPLE)).toBe('don-hang');
  });

  it('does not match prefixes that are not whole path segments', () => {
    expect(faqSectionFor('/vendors/stocksx', SAMPLE)).toBeNull();
  });

  it('returns null outside the vendor area and on the help page itself', () => {
    expect(faqSectionFor('/admin/users', SAMPLE)).toBeNull();
    expect(faqSectionFor('/vendors/help', SAMPLE)).toBeNull();
  });
});

describe('VENDOR_FAQ content', () => {
  it('has unique section and question ids and no empty section', () => {
    const sectionIds = VENDOR_FAQ.map((s) => s.id);
    expect(new Set(sectionIds).size).toBe(sectionIds.length);
    const itemIds = VENDOR_FAQ.flatMap((s) =>
      s.items.map((i) => `${s.id}/${i.id}`),
    );
    expect(new Set(itemIds).size).toBe(itemIds.length);
    VENDOR_FAQ.forEach((s) => expect(s.items.length).toBeGreaterThan(0));
  });

  it('covers every vendor sidebar page', () => {
    for (const path of [
      '/vendors/orders',
      '/vendors/pre-orders',
      '/vendors/statistics',
      '/vendors/wallet',
      '/vendors/products',
      '/vendors/stocks',
      '/vendors/collections',
      '/vendors/storefronts',
      '/vendors/storefronts/brand',
    ]) {
      expect(faqSectionFor(path), path).not.toBeNull();
    }
  });
});
