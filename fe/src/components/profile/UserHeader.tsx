import { useTranslations } from 'next-intl';

import Avatar from '@/components/ui/Avatar';
import Container from '@/components/ui/Container';
import Icon from '@/components/ui/Icon';
import PillTabs from '@/components/ui/PillTabs';
import { User } from '@/types/user';
import Link from 'next/link';
import type { ReactNode } from 'react';

export type UserSection = 'posts' | 'recipes' | 'saved' | 'settings';

// Nhãn tab dịch lúc render (key trong community.userHeader.tabs)
const SECTIONS: Array<{ id: UserSection; href: string }> = [
  { id: 'posts', href: '/me?tab=posts' },
  { id: 'recipes', href: '/me?tab=recipes' },
  { id: 'saved', href: '/me?tab=saved' },
  { id: 'settings', href: '/settings' },
];

type UserHeaderProfile = Readonly<{
  displayName: string;
  avatarImgUrl?: string | null;
  followerCount: number;
  followingCount: number;
}>;

type UserHeaderProps = Readonly<{
  title: string;
  tabsFilter?: (
    tabs: Array<{ id: UserSection; label: string; href: string }>,
  ) => Array<{ id: UserSection; label: string; href: string }>;
  active?: UserSection;
  account?: User | null;
  profile?: UserHeaderProfile | null;
  loading?: boolean;
  actions?: ReactNode;
}>;

// Đầu trang hồ sơ / tài khoản (hướng B): tiêu đề, thẻ hồ sơ có dải giấy ren, ảnh đại diện nổi lên,
// thông tin + số liệu, nút thao tác, tab chuyển mục có thanh chọn trượt.
export default function UserHeader({
  title,
  tabsFilter = (tabs) => tabs,
  active,
  account,
  profile,
  loading,
  actions,
}: UserHeaderProps) {
  const t = useTranslations('community.userHeader');
  const userTabs = tabsFilter(
    SECTIONS.map((section) => ({ ...section, label: t(`tabs.${section.id}`) })),
  );
  const displayName = account?.displayName ?? profile?.displayName;
  const isLoading = loading ?? (!account && !profile);

  return (
    <div className='pt-8 lg:pt-12'>
      <Container size='narrow'>
        <h1 className='font-heading text-h2 font-bold text-primary-deep'>{title}</h1>
        <div className='mt-5 rounded-card bg-card shadow-rest'>
          {/* Dải giấy ren peach trên đầu thẻ hồ sơ (trang trí). */}
          <div
            aria-hidden
            className='h-16 rounded-t-card bg-highlight-soft scallop-edge [--scallop-color:var(--color-highlight-soft)] sm:h-20'
          />
          <div className='flex flex-col gap-5 px-5 pb-6 sm:flex-row sm:items-start sm:justify-between sm:px-8'>
            <div className='flex min-w-0 flex-col gap-3 sm:flex-row sm:items-start sm:gap-5'>
              <div className='relative -mt-12 w-fit shrink-0 rounded-full bg-card p-1.5 shadow-rest'>
                <Avatar
                  size='md'
                  src={account?.avatarImgUrl ?? profile?.avatarImgUrl ?? null}
                  label={
                    displayName ? t('avatar', { name: displayName }) : t('avatarFallback')
                  }
                />
              </div>
              <div className='relative min-w-0 sm:pt-5'>
                {account ? (
                  <>
                    <p className='truncate font-heading text-h3 font-bold text-primary-deep'>
                      {account.displayName}
                    </p>
                    <p className='truncate text-body-sm text-ink-muted'>
                      {account.email}
                    </p>
                    <Link
                      href={`/users/${account.id}`}
                      className='mt-1 inline-flex items-center gap-1 rounded-control text-body-sm font-semibold text-rose-700 outline-none hover:underline hover:underline-offset-4 focus-visible:ring-2 focus-visible:ring-accent'
                    >
                      {t('viewPublicProfile')}
                      <Icon name='chevron-right' className='size-4' />
                    </Link>
                  </>
                ) : profile ? (
                  <>
                    <p className='truncate font-heading text-h3 font-bold text-primary-deep'>
                      {profile.displayName}
                    </p>
                    <p className='mt-1 flex flex-wrap gap-x-5 gap-y-1 text-body-sm text-ink-muted'>
                      <span>
                        {t.rich('followers', {
                          count: profile.followerCount,
                          strong: (chunks) => (
                            <strong className='font-semibold text-ink'>{chunks}</strong>
                          ),
                        })}
                      </span>
                      <span>
                        {t.rich('following', {
                          count: profile.followingCount,
                          strong: (chunks) => (
                            <strong className='font-semibold text-ink'>{chunks}</strong>
                          ),
                        })}
                      </span>
                    </p>
                  </>
                ) : isLoading ? (
                  <div
                    aria-hidden
                    className='flex flex-col gap-2 motion-safe:animate-pulse'
                  >
                    <div className='h-7 w-44 rounded-full bg-plum-50' />
                    <div className='h-4 w-56 rounded-full bg-plum-50' />
                  </div>
                ) : null}
              </div>
            </div>
            {actions && (
              <div className='relative flex shrink-0 flex-wrap items-center gap-2 sm:pt-6'>{actions}</div>
            )}
          </div>
          <div className='border-t border-line px-3 py-3 sm:px-6'>
            <PillTabs
              label={t('tabsLabel')}
              items={userTabs.map((section) => ({
                label: section.label,
                href: section.href,
                active: section.id === active,
              }))}
            />
          </div>
        </div>
      </Container>
    </div>
  );
}
