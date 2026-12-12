import Link from 'next/link';

import MascotRestore from '@/components/mascot/MascotRestore';
import Icon from '@/components/ui/Icon';
import Logo from '@/components/ui/Logo';
import { BRAND } from '@/lib/brand';

const EXPLORE_LINKS = [
  { label: 'Diễn đàn', href: '/' },
  { label: 'Công thức', href: '/recipes' },
  { label: 'Tìm theo nguyên liệu', href: '/recipes/search' },
];

const ACCOUNT_LINKS = [
  { label: 'Trang của tôi', href: '/me' },
  { label: 'Bài viết đã lưu', href: '/me?tab=saved' },
  { label: 'Cài đặt', href: '/settings' },
];

function FooterLinks({ id, title, links }: { id: string; title: string; links: Array<{ label: string; href: string }> }) {
  return (
    <nav aria-labelledby={id}>
      <h2 id={id} className='font-semibold text-on-primary'>
        {title}
      </h2>
      <ul className='mt-3 flex flex-col gap-1'>
        {links.map((link) => (
          <li key={link.href}>
            <Link
              href={link.href}
              className='inline-block rounded-control py-0.5 text-body-sm text-plum-100 outline-none transition-colors hover:text-on-primary hover:underline hover:underline-offset-4 focus-visible:ring-2 focus-visible:ring-accent'
            >
              {link.label}
            </Link>
          </li>
        ))}
      </ul>
    </nav>
  );
}

// Footer khu người dùng theo hướng B: nền plum đậm, mép trên răng cưa như giấy lót bánh.
// Giữ đủ link của ui/SiteFooter.
export default function SiteFooterB() {
  return (
    <footer className='mt-16 bg-plum-800 text-plum-100 scallop-edge-top [--scallop-color:var(--color-plum-800)]'>
      <div className='mx-auto max-w-page px-4 pt-12 pb-6 sm:px-6'>
        <div className='grid gap-10 md:grid-cols-[2fr_1fr_1fr] lg:gap-8'>
          <section aria-label='Giới thiệu'>
            <Logo tone='inverse' size='sm' />
            <p className='mt-4 max-w-sm text-body-sm text-plum-100'>{BRAND.tagline}</p>
          </section>
          <FooterLinks id='footer-explore' title='Khám phá' links={EXPLORE_LINKS} />
          <FooterLinks id='footer-account' title='Tài khoản' links={ACCOUNT_LINKS} />
        </div>

        <div className='mt-12 flex flex-wrap items-center justify-center gap-x-6 gap-y-2 border-t border-plum-100/20 pt-5 text-caption text-plum-100/80'>
          <span className='flex items-center gap-1'>
            <Icon name='copyright' className='size-3.5' />
            {new Date().getFullYear()} {BRAND.name}. Bảo lưu mọi quyền.
          </span>
          <MascotRestore />
        </div>
      </div>
    </footer>
  );
}
