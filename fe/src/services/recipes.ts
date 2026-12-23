import request from '@/lib/api';
import type {
	Recipe,
	RecipeCursor,
	RecipeDetail,
	RecipeMutationPayload,
	RecipeRatingPayload,
	RecipeRatingReceipt,
	RecipeRatingsPage,
	RecipeRequirementMatch,
	RecipeSearchMatchMode,
	RecipeSearchParams,
	RecipeSearchResult,
	RecipesPage,
	RecipeSuggestedProduct,
} from '@/types/recipe';
import { extractBlobs } from '@/utils/extractBlobs';
import { shrinkImagesDeep } from '@/utils/shrinkImage';

export async function getRecipeRatings(
  id: string,
  { cursor, signal }: { cursor?: string; signal?: AbortSignal } = {},
): Promise<RecipeRatingsPage> {
  const response = await request<{ data: RecipeRatingsPage }>(
    `/recipes/${encodeURIComponent(id)}/ratings`,
    { signal },
    { limit: 10, cursor },
  );
  return response.data;
}

export async function createRecipeRating(
  id: string,
  payload: RecipeRatingPayload,
  signal?: AbortSignal,
): Promise<RecipeRatingReceipt> {
  const response = await request<{ data: RecipeRatingReceipt }>(
    `/recipes/${encodeURIComponent(id)}/ratings`,
    {
      method: 'POST',
      body: JSON.stringify(payload),
      signal,
    },
  );
  return response.data;
}

export async function updateRecipeRating(
  id: string,
  payload: RecipeRatingPayload,
  signal?: AbortSignal,
): Promise<RecipeRatingReceipt> {
  const response = await request<{ data: RecipeRatingReceipt }>(
    `/recipes/${encodeURIComponent(id)}/ratings/me`,
    {
      method: 'PATCH',
      body: JSON.stringify(payload),
      signal,
    },
  );
  return response.data;
}

export async function deleteRecipeRating(
  id: string,
  signal?: AbortSignal,
): Promise<RecipeRatingReceipt> {
  const response = await request<{ data: RecipeRatingReceipt }>(
    `/recipes/${encodeURIComponent(id)}/ratings/me`,
    {
      method: 'DELETE',
      signal,
    },
  );
  return response.data;
}

type RecipesApiResponse = {
  data: {
    data: Recipe[];
    cursor: RecipeCursor | null;
  };
};

type GetRecipesOptions = {
  cursor?: RecipeCursor;
  signal?: AbortSignal;
};

function isRecipeCursor(value: unknown): value is RecipeCursor {
  if (typeof value !== 'object' || value === null) {
    return false;
  }

  const cursor = value as Partial<RecipeCursor>;
  return typeof cursor.createdAt === 'string' && typeof cursor.id === 'string';
}

function isRecipeRequirementMatch(
  value: unknown,
): value is RecipeRequirementMatch {
  if (typeof value !== 'object' || value === null) {
    return false;
  }

  const match = value as Partial<RecipeRequirementMatch>;

  return (
    typeof match.matched === 'number' &&
    Number.isFinite(match.matched) &&
    typeof match.total === 'number' &&
    Number.isFinite(match.total) &&
    Array.isArray(match.missing) &&
    match.missing.every((item) => typeof item === 'string')
  );
}

function isRecipeSearchMatchMode(
  value: unknown,
): value is RecipeSearchMatchMode {
  return value === 'complete' || value === 'partial' || value === 'flexible';
}

function isRecipeSearchResult(value: unknown): value is RecipeSearchResult {
  if (typeof value !== 'object' || value === null) {
    return false;
  }

  const recipe = value as Partial<RecipeSearchResult>;

  return (
    typeof recipe.id === 'string' &&
    typeof recipe.title === 'string' &&
    typeof recipe.rankScore === 'number' &&
    Number.isFinite(recipe.rankScore) &&
    isRecipeSearchMatchMode(recipe.matchMode) &&
    isRecipeRequirementMatch(recipe.ingredientMatch) &&
    isRecipeRequirementMatch(recipe.toolMatch)
  );
}

export async function getRecipes({
  cursor,
  signal,
}: GetRecipesOptions = {}): Promise<RecipesPage> {
  const response = await request<RecipesApiResponse>(
    '/recipes',
    {
      method: 'GET',
      signal,
    },
    cursor
      ? {
          createdAt: cursor.createdAt,
          id: cursor.id,
        }
      : undefined,
  );

  const payload = response.data;

  if (
    !payload ||
    !Array.isArray(payload.data) ||
    (payload.cursor !== null && !isRecipeCursor(payload.cursor))
  ) {
    // Câu lỗi định dạng để dev đọc; giao diện hiện câu dự phòng đã dịch (errorMessage bỏ qua câu không phải tiếng Việt)
    throw new Error('Invalid recipes response.');
  }

  return {
    recipes: payload.data,
    cursor: payload.cursor,
  };
}

