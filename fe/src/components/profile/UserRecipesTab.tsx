import { ButtonLink } from '@/components/ui/Button';
import KienEmpty from '@/components/feed/KienEmpty';
import { ErrorState } from '@/components/ui/ErrorState';
import RecipeGrid, { RecipeGridSkeleton } from '@/components/ui/RecipeGrid';
import { useUserPublicRecipes } from '@/hooks/useMyRecipes';
import { toRecipeCardData } from '@/utils/recipeCard';

export default function UserRecipesTab({
  userId,
}: Readonly<{ userId?: string }>) {
  const { recipes, isLoading, error, retry } = useUserPublicRecipes(userId);

  if (isLoading) return <RecipeGridSkeleton columns={3} count={3} />;

  if (error) {
    return (
      <ErrorState
        title='Không thể tải công thức của bạn'
        message={error}
        onRetry={retry}
      />
    );
  }

  if (recipes.length === 0) {
    return (
      <KienEmpty
        title='Bạn chưa có công thức nào'
        description='Hãy tạo công thức đầu tiên để bắt đầu chia sẻ cùng cộng đồng.'
        line='Bột đã đánh xong, chỉ chờ công thức!'
        kien={{ pose: 'idle', expression: 'happy', prop: 'whisk-bowl' }}
        action={<ButtonLink href='/recipes/new'>Tạo công thức mới</ButtonLink>}
      />
    );
  }

  return (
    <>
      <div className='mb-6 flex justify-end'>
        <ButtonLink href='/recipes/new' size='sm'>
          + Thêm công thức
        </ButtonLink>
      </div>
      <RecipeGrid
        recipes={recipes.map(toRecipeCardData)}
        columns={3}
        savable={false}
      />
    </>
  );
}
