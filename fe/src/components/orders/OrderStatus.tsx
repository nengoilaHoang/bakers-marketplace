import { useTranslations } from 'next-intl';

import Badge from '@/components/ui/Badge';
import viShop from '@/i18n/messages/vi/shop.json';
import type { OrderItemStatus, OrderStatus, ShipmentStatus } from '@/types/order';

type Tone = 'success' | 'warning' | 'danger' | 'info' | 'neutral';
type StatusT = ReturnType<typeof useTranslations<'shop.status'>>;
// Key trong shop.status, ví dụ 'order.PENDING'
export type StatusLabelKey = Parameters<StatusT>[0];
// label: bản tiếng Việt (giữ cho chỗ cũ); chỗ hiển thị nên dịch qua useStatusLabel() / labelKey.
export type StatusStyle = { label: string; labelKey: StatusLabelKey; tone: Tone };
type Style = StatusStyle;

// Nhãn tiếng Việt từ file dịch (không viết cứng chữ ở đây)
function viLabel(key: StatusLabelKey): string {
  const [group, name] = key.split('.');
  return (viShop.status as unknown as Record<string, Record<string, string>>)[group][name];
}

export function statusStyle(labelKey: StatusLabelKey, tone: Tone): Style {
  return { label: viLabel(labelKey), labelKey, tone };
}

export const ORDER_STATUS: Record<OrderStatus, Style> = {
  PENDING: statusStyle('order.PENDING', 'warning'),
  APPROVED: statusStyle('order.APPROVED', 'info'),
  COMPLETED: statusStyle('order.COMPLETED', 'success'),
  DECLINED: statusStyle('order.DECLINED', 'danger'),
  EXPIRED: statusStyle('order.EXPIRED', 'neutral'),
  CANCELLED: statusStyle('order.CANCELLED', 'neutral'),
  REFUNDED: statusStyle('order.REFUNDED', 'neutral'),
};

// Trạng thái từng món theo góc nhìn người mua và góc nhìn tiệm.
export const ORDER_ITEM_STATUS: Record<OrderItemStatus, Style> = {
  PENDING: statusStyle('orderItem.PENDING', 'warning'),
  APPROVED: statusStyle('orderItem.APPROVED', 'success'),
  DECLINED: statusStyle('orderItem.DECLINED', 'danger'),
  EXPIRED: statusStyle('orderItem.EXPIRED', 'neutral'),
};

export const VENDOR_PART_STATUS: Record<OrderItemStatus, Style> = {
  PENDING: statusStyle('vendorPart.PENDING', 'warning'),
  APPROVED: statusStyle('vendorPart.APPROVED', 'success'),
  DECLINED: statusStyle('vendorPart.DECLINED', 'danger'),
  EXPIRED: statusStyle('vendorPart.EXPIRED', 'neutral'),
};

// Các bước giao hàng theo thứ tự; admin chuyển từng bước một.
export const SHIPMENT_STEPS: ShipmentStatus[] = [
  'LABEL_CREATED',
  'PICKED_UP',
  'IN_TRANSIT',
  'OUT_FOR_DELIVERY',
  'DELIVERED',
];

// Bản tiếng Việt (giữ cho chỗ cũ); chỗ hiển thị nên dùng useShipmentStatusLabel().
export const SHIPMENT_STATUS_LABELS: Record<ShipmentStatus, string> = viShop.status.shipment;

// Nhãn trạng thái theo ngôn ngữ đang chọn: label(ORDER_STATUS[status])
export function useStatusLabel(): (style: Style) => string {
  const t = useTranslations('shop.status');
  return (style) => t(style.labelKey);
}

// Nhãn bước giao hàng theo ngôn ngữ đang chọn
export function useShipmentStatusLabel(): (status: ShipmentStatus) => string {
  const t = useTranslations('shop.status');
  return (status) => t(`shipment.${status}`);
}

export function OrderStatusBadge({ status }: { status: OrderStatus }) {
  const label = useStatusLabel();
  const style = ORDER_STATUS[status];
  return <Badge tone={style.tone}>{label(style)}</Badge>;
}

export function StatusBadge({ style }: { style: Style }) {
  const label = useStatusLabel();
  return <Badge tone={style.tone}>{label(style)}</Badge>;
}
