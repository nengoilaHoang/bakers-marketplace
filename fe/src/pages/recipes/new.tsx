import { useTranslations } from 'next-intl';
import { useRouter } from 'next/router';

import AppLayout from '@/components/layout/AppLayout';
import RecipeForm from '@/components/recipe/RecipeForm';
import Container from '@/components/ui/Container';
import PageTitle from '@/components/ui/PageTitle';
import { createRecipe } from '@/services/recipes';

export default function CreateRecipePage() {
  const t = useTranslations('community.recipePage');
  const router = useRouter();

  return (
    <>
      <PageTitle title={t('newPageTitle')} />

      <Container size='narrow' className='pt-10 pb-20 lg:pt-14'>
        <h1 className='font-heading text-h1 font-semibold text-primary-deep'>
          {t('newTitle')}
        </h1>
        <p className='mt-2 text-body text-ink-muted'>
          {t('newSubtitle')}
        </p>

        <div className='mt-8'>
          <RecipeForm
            submitLabel={t('create')}
            cancelHref='/me?tab=recipes'
            onSubmit={async (values) => {
              const recipe = await createRecipe(values);
              await router.replace(`/recipes/${encodeURIComponent(recipe.id)}`);
            }}
          />
        </div>
      </Container>
    </>
  );
}

CreateRecipePage.getLayout = function getLayout(page: React.ReactElement) {
  return <AppLayout>{page}</AppLayout>;
};
