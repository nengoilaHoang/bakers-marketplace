import { useLocale } from 'next-intl';

import { type Locale, TIME_ZONE } from '@/i18n/config';

// Ngày giờ: dd/mm/yyyy và 24 giờ ở cả hai ngôn ngữ (en-GB thay vì en-US để 12/09 không bị đọc thành
// 9 tháng 12), luôn theo giờ Việt Nam. Tiền: vẫn ghi VND, chỉ đổi dấu phân cách hàng nghìn.
const INTL_LOCALE: Record<Locale, string> = { vi: 'vi-VN', en: 'en-GB' };

function toValidDate(value: string | null | undefined) {
  if (!value) return null;
  const date = new Date(value);
  return Number.isNaN(date.getTime()) ? null : date;
}

export type Format = Readonly<{
  formatDate: (value: string | null | undefined) => string | undefined;
  formatDayMonth: (value: string | null | undefined) => string | undefined;
  formatTime: (value: string | null | undefined) => string | undefined;
  formatDateTime: (value: string | null | undefined) => string | undefined;
  formatMoney: (value: number, currency?: string) => string;
}>;

const cache = new Map<Locale, Format>();

export function createFormat(locale: Locale): Format {
  const cached = cache.get(locale);
  if (cached) return cached;

  const intlLocale = INTL_LOCALE[locale];
  const dateFormatter = new Intl.DateTimeFormat(intlLocale, {
    day: '2-digit',
    month: '2-digit',
    year: 'numeric',
    timeZone: TIME_ZONE,
  });
  const dateTimeFormatter = new Intl.DateTimeFormat(intlLocale, {
    day: '2-digit',
    month: '2-digit',
    year: 'numeric',
    hour: '2-digit',
    minute: '2-digit',
    hourCycle: 'h23',
    timeZone: TIME_ZONE,
  });
  const timeFormatter = new Intl.DateTimeFormat(intlLocale, {
    hour: '2-digit',
    minute: '2-digit',
    hourCycle: 'h23',
    timeZone: TIME_ZONE,
  });
  const numberFormatter = new Intl.NumberFormat(intlLocale);

  // "12/09/2026" — undefined khi không có hoặc sai định dạng
  const formatDate = (value: string | null | undefined) => {
    const date = toValidDate(value);
    return date ? dateFormatter.format(date) : undefined;
  };

  const format: Format = {
    formatDate,
    // "12/09" — ngày gọn cho chỗ hẹp (cắt từ ngày đầy đủ để giữ dấu "/")
    formatDayMonth: (value) => formatDate(value)?.slice(0, 5),
    // "14:30"
    formatTime: (value) => {
      const date = toValidDate(value);
      return date ? timeFormatter.format(date) : undefined;
    },
    // vi: "14:30 12/09/2026", en: "12/09/2026, 14:30"
    formatDateTime: (value) => {
      const date = toValidDate(value);
      return date ? dateTimeFormatter.format(date) : undefined;
    },
    // "125.000 VND" (en: "125,000 VND")
    formatMoney: (value, currency = 'VND') => `${numberFormatter.format(value)} ${currency}`,
  };
  cache.set(locale, format);
  return format;
}

// Trong component: định dạng theo ngôn ngữ đang chọn
export function useFormat(): Format {
  return createFormat(useLocale());
}

// Hàm cũ: luôn tiếng Việt. Chỗ nào hiển thị cho người dùng nên chuyển sang useFormat().
export const { formatDate, formatDayMonth, formatTime, formatDateTime, formatMoney } = createFormat('vi');
