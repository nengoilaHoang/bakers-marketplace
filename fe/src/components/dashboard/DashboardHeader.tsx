import { useTranslations } from 'next-intl';
import type { ReactNode } from 'react';

import AccountMenu from '@/components/ui/AccountMenu';
import Badge from '@/components/ui/Badge';
import Icon from '@/components/ui/Icon';
import IconButton from '@/components/ui/IconButton';
import LanguageSwitch from '@/components/ui/LanguageSwitch';
import Logo from '@/components/ui/Logo';
import NotificationBell from '@/components/ui/NotificationBell';

import { useDashboardNav } from './DashboardNavContext';

type DashboardHeaderProps = Readonly<{
  // Nhãn nhỏ cạnh logo, ví dụ "Quản trị".
  label?: string;
  // Điều khiển riêng của từng khu, đặt bên trái menu tài khoản (dưới lg: thành hàng riêng dưới header).
  actions?: ReactNode;
}>;

// Header gọn cho khu quản lý (vendor, admin): nút menu (dưới lg), logo, nhãn khu vực, chuông thông báo,
// menu tài khoản.
export default function DashboardHeader({ label, actions }: DashboardHeaderProps) {
  const t = useTranslations('common.dashboard');
  const nav = useDashboardNav();

  return (
    <header className='relative z-20 bg-page shadow-header'>
      {/* Dưới lg hàng có thể xuống dòng: `actions` nằm thành hàng thứ hai, rộng hết header */}
      <div className='flex flex-wrap items-center justify-between border-b border-line lg:h-15 lg:flex-nowrap lg:gap-4 lg:px-4'>
        <div className='flex h-15 min-w-0 items-center gap-2 pl-2 sm:gap-3 sm:pl-3 lg:h-auto lg:pl-0'>
          {nav && (
            <div className='lg:hidden'>
              <IconButton
                label={nav.open ? t('closeNav') : t('openNav')}
                variant='ghost'
                aria-expanded={nav.open}
                aria-controls={nav.drawerId}
                onClick={() => nav.setOpen(!nav.open)}
              >
                <Icon name='menu' className='size-6' />
              </IconButton>
            </div>
          )}
          {/* Điện thoại: chỉ còn biểu tượng logo để header không tràn ngang */}
          <div className='hidden sm:block'>
            <Logo size='md' />
          </div>
          <div className='sm:hidden'>
            <Logo size='sm' showWordmark={false} />
          </div>
          {label && <Badge tone='neutral'>{label}</Badge>}
        </div>

        {/* Dưới lg khung này "trong suốt" (contents) để actions xuống hàng riêng; từ lg giữ bố cục cũ */}
        <div className='contents lg:flex lg:h-full lg:min-w-0 lg:items-center lg:gap-3.5'>
          {actions && (
            <div
              data-tour='header-actions'
              className='order-last flex w-full min-w-0 items-center empty:hidden border-t border-line px-3 py-2 lg:order-0 lg:h-full lg:w-auto lg:border-t-0 lg:px-0 lg:py-0'
            >
              {actions}
            </div>
          )}
          <div className='flex h-15 shrink-0 items-center gap-1 border-l border-line pr-2 pl-2 sm:gap-1.5 sm:pr-3 sm:pl-3 lg:h-full lg:pr-0'>
            <LanguageSwitch className='mr-1.5' />
            <NotificationBell />
            <AccountMenu />
          </div>
        </div>
      </div>
    </header>
  );
}
