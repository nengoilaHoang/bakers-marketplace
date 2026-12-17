import { useTranslations } from 'next-intl';
import Link from 'next/link';

import { BRAND } from '@/lib/brand';

import Icon from './Icon';
import Logo from './Logo';

type FooterLink = { labelKey: 'forum' | 'recipes' | 'searchByIngredient' | 'myPage' | 'savedPosts' | 'settings'; href: string };

const EXPLORE_LINKS: FooterLink[] = [
  { labelKey: 'forum', href: '/' },
  { labelKey: 'recipes', href: '/recipes' },
  { labelKey: 'searchByIngredient', href: '/recipes/search' },
];

const ACCOUNT_LINKS: FooterLink[] = [
  { labelKey: 'myPage', href: '/me' },
  { labelKey: 'savedPosts', href: '/me?tab=saved' },
  { labelKey: 'settings', href: '/settings' },
];

function FooterLinks({
  id,
  title,
  links,
}: {
  id: string;
  title: string;
  links: FooterLink[];
}) {
  const t = useTranslations('common.siteFooter');
  return (
    <nav aria-labelledby={id}>
      <h2 id={id} className='text-lead font-semibold uppercase'>
        {title}
      </h2>
      <ul className='mt-4 flex flex-col gap-1.5'>
        {links.map((link) => (
          <li key={link.href}>
            <Link href={link.href} className='text-caption hover:underline'>
              {t(`links.${link.labelKey}`)}
            </Link>
          </li>
        ))}
      </ul>
    </nav>
  );
}

export default function SiteFooter() {
  const t = useTranslations('common.siteFooter');
  const tb = useTranslations('common.brand');
  return (
    <footer className='bg-primary-deep text-on-primary'>
      <div className='mx-auto max-w-page px-4 pt-8 pb-4 sm:px-6'>
        <div className='grid gap-10 md:grid-cols-[2fr_1fr_1fr] lg:gap-8'>
          <section aria-label={t('about')}>
            <Logo tone='inverse' />
            <p className='mt-4 max-w-sm text-body-sm font-light'>{tb('tagline')}</p>
          </section>
          <FooterLinks id='footer-explore' title={t('explore')} links={EXPLORE_LINKS} />
          <FooterLinks id='footer-account' title={t('account')} links={ACCOUNT_LINKS} />
        </div>

        <div className='mt-12 flex items-center justify-center gap-1 border-t border-on-primary/40 pt-4 text-caption'>
          <Icon name='copyright' className='size-3.5' />
          <span>
            {t('copyright', { year: new Date().getFullYear(), name: BRAND.name })}
          </span>
        </div>
      </div>
    </footer>
  );
}
