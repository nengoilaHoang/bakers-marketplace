import { useTranslations } from 'next-intl';

import Icon, { type IconName } from '@/components/ui/Icon';
import { cn } from '@/lib/cn';
import type { ShipmentStatus, TrackingEvent } from '@/types/order';
import { useFormat } from '@/utils/format';

import { SHIPMENT_STEPS, useShipmentStatusLabel } from './OrderStatus';

const STEP_ICONS: Record<ShipmentStatus, IconName> = {
  LABEL_CREATED: 'clipboard',
  PICKED_UP: 'package',
  IN_TRANSIT: 'truck',
  OUT_FOR_DELIVERY: 'location',
  DELIVERED: 'package-check',
};

type ShipmentStepperProps = Readonly<{
  currentStatus: ShipmentStatus;
  // Mốc theo dõi (mới nhất trước): lấy giờ của từng bước đã qua.
  events: TrackingEvent[];
  className?: string;
}>;

// Thanh 5 bước giao hàng: bước đã qua tô màu kèm giờ, bước hiện tại nổi bật, bước sau để xám.
export default function ShipmentStepper({ currentStatus, events, className }: ShipmentStepperProps) {
  const t = useTranslations('shop.shipment');
  const shipmentLabel = useShipmentStatusLabel();
  const { formatDate, formatDayMonth, formatTime } = useFormat();
  const currentIndex = SHIPMENT_STEPS.indexOf(currentStatus);

  return (
    // Điện thoại: xếp dọc (icon trái, chữ phải) vì 5 cột ngang làm nhãn gãy 3 dòng; từ sm là thanh ngang.
    <ol className={cn('grid grid-cols-1 sm:grid-cols-5', className)} aria-label={t('progress')}>
      {SHIPMENT_STEPS.map((step, index) => {
        const isReached = index <= currentIndex;
        const isCurrent = index === currentIndex;
        const event = events.find((item) => item.status === step);

        return (
          <li
            key={step}
            aria-current={isCurrent ? 'step' : undefined}
            className='relative flex items-center gap-3 pb-4 last:pb-0 sm:flex-col sm:items-center sm:gap-2 sm:px-1 sm:pb-0 sm:text-center'
          >
            {index < SHIPMENT_STEPS.length - 1 && (
              <span
                aria-hidden
                className={cn(
                  'absolute top-10 left-5 h-full w-0.5 sm:top-6 sm:left-1/2 sm:h-0.5 sm:w-full',
                  index < currentIndex ? 'bg-primary' : 'bg-line',
                )}
              />
            )}
            <span
              className={cn(
                'relative flex size-10 shrink-0 items-center justify-center rounded-full border-2 sm:size-12',
                isReached ? 'border-primary bg-primary text-on-primary' : 'border-line bg-page text-ink-subtle',
                isCurrent && 'ring-4 ring-primary/20',
              )}
            >
              <Icon name={STEP_ICONS[step]} className='size-5 sm:size-6' />
            </span>
            <span
              className={cn(
                'flex-1 text-body-sm font-medium sm:flex-none',
                isReached ? 'text-ink' : 'text-ink-subtle',
              )}
            >
              {shipmentLabel(step)}
            </span>
            {isReached && event && (
              // Giờ và ngày xuống 2 dòng; điện thoại bỏ năm cho vừa cột hẹp
              <span className='flex shrink-0 flex-col items-end text-caption font-light whitespace-nowrap text-ink-muted sm:items-center'>
                <span>{formatTime(event.timestamp)}</span>
                <span className='sm:hidden'>{formatDayMonth(event.timestamp)}</span>
                <span className='hidden sm:inline'>{formatDate(event.timestamp)}</span>
              </span>
            )}
          </li>
        );
      })}
    </ol>
  );
}
