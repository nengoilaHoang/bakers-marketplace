import { useLocale, useTranslations } from 'next-intl';

import Badge from '@/components/ui/Badge';
import Button from '@/components/ui/Button';
import Icon from '@/components/ui/Icon';
import Panel from '@/components/dashboard/Panel';
import { cn } from '@/lib/cn';

import { startTour, useDoneTours } from './tourStore';
import { vendorToursFor, type Tour } from './vendorTours';

const ICON_TONES: Record<Tour['tone'], string> = {
  default: 'bg-surface-soft text-ink-muted',
  success: 'bg-success-soft text-success-strong',
  warning: 'bg-warning-soft text-warning-strong',
  danger: 'bg-danger-soft text-danger-strong',
  info: 'bg-info-soft text-info-strong',
};

// Danh sách tour hướng dẫn + tiến độ (đã xem bao nhiêu tour), ở trang Hướng dẫn.
export default function TourList() {
  const t = useTranslations('vendorHelp.tourList');
  const tours = vendorToursFor(useLocale());
  const done = useDoneTours();
  const doneCount = tours.filter((tour) => done.includes(tour.id)).length;
  const percent = Math.round((doneCount / tours.length) * 100);

  return (
    <div className='flex flex-col gap-4'>
      <Panel>
        <div className='flex items-center justify-between gap-3'>
          <h2 className='text-body font-semibold text-ink'>{t('progress')}</h2>
          <span className='text-body-sm font-medium text-ink-muted'>
            {t('progressCount', { done: doneCount, total: tours.length })}
          </span>
        </div>
        <div
          role='progressbar'
          aria-label={t('progressLabel')}
          aria-valuemin={0}
          aria-valuemax={tours.length}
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
        {tours.map((tour, index) => {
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
                  {t('tourNumber', { number: index + 1 })}
                  {isDone && (
                    <Badge tone='success'>
                      <Icon name='check' className='size-3' />
                      {t('done')}
                    </Badge>
                  )}
                </p>
                <h3 className='mt-0.5 text-h5 font-semibold text-ink'>{tour.title}</h3>
                <p className='mt-0.5 text-body-sm text-ink-muted'>
                  {tour.description} · {t('stepCount', { count: tour.steps.length })}
                </p>
              </div>
              {/* Điện thoại: nút xuống dòng dưới phần chữ để chữ không bị bóp hẹp */}
              <div className='max-sm:w-full max-sm:pl-16'>
                <Button
                  variant={isDone ? 'outline' : 'primary'}
                  size='sm'
                  onClick={() => startTour(tour.id)}
                  aria-label={t(isDone ? 'replayLabel' : 'startLabel', { title: tour.title })}
                >
                  {t(isDone ? 'replay' : 'start')}
                  <Icon name='arrow-right' className='size-4' />
                </Button>
              </div>
            </li>
          );
        })}
      </ol>
    </div>
  );
}
