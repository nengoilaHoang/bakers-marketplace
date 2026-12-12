import { preOrderCode } from '@/components/pre-orders/PreOrderStatus';
import type { VendorOrderListItem } from '@/types/order';
import type { VendorPreOrderListItem } from '@/types/preOrder';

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
): PendingEntry[] {
  const entries: PendingEntry[] = [
    ...orders.map((order) => ({
      kind: 'order' as const,
      id: order.id,
      label: `Đơn ${order.orderNumber}`,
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
      label: `Đặt định kỳ ${preOrderCode(preOrder.id)}`,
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
export function formatTimeLeft(deadline: string, now: number): string {
  const ms = Date.parse(deadline) - now;
  if (ms <= 0) return 'đã hết hạn';

  const minutes = Math.floor(ms / 60_000);
  if (minutes < 1) return 'còn dưới 1 phút';

  const hours = Math.floor(minutes / 60);
  const rest = minutes % 60;
  if (hours === 0) return `còn ${rest} phút`;
  return rest === 0 ? `còn ${hours} giờ` : `còn ${hours} giờ ${rest} phút`;
}
