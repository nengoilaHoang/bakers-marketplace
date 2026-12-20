import Head from 'next/head';
import { useTranslations } from 'next-intl';
import type { ReactNode } from 'react';

import Mascot from '@/components/mascot/Mascot';
import MotionProvider from '@/components/mascot/MotionProvider';
import Icon from '@/components/ui/Icon';
import { IconLink } from '@/components/ui/IconButton';
import LanguageSwitch from '@/components/ui/LanguageSwitch';
import Logo from '@/components/ui/Logo';
import ThemeRoot from '@/components/ui/ThemeRoot';
import { BRAND } from '@/lib/brand';
import { cn } from '@/lib/cn';

import AuthArt from './AuthArt';

type AuthStatus = 'loading' | 'success' | 'error';

type AuthShellProps = Readonly<{
  title: string;
  description?: ReactNode;
  // Biểu tượng trạng thái phía trên tiêu đề (trang xác minh, gửi email, callback…).
  status?: AuthStatus;
  // Khối đăng nhập bằng tài khoản khác, hiện sau dòng "hoặc".
  social?: ReactNode;
  // Kiến của trang (đã cấu hình tư thế / biểu cảm). Bỏ trống: Kiến cầm bánh vẫy chào.
  mascot?: ReactNode;
  // split: thẻ hai phần (minh hoạ | form). stacked: form dài, Kiến ở dải đầu thẻ.
  layout?: 'split' | 'stacked';
  // Ghi đè nguyên tiêu đề tab (mặc định "<title> · <thương hiệu>").
  documentTitle?: string;
  // Thanh trên cùng (logo + nút đóng về trang chủ). Trang đổi email trước đây không có: tắt để không thêm link.
  topBar?: boolean;
  children?: ReactNode;
}>;

function StatusMark({ status }: { status: AuthStatus }) {
  if (status === 'loading') {
    return (
      <span
        aria-hidden
        className='mb-5 block size-9 animate-spin rounded-full border-3 border-primary-tint border-t-primary motion-reduce:animate-none'
      />
    );
  }

  const success = status === 'success';
  return (
    <span
      aria-hidden
      className={cn(
        'mb-5 grid size-11 place-items-center rounded-full',
        success ? 'bg-success-soft text-success' : 'bg-danger-soft text-danger',
      )}
    >
      <Icon name={success ? 'circle-check' : 'circle-alert'} className='size-6' />
    </span>
  );
}

function Heading({ title, description, status }: Pick<AuthShellProps, 'title' | 'description' | 'status'>) {
  return (
    <>
      {status && <StatusMark status={status} />}
      <h1 className='font-heading text-h1 font-semibold text-primary-deep'>{title}</h1>
      {description && <p className='mt-3 max-w-prose text-body text-ink-muted'>{description}</p>}
    </>
  );
}

// Khung trang đăng nhập / đăng ký (hướng B): nền kem, thẻ trắng hai phần —
// mảng minh hoạ peach có Kiến lớn và form. Mobile: Kiến nhỏ ngồi trên form.
export default function AuthShell({
  title,
  description,
  status,
  social,
  mascot,
  layout = 'split',
  documentTitle,
  topBar = true,
  children,
}: AuthShellProps) {
  const t = useTranslations('auth.shell');
  const kien = mascot ?? <Mascot pose='wave' prop='cake' />;
  const stacked = layout === 'stacked';

  return (
    <MotionProvider>
      <ThemeRoot theme='site' className='flex flex-col'>
        <Head>
          <title>{documentTitle ?? `${title} · ${BRAND.name}`}</title>
        </Head>
        {topBar && (
          <div className='mx-auto flex w-full max-w-page items-center justify-between px-4 pt-4 sm:px-6 lg:pt-6'>
            {/* Điện thoại: chỉ hiện biểu tượng, chữ thương hiệu dài đẩy nút đóng ra ngoài màn hình. */}
            <div className='flex sm:hidden'>
              <Logo size='sm' showWordmark={false} />
            </div>
            <div className='flex max-sm:hidden'>
              <Logo size='sm' />
            </div>
            <div className='flex items-center gap-2'>
              <LanguageSwitch />
              <IconLink href='/' label={t('backHome')} variant='ghost' size='md'>
                <Icon name='close' className='size-5.5' />
              </IconLink>
            </div>
          </div>
        )}

        <div className='flex flex-1 justify-center px-4 pt-4 pb-12 sm:px-6 items-start lg:items-center lg:pt-6 lg:pb-16'>
          {stacked ? (
            <div
              aria-live={status ? 'polite' : undefined}
              className='w-full max-w-4xl overflow-hidden rounded-card bg-card shadow-lift'
            >
              <header className='flex flex-col bg-highlight-soft sm:flex-row sm:items-end'>
                <AuthArt variant='band' mascot={kien} className='shrink-0 sm:w-52 sm:pt-8' />
                <div className='px-6 pt-4 pb-7 sm:py-9 sm:pr-10 sm:pl-2'>
                  <Heading title={title} description={description} status={status} />
                </div>
              </header>
              {/* Luôn có landmark main (kể cả lúc form đang khôi phục, chưa có nội dung) */}
              {children ? <main className='px-5 py-8 sm:px-10 sm:py-10'>{children}</main> : <main />}
            </div>
          ) : (
            <div className='grid w-full max-w-5xl overflow-hidden rounded-card bg-card shadow-lift lg:grid-cols-5'>
              <AuthArt mascot={kien} className='lg:col-span-2' />
              <main
                aria-live={status ? 'polite' : undefined}
                className='flex flex-col justify-center px-6 pt-8 pb-10 sm:px-12 lg:col-span-3 lg:px-16 lg:py-14'
              >
                <Heading title={title} description={description} status={status} />
                {children && <div className='mt-8 w-full'>{children}</div>}
                {social && (
                  <>
                    <div className='mt-7 flex w-full items-center gap-4 text-body-sm text-ink-subtle'>
                      <span className='h-px flex-1 bg-line' />
                      {t('or')}
                      <span className='h-px flex-1 bg-line' />
                    </div>
                    <div className='mt-5 flex w-full flex-col gap-2.5 sm:flex-row'>{social}</div>
                  </>
                )}
              </main>
            </div>
          )}
        </div>
      </ThemeRoot>
    </MotionProvider>
  );
}
