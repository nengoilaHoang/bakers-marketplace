import { useTranslations } from 'next-intl';

import { ButtonLink } from '@/components/ui/Button';
import KienEmpty from '@/components/feed/KienEmpty';
import { ErrorState } from '@/components/ui/ErrorState';
import RecipeGrid, { RecipeGridSkeleton } from '@/components/ui/RecipeGrid';
import { useUserPublicRecipes } from '@/hooks/useMyRecipes';
import useAuth from '@/hooks/user/useAuthContext';
import { useFormat } from '@/utils/format';
import { toRecipeCardData } from '@/utils/recipeCard';

export default function UserRecipesTab({
  userId,
}: Readonly<{ userId?: string }>) {
  const t = useTranslations('community.userRecipes');
  const tCard = useTranslations('community.recipeCard');
  const format = useFormat();
  const { recipes, isLoading, error, retry } = useUserPublicRecipes(userId);
  const { account } = useAuth();
  // Trang của chính mình mới có nút tạo công thức.
  const isOwn = !userId || userId === account?.id;

  if (isLoading) return <RecipeGridSkeleton columns={3} count={3} />;

  if (error) {
    return (
      <ErrorState title={t('loadError')} message={error} onRetry={retry} />
    );
  }

  if (recipes.length === 0) {
    return (
      <KienEmpty
        title={t(isOwn ? 'empty.title' : 'emptyOther.title')}
        description={t(isOwn ? 'empty.description' : 'emptyOther.description')}
        line={t('empty.kien')}
        kien={{ pose: 'idle', expression: 'happy', prop: 'whisk-bowl' }}
        action={
          isOwn ? (
            <ButtonLink href='/recipes/new'>{t('empty.action')}</ButtonLink>
          ) : undefined
        }
      />
    );
  }

  return (
    <>
      {isOwn && (
        <div className='mb-6 flex justify-end'>
          <ButtonLink href='/recipes/new' size='sm'>
            {t('add')}
          </ButtonLink>
        </div>
      )}
      <RecipeGrid
        recipes={recipes.map((recipe) =>
          toRecipeCardData(recipe, tCard, format),
        )}
        columns={3}
        savable={false}
      />
    </>
  );
}
