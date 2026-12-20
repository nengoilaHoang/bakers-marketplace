import { useTranslations } from 'next-intl';
import Link from 'next/link';
import { useRouter } from 'next/router';
import { useState } from 'react';

import AccountMenu from '@/components/ui/AccountMenu';
import CartLink from '@/components/ui/CartLink';
import CreateMenu from '@/components/ui/CreateMenu';
import Icon from '@/components/ui/Icon';
import { IconLink } from '@/components/ui/IconButton';
import Logo from '@/components/ui/Logo';
import useAuth from '@/hooks/user/useAuthContext';
import LanguageSwitch from '@/components/ui/LanguageSwitch';
import NotificationBell from '@/components/ui/NotificationBell';
import SearchBar from '@/components/ui/SearchBar';
import { cn } from '@/lib/cn';

type NavItem = { labelKey: 'forum' | 'recipes' | 'shop'; href: string };

const MAIN_NAV: NavItem[] = [
  { labelKey: 'forum', href: '/' },
  { labelKey: 'recipes', href: '/recipes' },
  { labelKey: 'shop', href: '/products' },
];

type SiteHeaderBProps = Readonly<{
  activeHref?: string;
}>;

function IngredientLink({ className }: { className?: string }) {
  const t = useTranslations('common.siteHeader');
  return (
    <p className={cn('text-caption text-ink-muted', className)}>
      {t('ingredientPrompt')}{' '}
      <Link
        href='/recipes'
        className='rounded-control font-semibold text-primary-strong outline-none hover:underline hover:decoration-accent hover:decoration-2 hover:underline-offset-4 focus-visible:ring-2 focus-visible:ring-accent'
      >
        {t('ingredientLink')}
      </Link>
    </p>
  );
}

// Header khu người dùng theo hướng B: nền thẻ trắng, dính trên cùng, nav dạng viên thuốc.
// Giữ đủ chức năng của ui/SiteHeader (header cũ vẫn dùng cho trang mockup).
export default function SiteHeaderB({ activeHref }: SiteHeaderBProps) {
  const t = useTranslations('common.siteHeader');
  const tLanguage = useTranslations('common.language');
  const router = useRouter();
  const [menuOpen, setMenuOpen] = useState(false);
  const { isAuthenticated } = useAuth();

  const search = (id: string, formClassName?: string) => (
    <SearchBar
      id={id}
      variant='pill'
      placeholder={t('searchPlaceholder')}
      formClassName={formClassName}
      onSearch={(query) =>
        void router.push({
          pathname: '/recipes/search',
          query: query ? { q: query } : {},
        })
      }
    />
  );

  return (
    <>
      <header className='relative z-30 border-b border-line bg-card lg:sticky lg:top-0'>
        <div className='mx-auto flex h-15 max-w-page items-center gap-3 px-3 sm:px-6 lg:h-18 lg:gap-6'>
          <div className='shrink-0'>
            <div className='hidden sm:block'>
              <Logo size='sm' />
            </div>
            <div className='sm:hidden'>
              <Logo size='sm' showWordmark={false} />
            </div>
          </div>

          <nav aria-label={t('mainNav')} className='hidden lg:block'>
            <ul className='flex items-center gap-1'>
              {MAIN_NAV.map((item) => (
                <li key={item.href}>
                  <Link
                    href={item.href}
                    aria-current={activeHref === item.href ? 'page' : undefined}
                    className='inline-block rounded-full px-2.5 py-2 font-medium whitespace-nowrap xl:px-3.5 text-ink-muted outline-none transition-colors hover:bg-primary-tint hover:text-ink focus-visible:ring-2 focus-visible:ring-accent aria-[current=page]:bg-primary-tint aria-[current=page]:text-primary-deep'
                  >
                    {t(`nav.${item.labelKey}`)}
                  </Link>
                </li>
              ))}
            </ul>
          </nav>

          {/* Ô tìm trong header từ xl; lg–xl dùng hàng tìm kiếm bên dưới để header không tràn ngang */}
          <div className='hidden min-w-44 flex-1 xl:block xl:max-w-md'>
            {search('site-search')}
          </div>

          <div className='ml-auto flex items-center gap-1 sm:gap-2'>
            <IconLink
              href='/me?tab=saved'
              label={t('savedPosts')}
              variant='ghost'
            >
              <Icon name='bookmark' className='size-6' />
            </IconLink>
            {/* Điện thoại: nút đổi ngôn ngữ nằm trong menu (#mobile-nav) để header không chật */}
            <div className='hidden sm:flex'>
              <LanguageSwitch />
            </div>
            <CartLink />
            <NotificationBell />
            <div className='hidden lg:block'>
              <CreateMenu variant={isAuthenticated ? 'primary' : 'outline'} />
            </div>
            <AccountMenu uppercaseLogin={false} />
            <button
              type='button'
              aria-label={menuOpen ? t('closeMenu') : t('openMenu')}
              aria-expanded={menuOpen}
              aria-controls='mobile-nav'
              onClick={() => setMenuOpen((open) => !open)}
              className='grid size-9.5 place-items-center rounded-full outline-none hover:bg-primary-tint focus-visible:ring-2 focus-visible:ring-accent lg:hidden'
            >
              <Icon name={menuOpen ? 'close' : 'menu'} className='size-6' />
            </button>
          </div>
        </div>

        {/* Menu mobile */}
        <nav
          id='mobile-nav'
          aria-label={t('mobileNav')}
          className={cn(
            'border-t border-line lg:hidden',
            !menuOpen && 'hidden',
          )}
        >
          <ul className='flex flex-col gap-1 px-3 py-2'>
            {MAIN_NAV.map((item) => (
              <li key={item.href}>
                <Link
                  href={item.href}
                  aria-current={activeHref === item.href ? 'page' : undefined}
                  onClick={() => setMenuOpen(false)}
                  className='block rounded-full px-4 py-2.5 font-medium text-ink-muted hover:bg-primary-tint aria-[current=page]:bg-primary-tint aria-[current=page]:text-primary-deep'
                >
                  {t(`nav.${item.labelKey}`)}
                </Link>
              </li>
            ))}
          </ul>
          <div className='flex items-center justify-between gap-3 border-t border-line px-7 py-3 sm:hidden'>
            <span className='text-body-sm font-medium text-ink-muted'>{tLanguage('label')}</span>
            <LanguageSwitch />
          </div>
        </nav>

        {/* Hàng tìm kiếm trên mobile/tablet (và màn lg–xl: chỉ còn ô tìm, nút Tạo + gợi ý nguyên liệu đã có ở trên) */}
        <div className='flex flex-col gap-1.5 border-t border-line px-3 py-2 sm:px-6 lg:mx-auto lg:w-full lg:max-w-page xl:hidden'>
          <div className='flex items-center gap-2'>
            {search('site-search-mobile', 'flex-1')}
            <div className='lg:hidden'>
              <CreateMenu />
            </div>
          </div>
          <IngredientLink className='px-1 lg:hidden' />
        </div>
      </header>

      {/* Gợi ý tìm theo nguyên liệu (desktop): dải mỏng dưới header, cuộn đi theo trang */}
      <div className='hidden border-b border-line bg-card lg:block'>
        <IngredientLink className='mx-auto flex h-9 max-w-page items-center gap-1 px-6' />
      </div>
    </>
  );
}
