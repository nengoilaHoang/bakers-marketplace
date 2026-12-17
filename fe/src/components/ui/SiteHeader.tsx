import { useTranslations } from 'next-intl';
import Link from 'next/link';
import { useRouter } from 'next/router';
import { useState } from 'react';
import NotificationBell from './NotificationBell';

import { cn } from '@/lib/cn';

import AccountMenu from './AccountMenu';
import CartLink from './CartLink';
import CreateMenu from './CreateMenu';
import Icon from './Icon';
import { IconLink } from './IconButton';
import Logo from './Logo';
import SearchBar from './SearchBar';

type NavItem = { labelKey: 'forum' | 'recipes' | 'shop'; href: string };

const MAIN_NAV: NavItem[] = [
  { labelKey: 'forum', href: '/' },
  { labelKey: 'recipes', href: '/recipes' },
  { labelKey: 'shop', href: '/products' },
];

type SiteHeaderProps = Readonly<{
  activeHref?: string;
}>;

export default function SiteHeader({ activeHref }: SiteHeaderProps) {
  const t = useTranslations('common.siteHeader');
  const router = useRouter();
  const [menuOpen, setMenuOpen] = useState(false);

  return (
    <header className='relative z-20 bg-page shadow-header'>
      {/* Hàng 1: logo · điều hướng chính · tài khoản */}
      <div className='grid grid-cols-[auto_1fr] md:grid-cols-[1fr_auto_1fr] h-15 items-center justify-between gap-4 border-b border-line px-3 lg:px-4'>
        <div className='col-start-1 justify-self-start'>
          <div className='hidden sm:block'>
            <Logo size='md' />
          </div>
          <div className='sm:hidden'>
            <Logo size='sm' showWordmark={false} />
          </div>
        </div>

        <nav
          aria-label={t('mainNav')}
          className='hidden lg:col-start-2 lg:block'
        >
          <ul className='flex items-center gap-2'>
            {MAIN_NAV.map((item) => (
              <li key={item.href}>
                <Link
                  href={item.href}
                  aria-current={activeHref === item.href ? 'page' : undefined}
                  className='inline-block px-3 py-2 text-lead font-medium text-ink uppercase outline-none hover:text-primary focus-visible:ring-2 focus-visible:ring-accent aria-[current=page]:underline aria-[current=page]:decoration-accent aria-[current=page]:decoration-2 aria-[current=page]:underline-offset-8'
                >
                  {t(`nav.${item.labelKey}`)}
                </Link>
              </li>
            ))}
          </ul>
        </nav>

        <div className='flex col-start-2 md:col-start-3 justify-self-end items-center gap-1.5 sm:gap-2.5'>
          <IconLink
            href='/me?tab=saved'
            label={t('savedPosts')}
            variant='ghost'
          >
            <Icon name='bookmark' className='size-6.5' />
          </IconLink>
          <CartLink />
          <NotificationBell />
          <AccountMenu />
          <button
            type='button'
            aria-label={menuOpen ? t('closeMenu') : t('openMenu')}
            aria-expanded={menuOpen}
            aria-controls='mobile-nav'
            onClick={() => setMenuOpen((open) => !open)}
            className='grid size-9.5 place-items-center rounded-full outline-none hover:bg-ink/5 focus-visible:ring-2 focus-visible:ring-accent lg:hidden'
          >
            <Icon name={menuOpen ? 'close' : 'menu'} className='size-6' />
          </button>
        </div>
      </div>

      {/* Menu mobile */}
      <nav
        id='mobile-nav'
        aria-label={t('mobileNav')}
        className={cn('border-b border-line lg:hidden', !menuOpen && 'hidden')}
      >
        <ul className='flex flex-col px-3 py-2'>
          {MAIN_NAV.map((item) => (
            <li key={item.href}>
              <Link
                href={item.href}
                aria-current={activeHref === item.href ? 'page' : undefined}
                onClick={() => setMenuOpen(false)}
                className='block rounded-control px-3 py-2.5 text-lead font-medium uppercase hover:bg-highlight-soft aria-[current=page]:bg-highlight-soft'
              >
                {t(`nav.${item.labelKey}`)}
              </Link>
            </li>
          ))}
        </ul>
      </nav>

      {/* Hàng 2: tìm theo nguyên liệu · tìm kiếm · tạo mới */}
      <div className='flex flex-col gap-2 border-b border-line px-3 py-2 lg:h-9.5 lg:flex-row lg:items-center lg:justify-between lg:px-4 lg:py-0'>
        <p className='text-caption font-light text-ink'>
          {t('ingredientPrompt')}{' '}
          <Link
            href='/recipes'
            className='rounded-control font-medium outline-none hover:underline hover:decoration-accent hover:decoration-2 hover:underline-offset-4 focus-visible:ring-2 focus-visible:ring-accent'
          >
            {t('ingredientLink')}
          </Link>
        </p>
        <div className='flex items-center gap-3'>
          <SearchBar
            formClassName='flex-1 lg:w-58 lg:flex-none'
            onSearch={(query) =>
              void router.push({
                pathname: '/recipes/search',
                query: query ? { q: query } : {},
              })
            }
          />
          <CreateMenu />
        </div>
      </div>
    </header>
  );
}
