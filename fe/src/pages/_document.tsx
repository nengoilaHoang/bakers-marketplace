import Document, {
  type DocumentContext,
  type DocumentInitialProps,
  Head,
  Html,
  Main,
  NextScript,
} from 'next/document';

import { type Locale, localeFromCookieHeader } from '@/i18n/config';

type Props = DocumentInitialProps & { locale: Locale };

export default function AppDocument({ locale }: Props) {
  return (
    <Html lang={locale}>
      <Head>
        {/* Icon trang: cùng hình logo 4 vòng tròn (LogoMark) */}
        <link rel='icon' href='/favicon.ico' sizes='32x32' />
        <link rel='icon' href='/icon.svg' type='image/svg+xml' />
        <link rel='apple-touch-icon' href='/apple-touch-icon.png' />
      </Head>
      <body className='antialiased'>
        <Main />
        <NextScript />
      </body>
    </Html>
  );
}

// <html lang> theo ngôn ngữ đang chọn (cookie NEXT_LOCALE)
AppDocument.getInitialProps = async (ctx: DocumentContext): Promise<Props> => {
  const initialProps = await Document.getInitialProps(ctx);
  return {
    ...initialProps,
    locale: localeFromCookieHeader(ctx.req?.headers.cookie),
  };
};
