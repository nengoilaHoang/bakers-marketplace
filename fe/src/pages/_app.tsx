import NotificationsProvider from '@/hooks/notifications/NotificationsProvider';
import AuthenticationProvider from '@/hooks/user/AuthenticationProvider';
import '@/styles/globals.css';
import { NextPage } from 'next';
import type { AppProps } from 'next/app';
import { ReactElement, ReactNode } from 'react';

import ErrorBoundary from '@/components/error/ErrorBoundary';
import TourOverlay from '@/components/tour/TourOverlay';
import ToastContainer from '@/components/ui/ToastContainer';
import { beVietnamPro, play, playfairDisplay } from '@/styles/fonts';

export type NextPageWithLayout<P = object, IP = P> = NextPage<P, IP> & {
  getLayout?: (page: ReactElement) => ReactNode;
};

type AppPropsWithLayout = AppProps & {
  Component: NextPageWithLayout;
};

export default function App({ Component, pageProps }: AppPropsWithLayout) {
  const getLayout = Component.getLayout ?? ((page) => page);

  return (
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
        <NotificationsProvider>{getLayout(<Component {...pageProps} />)}</NotificationsProvider>
      </ErrorBoundary>
      <ToastContainer />
      {/* Tour hướng dẫn kiểu tooltip của khu người bán, chỉ hiện khi đang chạy một tour */}
      <TourOverlay />
    </AuthenticationProvider>
  );
}
