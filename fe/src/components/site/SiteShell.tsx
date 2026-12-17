import Head from 'next/head';
import { useTranslations } from 'next-intl';
import type { ReactNode } from 'react';

import CornerMascot from '@/components/mascot/CornerMascot';
import MotionProvider from '@/components/mascot/MotionProvider';
import ThemeRoot from '@/components/ui/ThemeRoot';
import { BRAND } from '@/lib/brand';
import { cn } from '@/lib/cn';

import SiteFooterB from './SiteFooterB';
import SiteHeaderB from './SiteHeaderB';
import SideDecor from './SideDecor';

export type SiteShellProps = Readonly<{
  title?: string;
  children: ReactNode;
  activeHref?: string;
  hideFooter?: boolean;
  mainClassName?: string;
  className?: string;
}>;

// Khung khu người dùng (hướng B): theme 'site' (nền peach-50), header/footer mới, linh vật.
// Vendor/admin vẫn dùng ui/SiteLayout qua DashboardLayout.
export default function SiteShell({ title, children, activeHref, hideFooter = false, mainClassName, className }: SiteShellProps) {
  const t = useTranslations('common.layout');
  return (
    <MotionProvider>
      {/* isolate: hình trang trí hai lề (-z-10) nằm trên nền trang nhưng dưới mọi nội dung */}
      <ThemeRoot theme='site' className={cn('isolate flex min-h-screen flex-col', className)}>
        <SideDecor />
        {title && (
          <Head>
            <title>{`${title} — ${BRAND.name}`}</title>
          </Head>
        )}
        <a
          href='#main-content'
          className='sr-only z-50 rounded-control bg-ink px-4 py-2 text-body-sm text-page focus:not-sr-only focus:fixed focus:top-4 focus:left-4'
        >
          {t('skipToContent')}
        </a>

        <SiteHeaderB activeHref={activeHref} />

        {/* Điện thoại: chừa đáy để nội dung cuối trang cuộn lên khỏi Kiến góc màn hình */}
        <main id='main-content' className={cn('flex min-h-0 flex-1 flex-col max-sm:pb-16', mainClassName)}>
          {children}
        </main>

        {!hideFooter && <SiteFooterB />}
        <CornerMascot />
      </ThemeRoot>
    </MotionProvider>
  );
}
