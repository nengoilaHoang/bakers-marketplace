import Avatar from '@/components/ui/Avatar';
import Container from '@/components/ui/Container';
import PillTabs from '@/components/ui/PillTabs';
import { User } from '@/types/user';
import Link from 'next/link';
import type { ReactNode } from 'react';

export type UserSection = 'posts' | 'recipes' | 'saved' | 'settings';

const SECTIONS: Array<{ id: UserSection; label: string; href: string }> = [
  { id: 'posts', label: 'Bài viết', href: '/me?tab=posts' },
  { id: 'recipes', label: 'Công thức', href: '/me?tab=recipes' },
  { id: 'saved', label: 'Đã lưu', href: '/me?tab=saved' },
  { id: 'settings', label: 'Cài đặt', href: '/settings' },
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

// Đầu trang hồ sơ / tài khoản: tiêu đề, ảnh đại diện + thông tin, nút thao tác và tab chuyển mục.
export default function UserHeader({
  title,
  tabsFilter = () => SECTIONS,
  active,
  account,
  profile,
  loading,
  actions,
}: UserHeaderProps) {
  const userTabs = tabsFilter(SECTIONS);
  const displayName = account?.displayName ?? profile?.displayName;
  const isLoading = loading ?? (!account && !profile);

  return (
    <div className='border-b-2 border-line'>
      <Container size='narrow' className='pt-14 pb-9'>
        <h1 className='text-h2 font-semibold text-ink'>{title}</h1>
        <div className='mt-4 flex flex-wrap items-center justify-between gap-4'>
          <div className='flex min-w-0 items-center gap-6'>
            <Avatar
              size='md'
              src={account?.avatarImgUrl ?? profile?.avatarImgUrl ?? null}
              label={
                displayName ? `Ảnh đại diện ${displayName}` : 'Ảnh đại diện'
              }
            />
            <div className='min-w-0'>
              {account ? (
                <>
                  <p className='truncate text-h4 font-medium text-ink'>
                    {account.displayName}
                  </p>
                  <p className='truncate text-body-sm font-light text-ink-muted'>
                    {account.email}
                  </p>
                  <Link
                    href={`/users/${account.id}`}
                    className='text-body-sm text-ink underline'
                  >
                    Xem hồ sơ công khai
                  </Link>
                </>
              ) : profile ? (
                <>
                  <p className='truncate text-h4 font-medium text-ink'>
                    {profile.displayName}
                  </p>
                  <p className='mt-1 text-body-sm font-light text-ink-muted'>
                    {profile.followerCount.toLocaleString('vi-VN')} người theo
                    dõi · {profile.followingCount.toLocaleString('vi-VN')} đang
                    theo dõi
                  </p>
                </>
              ) : isLoading ? (
                <div
                  aria-hidden
                  className='flex flex-col gap-2 motion-safe:animate-pulse'
                >
                  <div className='h-6 w-40 rounded-media bg-surface-soft' />
                  <div className='h-4 w-56 rounded-media bg-surface-soft' />
                </div>
              ) : null}
            </div>
          </div>
          {actions && (
            <div className='flex shrink-0 items-center gap-3'>{actions}</div>
          )}
        </div>
        <PillTabs
          label='Mục tài khoản'
          className='mt-8'
          items={userTabs.map((section) => ({
            label: section.label,
            href: section.href,
            active: section.id === active,
          }))}
        />
      </Container>
    </div>
  );
}
