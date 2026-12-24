import { useTranslations } from 'next-intl';

import { cn } from '@/lib/cn';
import type { AmountPoint } from '@/types/statistics';

export type BarChartItem = {
  key: string;
  label: string;
  value: number;
  display?: string;
};

type BarChartProps = Readonly<{
  points?: AmountPoint[];
  bucket?: 'day' | 'month';
  items?: BarChartItem[];
  // Tên số liệu (đọc cho trình đọc màn hình và tiêu đề bảng)
  label: string;
  formatValue: (value: number) => string;
  heightClassName?: string;
  className?: string;
}>;

// "2026-11-05" → "05/11", "2026-11" → "11/2026"
function periodLabel(period: string, bucket: 'day' | 'month'): string {
  return bucket === 'day'
    ? `${period.slice(8, 10)}/${period.slice(5, 7)}`
    : `${period.slice(5, 7)}/${period.slice(0, 4)}`;
}

// Biểu đồ cột: hỗ trợ chuỗi thời gian (points + bucket) hoặc danh mục (items).
export default function BarChart({
  points,
  bucket = 'day',
  items,
  label,
  formatValue,
  heightClassName = 'h-56',
  className,
}: BarChartProps) {
  const t = useTranslations('vendor.statsShared.barChart');
  const isTimeSeries = !items;

  const bars = items
    ? items.map((item) => ({
        key: item.key,
        label: item.label,
        value: item.value,
        primaryText: item.display ?? formatValue(item.value),
        secondaryText: null as string | null,
      }))
    : (points ?? []).map((point) => ({
        key: point.period,
        label: periodLabel(point.period, bucket),
        value: point.amount,
        primaryText: formatValue(point.amount),
        secondaryText: t('orders', { count: point.orderCount }),
      }));

  const max = Math.max(...bars.map((bar) => bar.value), 0);
  // Nhãn trục ngang thưa ra cho khỏi chồng nhau: tối đa khoảng 8 nhãn
  const labelEvery = isTimeSeries ? Math.max(1, Math.ceil(bars.length / 8)) : 1;

  return (
    <figure className={cn('flex flex-col gap-3', className)}>
      <div className='flex items-baseline justify-between gap-3 text-caption text-ink-muted'>
        <span>{t('max', { value: formatValue(max) })}</span>
        {isTimeSeries && (
          <span>{bucket === 'day' ? t('byDay') : t('byMonth')}</span>
        )}
      </div>

      <div
        aria-hidden
        className={cn(
          'relative flex items-end border-b border-line',
          isTimeSeries ? 'gap-0.5' : 'gap-2',
          heightClassName,
        )}
      >
        {bars.map((bar, index) => {
          const height = max > 0 ? (bar.value / max) * 100 : 0;
          const alignClass =
            index === 0
              ? 'left-0'
              : index === bars.length - 1
                ? 'right-0'
                : 'left-1/2 -translate-x-1/2';
          return (
            <div
              key={bar.key}
              className='group relative flex h-full min-w-0 flex-1 items-end'
            >
              {/* Vùng rê chuột cao bằng cả khung, dễ trỏ hơn cột thấp */}
              <div
                className={cn(
                  'w-full rounded-t-tick transition-colors',
                  bar.value > 0
                    ? 'bg-primary group-hover:bg-primary-strong'
                    : 'bg-line',
                )}
                // Chiều cao tính lúc chạy theo số liệu (ngoại lệ được phép của design system)
                style={{
                  height: bar.value > 0 ? `${Math.max(height, 2)}%` : '2px',
                }}
              />
              <div
                className={cn(
                  'pointer-events-none absolute bottom-full z-10 mb-1 hidden w-max max-w-52 rounded-box bg-ink px-3 py-2 text-caption whitespace-normal wrap-break-word text-on-primary shadow-soft group-hover:block',
                  alignClass,
                )}
              >
                <p className='font-medium'>{bar.label}</p>
                <p>{bar.primaryText}</p>
                {bar.secondaryText && <p>{bar.secondaryText}</p>}
              </div>
            </div>
          );
        })}
      </div>

      <div aria-hidden className={cn('flex', isTimeSeries ? 'gap-0.5' : 'gap-2')}>
        {bars.map((bar, index) => (
          <span
            key={bar.key}
            title={bar.label}
            className={cn(
              'min-w-0 flex-1 text-micro text-ink-muted',
              isTimeSeries
                ? cn(
                    'flex',
                    index === 0 ? 'justify-start' : 'justify-center',
                  )
                : 'truncate text-center',
            )}
          >
            {index % labelEvery === 0 ? (
              isTimeSeries ? (
                <span className='whitespace-nowrap'>{bar.label}</span>
              ) : (
                bar.label
              )
            ) : (
              ''
            )}
          </span>
        ))}
      </div>

      <table className='sr-only'>
        <caption>{label}</caption>
        <thead>
          <tr>
            <th>{isTimeSeries ? (bucket === 'day' ? t('day') : t('month')) : label}</th>
            <th>{label}</th>
            {isTimeSeries && <th>{t('orderCount')}</th>}
          </tr>
        </thead>
        <tbody>
          {bars.map((bar) => (
            <tr key={bar.key}>
              <td>{bar.label}</td>
              <td>{bar.primaryText}</td>
              {bar.secondaryText && <td>{bar.secondaryText}</td>}
            </tr>
          ))}
        </tbody>
      </table>
    </figure>
  );
}
