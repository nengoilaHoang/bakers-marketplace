import { useTranslations } from 'next-intl';

import { statusStyle, type StatusStyle, useStatusLabel } from '@/components/orders/OrderStatus';
import Badge from '@/components/ui/Badge';
import viShop from '@/i18n/messages/vi/shop.json';
import type { CycleStatus, PreOrderStatus, RecurrenceFrequency } from '@/types/preOrder';

type Style = StatusStyle;

export const PRE_ORDER_STATUS: Record<PreOrderStatus, Style> = {
  PENDING: statusStyle('preOrder.PENDING', 'warning'),
  APPROVED: statusStyle('preOrder.APPROVED', 'info'),
  ACTIVE: statusStyle('preOrder.ACTIVE', 'success'),
  COMPLETED: statusStyle('preOrder.COMPLETED', 'neutral'),
  DECLINED: statusStyle('preOrder.DECLINED', 'danger'),
  EXPIRED: statusStyle('preOrder.EXPIRED', 'neutral'),
  CANCELLED: statusStyle('preOrder.CANCELLED', 'neutral'),
};

export const CYCLE_STATUS: Record<CycleStatus, Style> = {
  SCHEDULED: statusStyle('cycle.SCHEDULED', 'info'),
  ORDER_CREATED: statusStyle('cycle.ORDER_CREATED', 'success'),
  SKIPPED: statusStyle('cycle.SKIPPED', 'neutral'),
  CANCELLED: statusStyle('cycle.CANCELLED', 'neutral'),
};

// Bản tiếng Việt (giữ cho chỗ cũ); chỗ hiển thị nên dùng useFrequencyLabel().
export const FREQUENCY_LABELS: Record<RecurrenceFrequency, string> = viShop.status.frequency;

export function useFrequencyLabel(): (frequency: RecurrenceFrequency) => string {
  const t = useTranslations('shop.status');
  return (frequency) => t(`frequency.${frequency}`);
}

export function PreOrderStatusBadge({ status }: { status: PreOrderStatus }) {
  const label = useStatusLabel();
  const style = PRE_ORDER_STATUS[status];
  return <Badge tone={style.tone}>{label(style)}</Badge>;
}

export function CycleStatusBadge({ status }: { status: CycleStatus }) {
  const label = useStatusLabel();
  const style = CYCLE_STATUS[status];
  return <Badge tone={style.tone}>{label(style)}</Badge>;
}

// Mã ngắn để gọi tên một yêu cầu đặt định kỳ (chưa có số thứ tự riêng như đơn hàng).
export function preOrderCode(id: string): string {
  return `DK-${id.slice(0, 8).toUpperCase()}`;
}

type ScheduleInput = {
  frequency: RecurrenceFrequency;
  durationMonths: number;
  cycleCount: number;
};

// "Mỗi tháng 2 lần · 2 tháng (4 kỳ)" — luôn tiếng Việt (giữ cho chỗ cũ); chỗ hiển thị dùng useDescribeSchedule().
export function describeSchedule(preOrder: ScheduleInput): string {
  return viShop.status.schedule
    .replace('{frequency}', FREQUENCY_LABELS[preOrder.frequency])
    .replace('{months}', String(preOrder.durationMonths))
    .replace('{cycles}', String(preOrder.cycleCount));
}

// Như describeSchedule nhưng theo ngôn ngữ đang chọn.
export function useDescribeSchedule(): (preOrder: ScheduleInput) => string {
  const t = useTranslations('shop.status');
  return (preOrder) =>
    t('schedule', {
      frequency: t(`frequency.${preOrder.frequency}`),
      months: preOrder.durationMonths,
      cycles: preOrder.cycleCount,
    });
}

// "2026-11-25" → "25/11/2026" (ngày lịch, không đổi múi giờ)
export function formatPlainDate(value: string): string {
  const [year, month, day] = value.split('-');
  return `${day}/${month}/${year}`;
}

// Ngày hôm nay (giờ Việt Nam) + plusDays, dạng YYYY-MM-DD cho ô chọn ngày.
export function vnDateInput(plusDays = 0): string {
  const date = new Date(Date.now() + plusDays * 24 * 60 * 60 * 1000);
  return new Intl.DateTimeFormat('en-CA', { timeZone: 'Asia/Ho_Chi_Minh' }).format(date);
}

// Số kỳ của một yêu cầu: tháng × (1 hoặc 2).
export function countCycles(frequency: RecurrenceFrequency, durationMonths: number): number {
  return durationMonths * (frequency === 'BIWEEKLY' ? 2 : 1);
}
