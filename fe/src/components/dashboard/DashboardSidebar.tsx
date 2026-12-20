import { useTranslations } from 'next-intl';
import Link from 'next/link';
import { useRouter } from 'next/router';
import { useEffect, useId, useRef, useState } from 'react';

import { cn } from '@/lib/cn';

import Icon, { type IconName } from '@/components/ui/Icon';
import IconButton from '@/components/ui/IconButton';
import Logo from '@/components/ui/Logo';

import { useDashboardNav } from './DashboardNavContext';

export type DashboardNavItem = {
  label: string;
  href: string;
  icon: IconName;
  // Chỉ sáng khi đúng trang này (dùng cho trang tổng quan), mặc định sáng cho cả trang con.
  exact?: boolean;
  inners?: Array<{ label: string; href: string }>;
};

function isActive(
  pathname: string,
  item: Pick<DashboardNavItem, 'href' | 'exact'>,
) {
  return item.exact ? pathname === item.href : pathname.startsWith(item.href);
}

function SidebarItem({
  item,
  pathname,
  onNavigate,
}: Readonly<{
  item: DashboardNavItem;
  pathname: string;
  // Có ngăn kéo (trong DashboardLayout): bấm mục thì đóng ngăn kéo; menu con hiện ở mọi cỡ màn hình.
  // Không có (trang /mockup): màn hình hẹp chỉ còn hàng mục chính cuộn ngang như cũ.
  onNavigate?: () => void;
}>) {
  const t = useTranslations('common.dashboard');
  const inners = item.inners ?? [];
  const active = isActive(pathname, item) || inners.some((inner) => inner.href === pathname);
  const submenuId = useId();
  const [open, setOpen] = useState(active);

  // Mở sẵn menu con khi đang ở trang thuộc mục này.
  useEffect(() => {
    if (active) queueMicrotask(() => setOpen(true));
  }, [active]);

  return (
    <li className='shrink-0'>
      <div
        className={cn(
          'flex items-center rounded-control text-body-sm transition-colors',
          active
            ? 'bg-secondary-soft font-semibold text-ink'
            : 'text-ink-muted hover:bg-surface-soft hover:text-ink',
        )}
      >
        <Link
          href={item.href}
          aria-current={active ? 'page' : undefined}
          onClick={onNavigate}
          className='flex flex-1 items-center gap-3 rounded-control px-4 py-2.5 whitespace-nowrap outline-none focus-visible:ring-2 focus-visible:ring-accent'
        >
          <Icon name={item.icon} className='size-5 shrink-0' />
          {item.label}
        </Link>

        {inners.length > 0 && (
          <button
            type='button'
            aria-expanded={open}
            aria-controls={submenuId}
            aria-label={open ? t('collapseItem', { label: item.label }) : t('expandItem', { label: item.label })}
            onClick={() => setOpen((current) => !current)}
            className={cn(
              'mr-1 rounded-control p-2 text-ink-muted transition-transform duration-200 outline-none hover:text-ink focus-visible:ring-2 focus-visible:ring-accent',
              onNavigate ? 'block max-lg:p-3' : 'hidden lg:block',
              !open && '-rotate-90',
            )}
          >
            <Icon name='chevron-down' className='size-4' />
          </button>
        )}
      </div>

      {inners.length > 0 && (
        <div
          className={cn(
            'transition-[grid-template-rows] duration-200 ease-out',
            onNavigate ? 'grid' : 'hidden lg:grid',
            open ? 'grid-rows-[1fr]' : 'grid-rows-[0fr]',
          )}
        >
          <ul
            id={submenuId}
            aria-hidden={!open}
            className='mt-1 ml-6 space-y-0.5 overflow-hidden border-l-2 border-line'
          >
            {inners.map((inner) => {
              const innerActive = pathname === inner.href;

              return (
                <li key={inner.href}>
                  <Link
                    href={inner.href}
                    tabIndex={open ? undefined : -1}
                    aria-current={innerActive ? 'page' : undefined}
                    onClick={onNavigate}
                    className={cn(
                      'block rounded-r-control py-2 pl-4 max-lg:py-2.5 text-body-sm transition-colors',
                      innerActive
                        ? 'bg-surface-soft font-semibold text-ink'
                        : 'text-ink-muted hover:bg-surface-soft hover:text-ink',
                    )}
                  >
                    {inner.label}
                  </Link>
                </li>
              );
            })}
          </ul>
        </div>
      )}
    </li>
  );
}

