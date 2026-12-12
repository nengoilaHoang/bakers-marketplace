import Badge from '@/components/ui/Badge';
import Button from '@/components/ui/Button';
import Icon from '@/components/ui/Icon';
import Panel from '@/components/dashboard/Panel';
import { cn } from '@/lib/cn';

import { startTour, useDoneTours } from './tourStore';
import { VENDOR_TOURS, type Tour } from './vendorTours';

const ICON_TONES: Record<Tour['tone'], string> = {
  default: 'bg-surface-soft text-ink-muted',
  success: 'bg-success-soft text-success-strong',
  warning: 'bg-warning-soft text-warning-strong',
  danger: 'bg-danger-soft text-danger-strong',
  info: 'bg-info-soft text-info-strong',
};

// Danh sách tour hướng dẫn + tiến độ (đã xem bao nhiêu tour), ở trang Hướng dẫn.
export default function TourList() {
  const done = useDoneTours();
  const doneCount = VENDOR_TOURS.filter((tour) => done.includes(tour.id)).length;
  const percent = Math.round((doneCount / VENDOR_TOURS.length) * 100);

  return (
    <div className='flex flex-col gap-4'>
      <Panel>
        <div className='flex items-center justify-between gap-3'>
          <h2 className='text-body font-semibold text-ink'>Tiến độ làm quen</h2>
          <span className='text-body-sm font-medium text-ink-muted'>
            {doneCount}/{VENDOR_TOURS.length} hướng dẫn
          </span>
        </div>
        <div
          role='progressbar'
          aria-label='Số hướng dẫn đã xem'
          aria-valuemin={0}
          aria-valuemax={VENDOR_TOURS.length}
          aria-valuenow={doneCount}
          className='mt-3 h-2 overflow-hidden rounded-full bg-surface-soft'
        >
          <div
            className='h-full rounded-full bg-accent transition-[width] duration-500 motion-reduce:transition-none'
            style={{ width: `${percent}%` }}
          />
        </div>
      </Panel>

      <ol className='flex flex-col gap-3'>
        {VENDOR_TOURS.map((tour, index) => {
          const isDone = done.includes(tour.id);
          return (
            <li
              key={tour.id}
              className='flex flex-wrap items-center gap-4 rounded-box border border-line bg-surface p-4 sm:flex-nowrap sm:p-5'
            >
              <span
                aria-hidden
                className={cn('grid size-12 shrink-0 place-items-center rounded-box', ICON_TONES[tour.tone])}
              >
                <Icon name={tour.icon} className='size-5' />
              </span>
              <div className='min-w-0 flex-1'>
                <p className='flex items-center gap-2 text-micro font-semibold tracking-wider text-ink-muted uppercase'>
                  Bước {index + 1}
                  {isDone && (
                    <Badge tone='success'>
                      <Icon name='check' className='size-3' />
                      Đã xem
                    </Badge>
                  )}
                </p>
                <h3 className='mt-0.5 text-h5 font-semibold text-ink'>{tour.title}</h3>
                <p className='mt-0.5 text-body-sm text-ink-muted'>
                  {tour.description} · {tour.steps.length} bước
                </p>
              </div>
              <Button
                variant={isDone ? 'outline' : 'primary'}
                size='sm'
                onClick={() => startTour(tour.id)}
                aria-label={`${isDone ? 'Xem lại' : 'Bắt đầu'} hướng dẫn ${tour.title}`}
              >
                {isDone ? 'Xem lại' : 'Bắt đầu'}
                <Icon name='arrow-right' className='size-4' />
              </Button>
            </li>
          );
        })}
      </ol>
    </div>
  );
}
