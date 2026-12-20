// components/error/ErrorShell.tsx
import { BRAND } from '@/lib/brand';
import Head from 'next/head';
import { useTranslations } from 'next-intl';
import Link from 'next/link';
import { useRouter } from 'next/router';
import type { ReactNode } from 'react';
import MotionProvider from '../mascot/MotionProvider';
import { isCustomerArea } from '../site/area';
import Logo from '../ui/Logo';
import ThemeRoot from '../ui/ThemeRoot';

type ErrorShellProps = Readonly<{
  title: string;
  // Truyền hàm để biết đang ở khu người dùng (site = true: dùng cảnh có Kiến).
  children: ReactNode | ((site: boolean) => ReactNode);
  theme?: 'dashboard' | 'default';
}>;

export default function ErrorShell({
  title,
  children,
  theme = 'default',
}: ErrorShellProps) {
  const t = useTranslations('common.errorPage');
  const { asPath } = useRouter();
  // Khu người dùng: giao diện hướng B + Kiến. Vendor/admin/store giữ giao diện cũ.
  const site = theme !== 'dashboard' && isCustomerArea(asPath ?? '/');
  const content = typeof children === 'function' ? children(site) : children;

  if (site) {
    return (
      <MotionProvider>
        <ThemeRoot theme='site' className='flex min-h-screen flex-col'>
          <Head>
            <title>{`${title} — ${BRAND.name}`}</title>
          </Head>

          <header className='border-b border-line bg-card px-4 sm:px-6'>
            <div className='mx-auto flex h-15 max-w-page items-center justify-between lg:h-18'>
              <Logo size='sm' />
              <Link
                href='/'
                className='rounded-full px-3.5 py-2 text-body-sm font-medium text-ink-muted outline-none hover:bg-primary-tint hover:text-ink focus-visible:ring-2 focus-visible:ring-accent'
              >
                {t('backHome')}
              </Link>
            </div>
          </header>

          <main
            id='main-content'
            className='flex min-h-0 flex-1 flex-col justify-center'
          >
            {content}
          </main>
        </ThemeRoot>
      </MotionProvider>
    );
  }

  return (
    <ThemeRoot theme={theme} className='flex min-h-screen flex-col bg-page'>
      <Head>
        <title>{`${title} — ${BRAND.name}`}</title>
      </Head>

      <header className='border-b border-line bg-page px-4 py-4 shadow-header sm:px-6'>
        <div className='mx-auto flex max-w-page items-center justify-between'>
          <Logo size='sm' />
          <Link
            href='/'
            className='text-body-sm font-medium text-ink hover:underline'
          >
            {t('backHome')}
          </Link>
        </div>
      </header>

      <main
        id='main-content'
        className='flex flex-1 flex-col justify-center min-h-0'
      >
        {content}
      </main>
    </ThemeRoot>
  );
}
