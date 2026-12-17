// Ngôn ngữ giao diện: lưu ở cookie NEXT_LOCALE, mặc định tiếng Việt. URL không đổi theo ngôn ngữ.
export const LOCALES = ['vi', 'en'] as const;
export type Locale = (typeof LOCALES)[number];

export const DEFAULT_LOCALE: Locale = 'vi';
export const LOCALE_COOKIE = 'NEXT_LOCALE';
// Giờ hiển thị luôn theo giờ Việt Nam (server và trình duyệt ra cùng một kết quả)
export const TIME_ZONE = 'Asia/Ho_Chi_Minh';

export function resolveLocale(value: string | undefined | null): Locale {
  return LOCALES.find((locale) => locale === value) ?? DEFAULT_LOCALE;
}

// "a=1; NEXT_LOCALE=en" → "en"
export function localeFromCookieHeader(header: string | undefined): Locale {
  const pair = header
    ?.split(';')
    .map((part) => part.trim())
    .find((part) => part.startsWith(`${LOCALE_COOKIE}=`));
  return resolveLocale(pair?.slice(LOCALE_COOKIE.length + 1));
}