export async function searchRecipes(
  params: RecipeSearchParams,
  { signal }: { signal?: AbortSignal } = {},
): Promise<RecipeSearchResult[]> {
  const response = await request<{ data: unknown }>(
    '/recipes/search',
    {
      signal,
      method: 'GET',
    },
    {
      q: params.query,
      tools: params.tools,
      ingredients: params.ingredients,
      matchMode: params.matchMode,
    },
  );

  if (
    !Array.isArray(response.data) ||
    !response.data.every(isRecipeSearchResult)
  ) {
    throw new Error('Invalid recipe search response.');
  }

  return response.data;
}

function parseRecipeDetail(value: unknown, errorMessage: string): RecipeDetail {
  if (typeof value !== 'object' || value === null) {
    throw new Error(errorMessage);
  }

  const recipe = value as Partial<RecipeDetail>;

  if (
    typeof recipe.id !== 'string' ||
    typeof recipe.title !== 'string' ||
    !Array.isArray(recipe.recipeIngredients) ||
    !Array.isArray(recipe.recipeTools) ||
    !Array.isArray(recipe.steps) ||
    !Array.isArray(recipe.recipeNotes) ||
    !Array.isArray(recipe.recipeTags)
  ) {
    throw new Error(errorMessage);
  }

  return {
    ...recipe,
    id: recipe.id,
    title: recipe.title,
    recipeIngredients: recipe.recipeIngredients,
    recipeTools: recipe.recipeTools,
    steps: [...recipe.steps].sort((a, b) => a.stepOrder - b.stepOrder),
    recipeNotes: [...recipe.recipeNotes].sort(
      (a, b) => a.noteOrder - b.noteOrder,
    ),
    recipeTags: recipe.recipeTags,
  };
}

export async function getRecipeById(
  id: string,
  { signal }: { signal?: AbortSignal } = {},
): Promise<RecipeDetail> {
  const response = await request<{ data: RecipeDetail }>(
    `/recipes/${encodeURIComponent(id)}`,
    { method: 'GET', signal },
  );
  return parseRecipeDetail(
    response.data,
    'Invalid recipe detail response.',
  );
}

// Nguyên liệu và dụng cụ đang bán hợp với công thức.
export async function getRecipeSuggestedProducts(
  id: string,
  { signal }: { signal?: AbortSignal } = {},
): Promise<RecipeSuggestedProduct[]> {
  const response = await request<{ data: RecipeSuggestedProduct[] }>(
    `/recipes/${encodeURIComponent(id)}/suggested-products`,
    { method: 'GET', signal },
  );

  if (!Array.isArray(response.data)) {
    throw new Error('Invalid suggested products response.');
  }

  return response.data;
}

export async function getMyRecipes(signal?: AbortSignal): Promise<Recipe[]> {
  const response = await request<{ data: Recipe[] }>('/recipes/mine', {
    method: 'GET',
    signal,
  });

  if (!Array.isArray(response.data)) {
    throw new Error('Invalid recipes response.');
  }

  return response.data;
}

export async function getUserPublicRecipes(
  userId: string,
  signal?: AbortSignal,
): Promise<Recipe[]> {
  const response = await request<{ data: Recipe[] }>(
    `/recipes/users/${encodeURIComponent(userId)}`,
    {
      method: 'GET',
      signal,
    },
  );

  if (!Array.isArray(response.data)) {
    throw new Error('Invalid recipes response.');
  }

  return response.data;
}

export async function createRecipe(
  payload: RecipeMutationPayload,
): Promise<RecipeDetail> {
  // FormData (như khi sửa) để gửi kèm ảnh bìa và ảnh từng bước; JSON sẽ làm mất tệp ảnh
  const response = await request<{ data: RecipeDetail | null }>('/recipes', {
    method: 'POST',
    body: await buildRecipeFormData(payload),
  });

  return parseRecipeDetail(
    response.data,
    'Invalid created recipe response.',
  );
}

async function buildRecipeFormData(payload: Record<string, unknown>): Promise<FormData> {
  const formData = new FormData();

  // Ảnh lớn được thu nhỏ trước để việc tải lên không kéo dài
  const shrunk = await shrinkImagesDeep(payload);
  const serialized = extractBlobs(shrunk, formData) as Record<string, unknown>;
  for (const [key, value] of Object.entries(serialized)) {
    if (value === undefined) continue;
    formData.append(key, JSON.stringify(value));
  }

  return formData;
}

export async function updateRecipe(
  id: string,
  payload: RecipeMutationPayload,
): Promise<RecipeDetail> {
  const formData = await buildRecipeFormData({ id, ...payload });
  const response = await request<{ data: RecipeDetail | null }>(
    `/recipes/${id}`,
    {
      method: 'PATCH',
      body: formData,
    },
  );

  return parseRecipeDetail(
    response.data,
    'Invalid updated recipe response.',
  );
}

export async function deleteRecipe(id: string): Promise<void> {
  await request<{ data: Recipe }>(`/recipes/${encodeURIComponent(id)}`, {
    method: 'DELETE',
  });
}
