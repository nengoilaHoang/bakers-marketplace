import { useTranslations } from 'next-intl';
import Link from 'next/link';
import { useRouter } from 'next/router';
import type { ReactNode } from 'react';

import Breadcrumb, { type BreadcrumbItem } from '@/components/ui/Breadcrumb';
import Icon from '@/components/ui/Icon';
import { faqSectionFor } from '@/components/vendor/help/faqSearch';
import PageTitle from '@/components/ui/PageTitle';
import { cn } from '@/lib/cn';

type DashboardPageProps = Readonly<{
  // Tiêu đề trang (h1) và <title> của tab.
  title: string;
  // Nội dung h1 khi cần khác title, ví dụ kèm nhãn trạng thái.
  heading?: ReactNode;
  description?: ReactNode;
  breadcrumb?: BreadcrumbItem[];
  // Các nút hành động bên phải tiêu đề.
  actions?: ReactNode;
  // page: bảng và lưới, rộng hết khung nội dung. narrow: form, trang chi tiết.
  size?: 'page' | 'narrow';
  children: ReactNode;
}>;

// Khung nội dung cho mọi trang trong khu quản lý (vendor, admin), đặt bên trong DashboardLayout.
export default function DashboardPage({
  title,
  heading,
  description,
  breadcrumb,
  actions,
  size = 'page',
  children,
}: DashboardPageProps) {
  // Trang vendor có nhóm hỏi đáp: link "?" cạnh tiêu đề nhảy tới đúng nhóm (admin không có).
  const t = useTranslations('common.dashboard');
  const { asPath } = useRouter();
  const helpSection = faqSectionFor(asPath);
  return (
    <div
      className={cn(
        'mx-auto w-full px-4 py-6 sm:px-8 sm:py-8 lg:py-10',
        // page: trải hết khung nội dung (bảng nhiều cột không phải cuộn ngang); narrow: form, chi tiết.
        size === 'narrow' && 'max-w-narrow',
      )}
    >
      <PageTitle title={title} />

      {breadcrumb && <Breadcrumb items={breadcrumb} className='-ml-2 mb-2' />}

      {/* Điện thoại: nút hành động xuống dòng dưới tiêu đề, trải hết chiều ngang */}
      <header data-tour='page-header' className='flex flex-wrap items-end justify-between gap-4 max-sm:gap-3'>
        <div className='min-w-0'>
          {/* items-start: tiêu đề kèm badge xuống dòng thì nút "?" vẫn đứng cạnh dòng đầu */}
          <div className='flex items-start gap-2'>
            <h1 className='min-w-0 text-h2 font-semibold text-ink wrap-break-word'>{heading ?? title}</h1>
            {helpSection && (
              <Link
                href={`/vendors/help#${helpSection}`}
                aria-label={t('pageHelp')}
                title={t('pageHelp')}
                className='inline-flex size-8 shrink-0 items-center justify-center rounded-full text-ink-muted transition-colors outline-none hover:bg-ink/5 hover:text-ink focus-visible:ring-2 focus-visible:ring-accent'
              >
                <Icon name='help' className='size-5' />
              </Link>
            )}
          </div>
          {description && (
            <p className='mt-1 text-body-sm text-ink-muted'>{description}</p>
          )}
        </div>
        {actions && (
          <div data-tour='page-actions' className='flex flex-wrap items-center gap-2 max-sm:w-full'>
            {actions}
          </div>
        )}
      </header>

      <div className='mt-6 flex flex-col gap-6 sm:mt-8'>{children}</div>
    </div>
  );
}
