import NotificationsProvider from '@/hooks/notifications/NotificationsProvider';
import AuthenticationProvider from '@/hooks/user/AuthenticationProvider';
import '@/styles/globals.css';
import { NextPage } from 'next';
import NextApp, { type AppContext, type AppProps } from 'next/app';
import { ReactElement, ReactNode } from 'react';

import ErrorBoundary from '@/components/error/ErrorBoundary';
import TourOverlay from '@/components/tour/TourOverlay';
import ToastContainer from '@/components/ui/ToastContainer';
import { type Locale, localeFromCookieHeader } from '@/i18n/config';
import LocaleProvider from '@/i18n/LocaleProvider';
import { beVietnamPro, play, playfairDisplay } from '@/styles/fonts';

export type NextPageWithLayout<P = object, IP = P> = NextPage<P, IP> & {
  getLayout?: (page: ReactElement) => ReactNode;
};

type AppPropsWithLayout = AppProps & {
  Component: NextPageWithLayout;
  locale: Locale;
};

export default function App({
  Component,
  pageProps,
  locale,
}: AppPropsWithLayout) {
  const getLayout = Component.getLayout ?? ((page) => page);

  return (
    <LocaleProvider initialLocale={locale}>
      <AuthenticationProvider>
        {/* Biến font cho token font-body / font-heading / font-brand, dùng được ở mọi trang */}
        <style jsx global>{`
          :root {
            --font-be-vietnam-pro: ${beVietnamPro.style.fontFamily};
            --font-playfair-display: ${playfairDisplay.style.fontFamily};
            --font-play: ${play.style.fontFamily};
          }
        `}</style>
        {/* Chỉ một AuthenticationProvider: lồng 2 cái thì cái ngoài không biết khi trang đăng nhập gọi
          setAccount, vẫn tưởng chưa đăng nhập và đẩy sang /authen/login (proxy lại đẩy về /) */}
        <ErrorBoundary>
          <NotificationsProvider>
            {getLayout(<Component {...pageProps} />)}
          </NotificationsProvider>
        </ErrorBoundary>
        <ToastContainer />
        {/* Tour hướng dẫn kiểu tooltip của khu người bán, chỉ hiện khi đang chạy một tour */}
        <TourOverlay />
      </AuthenticationProvider>
    </LocaleProvider>
  );
}

// Ngôn ngữ giao diện lấy từ cookie NEXT_LOCALE ngay khi render ở server, để HTML đầu tiên đã đúng
// ngôn ngữ (không nháy tiếng Việt rồi mới đổi). Đánh đổi: mọi trang render ở server mỗi request.
App.getInitialProps = async (appContext: AppContext) => {
  const appProps = await NextApp.getInitialProps(appContext);
  const cookieHeader =
    typeof window === 'undefined'
      ? appContext.ctx.req?.headers.cookie
      : document.cookie;
  return { ...appProps, locale: localeFromCookieHeader(cookieHeader) };
};
