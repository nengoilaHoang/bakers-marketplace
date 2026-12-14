import { createTranslator } from 'next-intl';
import { describe, expect, it } from 'vitest';

import { messages } from '@/i18n/messages';

import { greetingFor as greetingWithT } from '../greeting';

const t = createTranslator({ locale: 'vi', messages: messages.vi, namespace: 'community.feed.greeting' });
const greetingFor = (hour: number | null) => greetingWithT(hour, t);

describe('greetingFor', () => {
  it('chào buổi sáng từ 5h tới trước 11h', () => {
    expect(greetingFor(5).title).toBe('Chào buổi sáng');
    expect(greetingFor(10).title).toBe('Chào buổi sáng');
  });

  it('chào buổi trưa từ 11h tới trước 13h', () => {
    expect(greetingFor(11).title).toBe('Chào buổi trưa');
    expect(greetingFor(12).title).toBe('Chào buổi trưa');
  });

  it('chào buổi chiều từ 13h tới trước 18h', () => {
    expect(greetingFor(13).title).toBe('Chào buổi chiều');
    expect(greetingFor(17).title).toBe('Chào buổi chiều');
  });

  it('chào buổi tối từ 18h tới trước 5h sáng hôm sau', () => {
    expect(greetingFor(18).title).toBe('Chào buổi tối');
    expect(greetingFor(23).title).toBe('Chào buổi tối');
    expect(greetingFor(0).title).toBe('Chào buổi tối');
    expect(greetingFor(4).title).toBe('Chào buổi tối');
  });

  it('chưa biết giờ (render phía server) thì chào chung', () => {
    expect(greetingFor(null).title).toBe('Chào bạn');
  });

  it('giờ ngoài 0–23 được quy về trong ngày', () => {
    expect(greetingFor(24).title).toBe('Chào buổi tối');
    expect(greetingFor(-1).title).toBe('Chào buổi tối');
    expect(greetingFor(30).title).toBe('Chào buổi sáng');
  });

  it('mỗi buổi có một câu của Kiến, không quá 12 chữ', () => {
    for (const hour of [null, 6, 12, 15, 21]) {
      const { line } = greetingFor(hour);
      expect(line.length).toBeGreaterThan(0);
      expect(line.trim().split(/\s+/).length).toBeLessThanOrEqual(12);
    }
  });
});
