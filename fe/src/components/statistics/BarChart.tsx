import { useTranslations } from 'next-intl';

import { cn } from '@/lib/cn';
import type { AmountPoint } from '@/types/statistics';

type BarChartProps = Readonly<{
  points: AmountPoint[];
  bucket: 'day' | 'month';
  // Tên số liệu (đọc cho trình đọc màn hình và tiêu đề bảng)
  label: string;
  formatValue: (value: number) => string;
  className?: string;
}>;

// "2026-11-05" → "05/11", "2026-11" → "11/2026"
function periodLabel(period: string, bucket: 'day' | 'month'): string {
  return bucket === 'day' ? `${period.slice(8, 10)}/${period.slice(5, 7)}` : `${period.slice(5, 7)}/${period.slice(0, 4)}`;
}

// Biểu đồ cột một chuỗi số liệu theo thời gian: một màu, rê chuột xem số của từng cột, kèm bảng ẩn cho trình đọc màn hình.
export default function BarChart({ points, bucket, label, formatValue, className }: BarChartProps) {
  const t = useTranslations('vendor.statsShared.barChart');
  const max = Math.max(...points.map((point) => point.amount), 0);
  // Nhãn trục ngang thưa ra cho khỏi chồng nhau: tối đa khoảng 8 nhãn
  const labelEvery = Math.max(1, Math.ceil(points.length / 8));

  return (
    <figure className={cn('flex flex-col gap-3', className)}>
      <div className='flex items-baseline justify-between gap-3 text-caption text-ink-muted'>
        <span>{t('max', { value: formatValue(max) })}</span>
        <span>{bucket === 'day' ? t('byDay') : t('byMonth')}</span>
      </div>

      <div aria-hidden className='relative flex h-56 items-end gap-0.5 border-b border-line'>
        {points.map((point) => {
          const height = max > 0 ? (point.amount / max) * 100 : 0;
          return (
            <div key={point.period} className='group relative flex h-full min-w-0 flex-1 items-end'>
              {/* Vùng rê chuột cao bằng cả khung, dễ trỏ hơn cột thấp */}
              <div
                className={cn(
                  'w-full rounded-t-tick transition-colors',
                  point.amount > 0 ? 'bg-primary group-hover:bg-primary-strong' : 'bg-line',
                )}
                // Chiều cao tính lúc chạy theo số liệu (ngoại lệ được phép của design system)
                style={{ height: point.amount > 0 ? `${Math.max(height, 2)}%` : '2px' }}
              />
              <div className='pointer-events-none absolute bottom-full left-1/2 z-10 mb-1 hidden -translate-x-1/2 rounded-box bg-ink px-3 py-2 text-caption whitespace-nowrap text-on-primary shadow-soft group-hover:block'>
                <p className='font-medium'>{periodLabel(point.period, bucket)}</p>
                <p>{formatValue(point.amount)}</p>
                <p>{t('orders', { count: point.orderCount })}</p>
              </div>
            </div>
          );
        })}
      </div>

      <div aria-hidden className='flex gap-0.5'>
        {points.map((point, index) => (
          <span key={point.period} className='min-w-0 flex-1 text-center text-micro text-ink-muted'>
            {index % labelEvery === 0 ? periodLabel(point.period, bucket) : ''}
          </span>
        ))}
      </div>

      <table className='sr-only'>
        <caption>{label}</caption>
        <thead>
          <tr>
            <th>{bucket === 'day' ? t('day') : t('month')}</th>
            <th>{label}</th>
            <th>{t('orderCount')}</th>
          </tr>
        </thead>
        <tbody>
          {points.map((point) => (
            <tr key={point.period}>
              <td>{periodLabel(point.period, bucket)}</td>
              <td>{formatValue(point.amount)}</td>
              <td>{point.orderCount}</td>
            </tr>
          ))}
        </tbody>
      </table>
    </figure>
  );
}