// Điều hướng của khu quản lý (vendor, admin): cột trái từ lg. Màn hình hẹp hơn: ngăn kéo trượt từ trái,
// mở bằng nút menu ở DashboardHeader (đóng khi chọn mục, bấm nền mờ hoặc Esc). Mục có `inners` mở ra menu con.
export default function DashboardSidebar({
  items,
  label,
}: Readonly<{
  items: DashboardNavItem[];
  // Tên vùng điều hướng cho trình đọc màn hình.
  label: string;
}>) {
  const t = useTranslations('common.dashboard');
  const { pathname } = useRouter();
  const drawer = useDashboardNav();
  const open = drawer?.open ?? false;
  const asideRef = useRef<HTMLElement>(null);
  const closeRef = useRef<HTMLButtonElement>(null);

  // Ngăn kéo đang mở: khoá cuộn nền, focus vào nút đóng, Esc để đóng, Tab chỉ chạy trong ngăn kéo.
  // Đóng lại thì trả focus về nút menu.
  useEffect(() => {
    if (!open || !drawer) return;
    const root = document.documentElement;
    const previousOverflow = root.style.overflow;
    root.style.overflow = 'hidden';
    closeRef.current?.focus();
    const { setOpen, drawerId } = drawer;

    const onKey = (event: KeyboardEvent) => {
      if (event.key === 'Escape') {
        setOpen(false);
        return;
      }
      if (event.key !== 'Tab' || !asideRef.current) return;
      const focusable = Array.from(
        asideRef.current.querySelectorAll<HTMLElement>('a[href], button:not([disabled])'),
      ).filter((element) => element.tabIndex >= 0 && element.getClientRects().length > 0);
      const first = focusable[0];
      const last = focusable[focusable.length - 1];
      if (!first || !last) return;
      if (event.shiftKey && document.activeElement === first) {
        event.preventDefault();
        last.focus();
      } else if (!event.shiftKey && document.activeElement === last) {
        event.preventDefault();
        first.focus();
      }
    };
    document.addEventListener('keydown', onKey);
    return () => {
      document.removeEventListener('keydown', onKey);
      root.style.overflow = previousOverflow;
      Array.from(document.querySelectorAll<HTMLElement>('[aria-controls]'))
        .find((element) => element.getAttribute('aria-controls') === drawerId)
        ?.focus({ preventScroll: true });
    };
  }, [open, drawer]);

  const close = drawer ? () => drawer.setOpen(false) : undefined;

  return (
    <>
      {/* Nền mờ sau ngăn kéo (chỉ màn hình hẹp): bấm vào để đóng */}
      {open && (
        <div
          aria-hidden
          onClick={close}
          className='fixed inset-0 z-50 bg-ink/40 lg:hidden'
        />
      )}
      <aside
        ref={asideRef}
        id={drawer?.drawerId}
        data-tour='dashboard-sidebar'
        aria-label={label}
        aria-modal={open ? true : undefined}
        role={open ? 'dialog' : undefined}
        className={cn(
          'shrink-0 bg-surface lg:w-65 lg:border-r lg:border-line',
          drawer
            ? cn(
                'max-lg:fixed max-lg:inset-y-0 max-lg:left-0 max-lg:z-50 max-lg:flex max-lg:w-80 max-lg:max-w-[calc(100vw-3rem)] max-lg:flex-col max-lg:shadow-raised max-lg:transition-[translate,visibility] max-lg:duration-200 max-lg:ease-out motion-reduce:transition-none',
                open ? 'max-lg:visible max-lg:translate-x-0' : 'max-lg:invisible max-lg:-translate-x-full',
              )
            : 'max-lg:border-b max-lg:border-line',
        )}
      >
        {drawer && (
          <div className='flex h-15 shrink-0 items-center justify-between gap-3 border-b border-line pr-2 pl-4 lg:hidden'>
            <Logo size='sm' />
            <IconButton ref={closeRef} label={t('closeNav')} variant='ghost' onClick={close}>
              <Icon name='close' className='size-5' />
            </IconButton>
          </div>
        )}
        <nav
          className={cn(
            'px-2 py-2 lg:py-4',
            drawer ? 'max-lg:min-h-0 max-lg:flex-1 max-lg:overflow-y-auto max-lg:py-3' : 'overflow-x-auto',
          )}
        >
          <ul className={cn('flex gap-1', drawer ? 'flex-col' : 'lg:flex-col')}>
            {items.map((item) => (
              <SidebarItem key={item.href} item={item} pathname={pathname} onNavigate={close} />
            ))}
          </ul>
        </nav>
      </aside>
    </>
  );
}
