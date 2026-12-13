import { createTranslator } from 'next-intl';
import { describe, expect, it } from 'vitest';

import { messages } from '@/i18n/messages';

import type { VendorOrderListItem } from '@/types/order';
import type { VendorPreOrderListItem } from '@/types/preOrder';

import { formatTimeLeft, mergePending } from '../pendingOrders';

const t = createTranslator({ locale: 'vi', messages: messages.vi, namespace: 'vendor.home.pending' });

const order = (id: string, deadline: string | null) =>
  ({
    id,
    orderNumber: `BM-${id}`,
    approvalDeadline: deadline,
    customer: { id: 'c', displayName: 'Lan Anh' },
    myItemCount: 2,
    mySubtotal: 90000,
    currency: 'VND',
  }) as unknown as VendorOrderListItem;

const preOrder = (id: string, deadline: string | null) =>
  ({
    id,
    approvalDeadline: deadline,
    customer: null,
    myItemCount: 1,
    mySubtotal: 45000,
    currency: 'VND',
  }) as unknown as VendorPreOrderListItem;

describe('mergePending', () => {
  it('gộp đơn và đặt định kỳ, hạn duyệt gần nhất lên trước', () => {
    const merged = mergePending(
      [order('o1', '2026-12-13T10:00:00Z'), order('o2', '2026-12-13T08:00:00Z')],
      [preOrder('aaaaaaaa-1', '2026-12-13T09:00:00Z')],
      t,
    );

    expect(merged.map((entry) => entry.id)).toEqual(['o2', 'aaaaaaaa-1', 'o1']);
  });

  it('mục không có hạn duyệt xếp cuối', () => {
    const merged = mergePending([order('o1', null), order('o2', '2026-12-13T08:00:00Z')], [], t);

    expect(merged.map((entry) => entry.id)).toEqual(['o2', 'o1']);
  });

  it('mỗi mục có mã, đường dẫn và tên khách đúng loại', () => {
    const [first, second] = mergePending(
      [order('o1', '2026-12-13T08:00:00Z')],
      [preOrder('abcdef12-3456', '2026-12-13T09:00:00Z')],
      t,
    );

    expect(first).toMatchObject({
      kind: 'order',
      label: 'Đơn BM-o1',
      href: '/vendors/orders/o1',
      customerName: 'Lan Anh',
    });
    expect(second).toMatchObject({
      kind: 'pre-order',
      label: 'Đặt định kỳ DK-ABCDEF12',
      href: '/vendors/pre-orders/abcdef12-3456',
      customerName: null,
    });
  });
});

describe('formatTimeLeft', () => {
  const now = Date.parse('2026-12-13T08:00:00Z');
  const at = (minutes: number) => new Date(now + minutes * 60_000).toISOString();

  it('ghi giờ và phút còn lại', () => {
    expect(formatTimeLeft(at(135), now, t)).toBe('còn 2 giờ 15 phút');
    expect(formatTimeLeft(at(120), now, t)).toBe('còn 2 giờ');
    expect(formatTimeLeft(at(42), now, t)).toBe('còn 42 phút');
  });

  it('dưới 1 phút và đã qua hạn', () => {
    expect(formatTimeLeft(at(0.5), now, t)).toBe('còn dưới 1 phút');
    expect(formatTimeLeft(at(-3), now, t)).toBe('đã hết hạn');
  });
});
