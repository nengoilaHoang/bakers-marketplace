import { useTranslations } from 'next-intl';

import { LOCALES } from '@/i18n/config';
import { useLocaleSwitch } from '@/i18n/LocaleProvider';
import { cn } from '@/lib/cn';

// Nút đổi ngôn ngữ giao diện VI | EN. Đổi xong áp dụng ngay, không tải lại trang.
export default function LanguageSwitch({ className }: Readonly<{ className?: string }>) {
  const t = useTranslations('common.language');
  const { locale, setLocale } = useLocaleSwitch();

  return (
    <div
      role='group'
      aria-label={t('label')}
      className={cn('inline-flex shrink-0 items-center rounded-full bg-primary-tint p-0.5', className)}
    >
      {LOCALES.map((option) => {
        const active = option === locale;
        return (
          <button
            key={option}
            type='button'
            lang={option}
            aria-pressed={active}
            title={t(option)}
            onClick={() => setLocale(option)}
            className={cn(
              'h-7 rounded-full px-2.5 text-caption font-semibold uppercase transition-colors outline-none focus-visible:ring-2 focus-visible:ring-accent',
              active ? 'bg-card text-primary-deep shadow-rest' : 'text-ink-muted hover:text-ink',
            )}
          >
            {option}
          </button>
        );
      })}
    </div>
  );
}
