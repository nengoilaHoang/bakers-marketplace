import type { Product } from '@/types/product';
import type { Rating } from '@/types/rating';

export type Recipe = {
  id: string;
  coverImgUrl?: string | null;
  userId?: string | null;
  title: string;
  description?: string | null;
  portion?: number | null;
  isPublic?: boolean;
  isSnapshot?: boolean;
  createdAt?: string;
  updatedAt?: string;
};

export type RecipeRating = Rating & { target: { id: string } };

export type RecipeRatingSummary = {
  average: number;
  count: number;
  distribution: Record<'1' | '2' | '3' | '4' | '5', number>;
};

export type RecipeRatingsPage = {
  summary: RecipeRatingSummary;
  myRating: RecipeRating | null;
  reviews: RecipeRating[];
  nextCursor: string | null;
};

export type RecipeRatingPayload = { rating: number; comment: string | null; mediaIds?: string[] };
export type RecipeRatingReceipt = Pick<RecipeRatingsPage, 'summary' | 'myRating'>;

export type RecipeCursor = {
  createdAt: string;
  id: string;
};

export type RecipesPage = {
  recipes: Recipe[];
  cursor: RecipeCursor | null;
};

export type RecipeIngredient = {
  id: string;
  recipeId: string;
  name: string;
  // PostgreSQL decimal columns may be serialized as strings.
  amount?: number | string | null;
  unit?: string | null;
  coverImgUrl?: string | null;
};

export type RecipeTool = Omit<RecipeIngredient, 'unit'>;

export type RecipeStep = {
  id: string;
  recipeId: string;
  stepOrder: number;
  description: string;
  // Ảnh minh hoạ của bước (không bắt buộc). BE chưa trả trường này; sẽ có khi lưu ảnh bước lên S3.
  coverImgUrl?: string | null;
};

export type RecipeNote = {
  id: string;
  recipeId: string;
  noteOrder: number;
  content: string;
};

export type RecipeTag = {
  id: string;
  recipeId: string;
  name: string;
};

export type RecipeDetail = Recipe & {
  recipeIngredients: RecipeIngredient[];
  recipeTools: RecipeTool[];
  steps: RecipeStep[];
  recipeNotes: RecipeNote[];
  recipeTags: RecipeTag[];
};

export type RecipeSearchMatchMode = 'complete' | 'partial' | 'flexible';

export type RecipeRequirementMatch = {
  matched: number;
  total: number;
  missing: string[];
};

export type RecipeSearchResult = Recipe & {
  rankScore: number;
  matchMode: RecipeSearchMatchMode;
  ingredientMatch: RecipeRequirementMatch;
  toolMatch: RecipeRequirementMatch;
};

export type RecipeSearchParams = {
  query: string;
  tools?: string[];
  ingredients?: string[];
  matchMode?: RecipeSearchMatchMode;
};

export type RecipeIngredientFormValue = {
  id?: string;
  name: string;
  amount?: number | null;
  unit?: string | null;
  coverImgUrl?: string | null;
  coverFile?: File | null;
};

export type RecipeToolFormValue = Omit<RecipeIngredientFormValue, 'unit'>;

export type RecipeStepFormValue = {
  id?: string;
  description: string;
  // Ảnh minh hoạ của bước (không bắt buộc)
  coverImgUrl?: string | null;
  coverFile?: File | null;
};

export type RecipeNoteFormValue = {
  id?: string;
  content: string;
};

export type RecipeTagFormValue = {
  id?: string;
  name: string;
};

export type RecipeFormValues = {
  title: string;
  description: string | null;
  portion: number | null;
  isPublic: boolean;
  coverImgUrl?: string | null;
  coverFile?: File | null;
  recipeIngredients: RecipeIngredientFormValue[];
  recipeTools: RecipeToolFormValue[];
  steps: RecipeStepFormValue[];
  recipeNotes: RecipeNoteFormValue[];
  recipeTags: RecipeTagFormValue[];
};

export type RecipeIngredientMutationFields = {
  name: string;
  amount: number | null;
  unit: string | null;
  coverImgUrl: string | null;
  coverFile?: File | null;
};

export type RecipeToolMutationFields = Omit<
  RecipeIngredientMutationFields,
  'unit'
>;

export type RecipeStepMutationFields = {
  stepOrder: number;
  description: string;
  coverImgUrl: string | null;
  coverFile?: File | null;
};

export type RecipeNoteMutationFields = {
  noteOrder: number;
  content: string;
};

export type RecipeTagMutationFields = {
  name: string;
};

export type RecipeRelationMutation<TFields> = {
  create: TFields[];
  update: Array<TFields & { id: string }>;
  delete: string[];
};

export type RecipeMutationPayload = {
  title: string;
  description: string | null;
  portion: number | null;
  isPublic: boolean;
  coverImgUrl: string | null;
  coverFile?: File | null;
  recipeIngredients: RecipeRelationMutation<RecipeIngredientMutationFields>;
  recipeTools: RecipeRelationMutation<RecipeToolMutationFields>;
  steps: RecipeRelationMutation<RecipeStepMutationFields>;
  recipeNotes: RecipeRelationMutation<RecipeNoteMutationFields>;
  recipeTags: RecipeRelationMutation<RecipeTagMutationFields>;
};

// Sản phẩm gợi ý mua cho một công thức (GET /recipes/:id/suggested-products).
export type RecipeSuggestedProduct = {
  // Mua cho một nguyên liệu hay một dụng cụ của công thức.
  kind: 'INGREDIENT' | 'TOOL';
  // Tên nguyên liệu / dụng cụ trong công thức mà sản phẩm này dùng cho, khớp nhất trước.
  matchedItems: string[];
  product: Product;
};
