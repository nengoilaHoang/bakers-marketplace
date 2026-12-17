import { describe, expect, it } from 'vitest';

import { createTranslator } from 'next-intl';

import { messages } from '@/i18n/messages';

import { DEFAULT_PREFS } from '../prefs';
import { pickTip, TIPS, type TipKey } from '../tips';

// TIPS giữ key; câu thật nằm trong mascot.json (vi và en).
const translators = (['vi', 'en'] as const).map((locale) =>
  createTranslator({ locale, messages: messages[locale], namespace: 'mascot.tips' }),
);
const tVi = translators[0];

describe('pickTip', () => {
  it('uses the longest matching route prefix', () => {
    const { tip } = pickTip('/recipes/abc', DEFAULT_PREFS, '2026-12-12');
    expect(TIPS['/recipes/']).toContain(tip);
  });

  it('allows at most 3 tips per day', () => {
    let prefs = DEFAULT_PREFS;
    const got: (string | null)[] = [];
    for (let i = 0; i < 4; i++) {
      const r = pickTip('/recipes/abc', prefs, '2026-12-12');
      got.push(r.tip);
      prefs = r.next;
    }
    expect(got.slice(0, 3).every(Boolean)).toBe(true);
    expect(got[3]).toBeNull();
    expect(pickTip('/recipes/abc', prefs, '2026-12-13').tip).not.toBeNull();
  });

  it('never repeats a seen tip', () => {
    let prefs = DEFAULT_PREFS;
    const seen = new Set<string>();
    for (let day = 1; day <= 5; day++) {
      for (let i = 0; i < 3; i++) {
        const r = pickTip('/cart', prefs, `2026-12-${day}`);
        prefs = r.next;
        if (r.tip) {
          expect(seen.has(r.tip)).toBe(false);
          seen.add(r.tip);
        }
      }
    }
  });

  it('returns null when every tip for the page was seen', () => {
    const prefs = { ...DEFAULT_PREFS, tipsSeen: [...TIPS['/cart'], ...TIPS['*']] };
    expect(pickTip('/cart', prefs, '2026-12-12').tip).toBeNull();
  });
});

describe('pickTip — editor pages', () => {
  it('does not give recipe-detail tips on the recipe editor', () => {
    const { tip } = pickTip('/recipes/[id]/edit', DEFAULT_PREFS, '2026-12-12');
    expect(TIPS['/recipes/']).not.toContain(tip);
  });
  it('does not give post-detail tips on the post editors', () => {
    for (const path of ['/posts/new', '/posts/[id]/edit']) {
      expect(TIPS['/posts/']).not.toContain(pickTip(path, DEFAULT_PREFS, '2026-12-12').tip);
    }
  });
});

describe('câu mẹo', () => {
  it('mỗi câu tối đa 12 từ, không emoji (cả vi và en)', () => {
    for (const [key, tips] of Object.entries(TIPS)) {
      for (const tipKey of tips) {
        for (const t of translators) {
          const tip = t(tipKey);
          expect(tip.split(/\s+/).length, `${key}: ${tip}`).toBeLessThanOrEqual(12);
          expect(/\p{Extended_Pictographic}/u.test(tip), tip).toBe(false);
        }
      }
    }
  });
  it('có mẹo riêng cho định kỳ, chi tiêu, bài viết, thông báo', () => {
    for (const path of ['/pre-orders', '/spending', '/posts/abc', '/notifications']) {
      const tip = pickTip(path, DEFAULT_PREFS, '2026-12-12').tip as TipKey;
      expect(tVi(tip), path).not.toMatch(/Rây bột|Trứng|lò|Bơ mềm|Cân nguyên liệu/);
    }
  });
});
