import { useTranslations } from 'next-intl';
import { useRouter } from 'next/router';

import AppLayout from '@/components/layout/AppLayout';
import SavedPostsTab from '@/components/profile/SavedPostsTab';
import UserHeader from '@/components/profile/UserHeader';
import UserPostsTab from '@/components/profile/UserPostsTab';
import UserRecipesTab from '@/components/profile/UserRecipesTab';
import Container from '@/components/ui/Container';
import PageTitle from '@/components/ui/PageTitle';
import useAuth from '@/hooks/user/useAuthContext';

const TABS = [
  { id: 'posts', Content: UserPostsTab },
  { id: 'recipes', Content: UserRecipesTab },
  { id: 'saved', Content: SavedPostsTab },
] as const;

export default function MePage() {
  const t = useTranslations('community.me');
  const router = useRouter();
  const { account } = useAuth();
  const activeTab = TABS.find((tab) => tab.id === router.query.tab) ?? TABS[0];
  const { Content } = activeTab;
  const tabTitle = t(`tabs.${activeTab.id}`);

  return (
    <>
      <PageTitle title={tabTitle} />
      <UserHeader
        title={t('title')}
        active={activeTab.id}
        account={account}
      />

      <Container size='narrow' className='pt-10 pb-16'>
        <h2 className='font-heading text-h3 font-semibold text-primary-deep'>{tabTitle}</h2>
        <div className='mt-5'>{router.isReady && <Content />}</div>
      </Container>
    </>
  );
}

MePage.getLayout = function getLayout(page: React.ReactElement) {
  return <AppLayout>{page}</AppLayout>;
};
