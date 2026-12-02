import { readEnum, readString, useUrlFilters } from '@/hooks/useUrlFilters';
import type { StatisticsQuery } from '@/types/statistics';

export const RANGE_PRESETS = ['7d', '30d', 'month', 'year', 'custom'] as const;
export type RangePreset = (typeof RANGE_PRESETS)[number];

export const RANGE_PRESET_LABELS: Record<RangePreset, string> = {
  '7d': '7 ngày qua',
  '30d': '30 ngày qua',
  month: 'Tháng này',
  year: 'Năm nay',
  custom: 'Tự chọn khoảng ngày',
};

const DAY_MS = 24 * 60 * 60 * 1000;
const DATE_PATTERN = /^\d{4}-\d{2}-\d{2}$/;

// Ngày (giờ Việt Nam) dạng YYYY-MM-DD, lùi `minusDays` ngày.
export function vnDate(minusDays = 0): string {
  return new Intl.DateTimeFormat('en-CA', { timeZone: 'Asia/Ho_Chi_Minh' }).format(new Date(Date.now() - minusDays * DAY_MS));
}

function presetQuery(preset: Exclude<RangePreset, 'custom'>): Required<StatisticsQuery> {
  const today = vnDate();
  if (preset === '7d') return { from: vnDate(6), to: today };
  if (preset === 'month') return { from: `${today.slice(0, 7)}-01`, to: today };
  if (preset === 'year') return { from: `${today.slice(0, 4)}-01-01`, to: today };
  return { from: vnDate(29), to: today };
}

// Khoảng thời gian thống kê nằm trên URL (?range=…&from=…&to=…), F5 hay gửi link vẫn giữ.
export function useStatisticsRange() {
  const { query, isReady, update } = useUrlFilters();
  const preset = readEnum(query.range, RANGE_PRESETS) ?? '30d';
  const from = readString(query.from);
  const to = readString(query.to);
  const fallback = presetQuery('30d');

  const range: Required<StatisticsQuery> =
    preset === 'custom'
      ? {
          from: from && DATE_PATTERN.test(from) ? from : fallback.from,
          to: to && DATE_PATTERN.test(to) ? to : fallback.to,
        }
      : presetQuery(preset);

  return {
    preset,
    range,
    isReady,
    key: `${range.from}|${range.to}`,
    update,
    setPreset: (next: RangePreset) =>
      update(next === 'custom' ? { range: next, from: range.from, to: range.to } : { range: next, from: undefined, to: undefined }),
    setCustom: (patch: StatisticsQuery) => update({ range: 'custom', from: range.from, to: range.to, ...patch }),
  };
}
