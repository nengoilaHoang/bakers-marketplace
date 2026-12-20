import { useTranslations } from 'next-intl';

import Input from '@/components/ui/Input';
import Select from '@/components/ui/Select';
import { useFormat } from '@/utils/format';

import { RANGE_PRESETS, vnDate, type RangePreset, type useStatisticsRange } from './useStatisticsRange';

type RangeFilterProps = Readonly<{
  state: ReturnType<typeof useStatisticsRange>;
  // Chú thích nhỏ cạnh bộ lọc (số liệu tính theo mốc nào)
  hint?: string;
}>;

// Bộ lọc thời gian dùng chung cho các trang thống kê: chọn nhanh hoặc tự chọn từ ngày – đến ngày.
export default function RangeFilter({ state, hint }: RangeFilterProps) {
  const { preset, range, setPreset, setCustom } = state;
  const today = vnDate();
  const t = useTranslations('vendor.statsShared.range');
  const { formatDate } = useFormat();

  return (
    <div className='flex flex-col gap-2'>
      <div className='flex flex-wrap items-center gap-3'>
        <Select
          data-tour='stats-range'
          wrapperClassName='max-sm:w-full'
          aria-label={t('ariaLabel')}
          value={preset}
          onChange={(event) => setPreset(event.target.value as RangePreset)}
        >
          {RANGE_PRESETS.map((item) => (
            <option key={item} value={item}>
              {t(`presets.${item}`)}
            </option>
          ))}
        </Select>
        {preset === 'custom' ? (
          <span className='flex flex-wrap items-center gap-2 text-body-sm text-ink-muted'>
            <Input
              type='date'
              size='sm'
              aria-label={t('from')}
              value={range.from}
              max={range.to}
              onChange={(event) => event.target.value && setCustom({ from: event.target.value })}
              className='w-auto'
            />
            {t('between')}
            <Input
              type='date'
              size='sm'
              aria-label={t('to')}
              value={range.to}
              min={range.from}
              max={today}
              onChange={(event) => event.target.value && setCustom({ to: event.target.value })}
              className='w-auto'
            />
          </span>
        ) : (
          <span className='text-body-sm text-ink-muted'>
            {formatDate(`${range.from}T00:00:00`)} – {formatDate(`${range.to}T00:00:00`)}
          </span>
        )}
      </div>
      {hint && <p className='text-caption font-light text-ink-muted'>{hint}</p>}
    </div>
  );
}
