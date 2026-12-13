import { Html, Head, Main, NextScript } from 'next/document';

export default function Document() {
  return (
    <Html lang='vi'>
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
