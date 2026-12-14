import { createTranslator, type useTranslations } from 'next-intl';

import type { RecipeCardData } from '@/components/ui/RecipeCard';
import { messages } from '@/i18n/messages';
import type { Recipe } from '@/types/recipe';

import { createFormat, type Format } from './format';

type T = ReturnType<typeof useTranslations<'community.recipeCard'>>;

// Mặc định tiếng Việt cho chỗ gọi cũ chưa truyền t / format
const viT = createTranslator({
  locale: 'vi',
  messages: messages.vi,
  namespace: 'community.recipeCard',
}) as unknown as T;

// Chuyển công thức từ API sang dữ liệu thẻ: chỉ điền những gì API có (không có sao, tác giả, thời gian nấu).
// Trong component nên truyền t = useTranslations('community.recipeCard') và format = useFormat().
export function toRecipeCardData(
  recipe: Recipe,
  t: T = viT,
  format: Format = createFormat('vi'),
): RecipeCardData {
  return {
    id: recipe.id,
    title: recipe.title,
    coverImgUrl: recipe.coverImgUrl ?? undefined,
    href: `/recipes/${encodeURIComponent(recipe.id)}`,
    description: recipe.description?.trim() || undefined,
    postedAt: format.formatDate(recipe.createdAt),
    servings: recipe.portion != null ? t('servings', { count: recipe.portion }) : undefined,
    level: recipe.isPublic === false ? t('private') : undefined,
  };
}
