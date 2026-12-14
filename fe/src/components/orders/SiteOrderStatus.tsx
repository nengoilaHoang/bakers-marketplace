import Icon, { type IconName } from '@/components/ui/Icon';
import { cn } from '@/lib/cn';
import type { OrderStatus } from '@/types/order';
import type { PreOrderStatus } from '@/types/preOrder';

import { ORDER_STATUS, useStatusLabel } from './OrderStatus';

// Trạng thái đơn ở khu người dùng: icon + chữ thường (không viết hoa), màu theo tone của ORDER_STATUS.
// Vendor/admin vẫn dùng OrderStatusBadge.

export const ORDER_STATUS_ICONS: Record<OrderStatus, IconName> = {
  PENDING: 'timer',
  APPROVED: 'package',
  COMPLETED: 'package-check',
  DECLINED: 'circle-alert',
  EXPIRED: 'clock',
  CANCELLED: 'close',
  REFUNDED: 'wallet',
};

export const STATUS_TONES = {
  success: 'bg-success-soft text-success-strong',
  warning: 'bg-warning-soft text-warning-strong',
  info: 'bg-info-soft text-info-strong',
  danger: 'bg-danger-soft text-danger-strong',
  neutral: 'bg-surface-soft text-ink',
} as const;

export type StatusTone = keyof typeof STATUS_TONES;

// Chip nhỏ (thẻ đơn trong danh sách).
export function StatusChip({ label, tone, icon }: Readonly<{ label: string; tone: StatusTone; icon: IconName }>) {
  return (
    <span className={cn('inline-flex items-center gap-1.5 rounded-full px-3 py-1 text-caption font-semibold', STATUS_TONES[tone])}>
      <Icon name={icon} className='size-4' />
      {label}
    </span>
  );
}

export function OrderStatusChip({ status }: Readonly<{ status: OrderStatus }>) {
  const label = useStatusLabel();
  const style = ORDER_STATUS[status];
  return <StatusChip label={label(style)} tone={style.tone} icon={ORDER_STATUS_ICONS[status]} />;
}

// Dải trạng thái nổi bật trên đầu thẻ chi tiết.
export function StatusBand({
  label,
  tone,
  icon,
  className,
}: Readonly<{ label: string; tone: StatusTone; icon: IconName; className?: string }>) {
  return (
    <p className={cn('flex items-center gap-2.5 px-5 py-3 text-body font-semibold sm:px-7', STATUS_TONES[tone], className)}>
      <Icon name={icon} className='size-5' />
      {label}
    </p>
  );
}

export const PRE_ORDER_STATUS_ICONS: Record<PreOrderStatus, IconName> = {
  PENDING: 'timer',
  APPROVED: 'circle-check',
  ACTIVE: 'repeat',
  COMPLETED: 'package-check',
  DECLINED: 'circle-alert',
  EXPIRED: 'clock',
  CANCELLED: 'close',
};
