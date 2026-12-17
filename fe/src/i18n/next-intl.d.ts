import type { Locale } from './config';
import type { Messages } from './messages';

// Key dịch được TypeScript kiểm theo bản vi: gõ sai key là tsc báo lỗi
declare module 'next-intl' {
  interface AppConfig {
    Locale: Locale;
    Messages: Messages;
  }
}
