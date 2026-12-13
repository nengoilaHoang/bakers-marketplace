import type { useTranslations } from 'next-intl';

export type Greeting = Readonly<{ title: string; line: string }>;

type T = ReturnType<typeof useTranslations<'community.feed.greeting'>>;
type Period = 'generic' | 'morning' | 'noon' | 'afternoon' | 'evening';

function periodFor(hour: number | null): Period {
  if (hour === null || !Number.isFinite(hour)) return 'generic';
  const h = ((Math.floor(hour) % 24) + 24) % 24;
  if (h >= 5 && h < 11) return 'morning';
  if (h >= 11 && h < 13) return 'noon';
  if (h >= 13 && h < 18) return 'afternoon';
  return 'evening';
}

// Lời chào theo buổi cho bảng tin. hour = giờ địa phương (0–23); null khi chưa biết giờ (lúc render phía server).
// Sáng 5–10h, trưa 11–12h, chiều 13–17h, tối 18h tới trước 5h sáng.
export function greetingFor(hour: number | null, t: T): Greeting {
  const period = periodFor(hour);
  return { title: t(`${period}.title`), line: t(`${period}.line`) };
}
