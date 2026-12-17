import type { useTranslations } from 'next-intl';

import { preOrderCode } from '@/components/pre-orders/PreOrderStatus';
import type { VendorOrderListItem } from '@/types/order';
import type { VendorPreOrderListItem } from '@/types/preOrder';

type T = ReturnType<typeof useTranslations<'vendor.home.pending'>>;

// Một việc chờ tiệm duyệt trên trang Tổng quan: đơn thường hoặc yêu cầu đặt định kỳ.
export type PendingEntry = {
  kind: 'order' | 'pre-order';
  id: string;
  label: string;
  href: string;
  customerName: string | null;
  deadline: string | null;
  itemCount: number;
  amount: number;
  currency: string;
};

function deadlineTime(entry: PendingEntry): number {
  return entry.deadline ? Date.parse(entry.deadline) : Number.POSITIVE_INFINITY;
}

/** Gộp đơn và đặt định kỳ đang chờ tiệm duyệt; hạn duyệt gần nhất lên trước, không có hạn xếp cuối. */
export function mergePending(
  orders: readonly VendorOrderListItem[],
  preOrders: readonly VendorPreOrderListItem[],
  t: T,
): PendingEntry[] {
  const entries: PendingEntry[] = [
    ...orders.map((order) => ({
      kind: 'order' as const,
      id: order.id,
      label: t('orderLabel', { number: order.orderNumber }),
      href: `/vendors/orders/${order.id}`,
      customerName: order.customer?.displayName ?? null,
      deadline: order.approvalDeadline,
      itemCount: order.myItemCount,
      amount: order.mySubtotal,
      currency: order.currency,
    })),
    ...preOrders.map((preOrder) => ({
      kind: 'pre-order' as const,
      id: preOrder.id,
      label: t('preOrderLabel', { code: preOrderCode(preOrder.id) }),
      href: `/vendors/pre-orders/${preOrder.id}`,
      customerName: preOrder.customer?.displayName ?? null,
      deadline: preOrder.approvalDeadline,
      itemCount: preOrder.myItemCount,
      amount: preOrder.mySubtotal,
      currency: preOrder.currency,
    })),
  ];

  return entries.sort((a, b) => deadlineTime(a) - deadlineTime(b));
}

/** "còn 2 giờ 15 phút", "còn 42 phút", "còn dưới 1 phút", "đã hết hạn". */
export function formatTimeLeft(deadline: string, now: number, t: T): string {
  const ms = Date.parse(deadline) - now;
  if (ms <= 0) return t('timeLeft.expired');

  const minutes = Math.floor(ms / 60_000);
  if (minutes < 1) return t('timeLeft.underMinute');

  const hours = Math.floor(minutes / 60);
  const rest = minutes % 60;
  if (hours === 0) return t('timeLeft.minutes', { minutes: rest });
  return rest === 0
    ? t('timeLeft.hours', { hours })
    : t('timeLeft.hoursMinutes', { hours, minutes: rest });
}
