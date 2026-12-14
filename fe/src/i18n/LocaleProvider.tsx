import { NextIntlClientProvider } from 'next-intl';
import { createContext, type ReactNode, useContext, useMemo, useState } from 'react';

import { type Locale, LOCALE_COOKIE, TIME_ZONE } from './config';
import { messages } from './messages';

type LocaleSwitch = Readonly<{ locale: Locale; setLocale: (next: Locale) => void }>;

const LocaleSwitchContext = createContext<LocaleSwitch | null>(null);

const ONE_YEAR = 60 * 60 * 24 * 365;

// Bọc cả app: ngôn ngữ ban đầu do _app đọc từ cookie (server và client cùng một giá trị nên không nháy).
export default function LocaleProvider({
  initialLocale,
  children,
}: Readonly<{ initialLocale: Locale; children: ReactNode }>) {
  const [locale, setLocaleState] = useState<Locale>(initialLocale);

  const value = useMemo<LocaleSwitch>(
    () => ({
      locale,
      setLocale: (next) => {
        document.cookie = `${LOCALE_COOKIE}=${next}; path=/; max-age=${ONE_YEAR}; samesite=lax`;
        document.documentElement.lang = next;
        setLocaleState(next);
      },
    }),
    [locale],
  );

  return (
    <LocaleSwitchContext.Provider value={value}>
      <NextIntlClientProvider locale={locale} messages={messages[locale]} timeZone={TIME_ZONE}>
        {children}
      </NextIntlClientProvider>
    </LocaleSwitchContext.Provider>
  );
}

export function useLocaleSwitch(): LocaleSwitch {
  const context = useContext(LocaleSwitchContext);
  if (!context) throw new Error('useLocaleSwitch must be used inside LocaleProvider');
  return context;
}
