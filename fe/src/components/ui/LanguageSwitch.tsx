import { useTranslations } from 'next-intl';

import { LOCALES } from '@/i18n/config';
import { useLocaleSwitch } from '@/i18n/LocaleProvider';
import { cn } from '@/lib/cn';

// Nút đổi ngôn ngữ giao diện VI | EN: bấm vào bất kỳ đâu trên nút là đổi sang ngôn ngữ còn lại.
// Đổi xong áp dụng ngay, không tải lại trang.
export default function LanguageSwitch({ className }: Readonly<{ className?: string }>) {
  const t = useTranslations('common.language');
  const { locale, setLocale } = useLocaleSwitch();
  const next = LOCALES[(LOCALES.indexOf(locale) + 1) % LOCALES.length];
  const label = t('switchTo', { language: t(next) });

  return (
    <button
      type='button'
      aria-label={label}
      title={label}
      onClick={() => setLocale(next)}
      className={cn(
        'group inline-flex shrink-0 items-center rounded-full bg-primary-tint p-0.5 outline-none focus-visible:ring-2 focus-visible:ring-accent',
        className,
      )}
    >
      {LOCALES.map((option) => (
        <span
          key={option}
          aria-hidden
          lang={option}
          className={cn(
            'inline-flex h-7 items-center rounded-full px-2.5 text-caption font-semibold uppercase transition-colors',
            option === locale ? 'bg-card text-primary-deep shadow-rest' : 'text-ink-muted group-hover:text-ink',
          )}
        >
          {option}
        </span>
      ))}
    </button>
  );
}
