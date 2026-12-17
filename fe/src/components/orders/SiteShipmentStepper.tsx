import { m } from 'motion/react';
import { useTranslations } from 'next-intl';

import Mascot from '@/components/mascot/Mascot';
import { SPRINGS } from '@/components/mascot/springs';
import Icon, { type IconName } from '@/components/ui/Icon';
import { cn } from '@/lib/cn';
import type { ShipmentStatus, TrackingEvent } from '@/types/order';
import { useFormat } from '@/utils/format';

import { SHIPMENT_STEPS, useShipmentStatusLabel } from './OrderStatus';
import { truckProgress } from './shopMood';

const STEP_ICONS: Record<ShipmentStatus, IconName> = {
  LABEL_CREATED: 'clipboard',
  PICKED_UP: 'package',
  IN_TRANSIT: 'truck',
  OUT_FOR_DELIVERY: 'location',
  DELIVERED: 'package-check',
};

type SiteShipmentStepperProps = Readonly<{
  currentStatus: ShipmentStatus;
  // Mốc theo dõi (mới nhất trước): lấy giờ của từng bước đã qua.
  events: TrackingEvent[];
  className?: string;
}>;

// Xe giao hàng nhỏ, Kiến ngồi ở cabin (trang trí).
function DeliveryVan({ delivered }: Readonly<{ delivered: boolean }>) {
  return (
    <div className='relative h-10 w-16'>
      <svg viewBox='0 0 64 40' className='absolute inset-0 size-full overflow-visible' aria-hidden>
        <path d='M 4,10 H 38 V 32 H 4 Z' fill='var(--color-peach-500)' stroke='var(--color-neutral-700)' strokeWidth={2.5} strokeLinejoin='round' />
        <path d='M 4,20 H 38' stroke='var(--color-rose-500)' strokeWidth={4} />
        <path d='M 38,14 H 50 L 60,24 V 32 H 38 Z' fill='var(--color-rose-300)' stroke='var(--color-neutral-700)' strokeWidth={2.5} strokeLinejoin='round' />
        <path d='M 42,17 H 49 L 55,23 H 42 Z' fill='var(--color-info-50)' stroke='var(--color-neutral-700)' strokeWidth={1.8} strokeLinejoin='round' />
        <circle cx={14} cy={33} r={5} fill='var(--color-neutral-700)' />
        <circle cx={14} cy={33} r={2} fill='var(--color-neutral-200)' />
        <circle cx={48} cy={33} r={5} fill='var(--color-neutral-700)' />
        <circle cx={48} cy={33} r={2} fill='var(--color-neutral-200)' />
      </svg>
      {/* Đầu Kiến thò ra trên nóc xe */}
      <Mascot
        framing='head'
        size={30}
        expression={delivered ? 'happy' : 'smile'}
        lookAt={{ x: 0.8, y: 0 }}
        className='absolute -top-4 left-1.5 h-auto w-7.5'
      />
    </div>
  );
}

// Thanh 5 bước giao hàng của khách: giống ShipmentStepper (vendor/admin giữ bản đó), thêm làn đường
// phía trên có xe Kiến lái chạy từ bước đầu tới bước hiện tại.
export default function SiteShipmentStepper({ currentStatus, events, className }: SiteShipmentStepperProps) {
  const t = useTranslations('shop.shipment');
  const shipmentLabel = useShipmentStatusLabel();
  const { formatDate, formatDayMonth, formatTime } = useFormat();
  const currentIndex = SHIPMENT_STEPS.indexOf(currentStatus);
  const progress = truckProgress(currentIndex, SHIPMENT_STEPS.length);
  const start = truckProgress(0, SHIPMENT_STEPS.length);
  const currentEvent = events.find((item) => item.status === currentStatus);

  return (
    <div className={cn('flex flex-col gap-1', className)}>
      {/* Làn đường + xe: chỉ trang trí, tiến trình thật nằm ở danh sách bước bên dưới */}
      <div aria-hidden className='pointer-events-none relative h-12 overflow-x-clip'>
        <div className='road-dash absolute right-[10%] bottom-1 left-[10%] h-0.5' />
        <m.div
          className='absolute inset-x-0 bottom-1'
          initial={{ x: `${start}%` }}
          animate={{ x: `${progress}%` }}
          transition={{ ...SPRINGS.travel, delay: 0.3 }}
        >
          <div className='w-16 -translate-x-1/2'>
            <m.div
              animate={currentStatus === 'DELIVERED' ? { y: 0 } : { y: [0, -1.5, 0] }}
              transition={{ duration: 0.5, repeat: currentStatus === 'DELIVERED' ? 0 : Infinity, ease: 'easeInOut' }}
            >
              <DeliveryVan delivered={currentStatus === 'DELIVERED'} />
            </m.div>
          </div>
        </m.div>
      </div>

      <ol className='grid grid-cols-5' aria-label={t('progress')}>
        {SHIPMENT_STEPS.map((step, index) => {
          const isReached = index <= currentIndex;
          const isCurrent = index === currentIndex;
          const event = events.find((item) => item.status === step);

          return (
            <li
              key={step}
              aria-current={isCurrent ? 'step' : undefined}
              className='relative flex flex-col items-center gap-2 px-1 text-center'
            >
              {index < SHIPMENT_STEPS.length - 1 && (
                <span
                  aria-hidden
                  className={cn(
                    'absolute top-5 left-1/2 h-1 w-full -translate-y-1/2 rounded-full sm:top-6',
                    index < currentIndex ? 'bg-primary' : 'bg-line',
                  )}
                />
              )}
              <span
                className={cn(
                  'relative flex size-10 items-center justify-center rounded-full border-2 sm:size-12',
                  isReached ? 'border-primary bg-primary text-on-primary' : 'border-line bg-card text-ink-subtle',
                  isCurrent && 'ring-4 ring-accent/40',
                )}
              >
                <Icon name={STEP_ICONS[step]} className='size-5 sm:size-6' />
              </span>
              {/* Điện thoại: cột quá hẹp nên nhãn + giờ chỉ đọc cho trình đọc màn hình; bước hiện tại hiện ở dòng dưới */}
              <span
                className={cn(
                  'text-caption font-medium max-sm:sr-only sm:text-body-sm',
                  isCurrent ? 'font-semibold text-primary-deep' : isReached ? 'text-ink' : 'text-ink-subtle',
                )}
              >
                {shipmentLabel(step)}
              </span>
              {isReached && event && (
                // Giờ và ngày xuống 2 dòng; điện thoại bỏ năm cho vừa cột hẹp
                <span className='flex flex-col text-micro whitespace-nowrap text-ink-muted tabular-nums max-sm:sr-only sm:text-caption'>
                  <span>{formatTime(event.timestamp)}</span>
                  <span className='sm:hidden'>{formatDayMonth(event.timestamp)}</span>
                  <span className='hidden sm:inline'>{formatDate(event.timestamp)}</span>
                </span>
              )}
            </li>
          );
        })}
      </ol>
      {currentIndex >= 0 && (
        <p aria-hidden className='mt-2 text-center text-body-sm sm:hidden'>
          <span className='font-semibold text-primary-deep'>{shipmentLabel(currentStatus)}</span>
          {currentEvent && (
            <span className='block text-caption text-ink-muted tabular-nums'>
              {formatTime(currentEvent.timestamp)} {formatDayMonth(currentEvent.timestamp)}
            </span>
          )}
        </p>
      )}
    </div>
  );
}
