import { z } from 'zod';
import {
	RecipeIngredientCreateSchema,
	RecipeIngredientUpdateSchema,
} from './recipe-ingredients.model.js';
import {
	RecipeNoteCreateSchema,
	RecipeNoteUpdateSchema,
} from './recipe-notes.model.js';
import { StepCreateSchema, StepUpdateSchema } from './recipe-steps.model.js';
import {
	RecipeTagCreateSchema,
	RecipeTagUpdateSchema,
} from './recipe-tags.model.js';
import {
	RecipeToolCreateSchema,
	RecipeToolUpdateSchema,
} from './recipe-tools.model.js';

const relationMutationSchema = <
  TCreate extends z.ZodType,
  TUpdate extends z.ZodType,
>(
  createSchema: TCreate,
  updateSchema: TUpdate,
) =>
  z.object({
    create: z.array(createSchema).default([]),
    update: z.array(updateSchema).default([]),
    delete: z.array(z.uuidv4()).default([]),
  });

export const RecipeIdParamsSchema = z.object({
  id: z.uuidv4().transform((value) => value.toLowerCase()),
});

export const RecipeUserParamsSchema = z.object({
  userId: z.uuidv4().transform((value) => value.toLowerCase()),
});

export const RecipeSchema = z.object({
  id: z.uuidv4().optional(),
  coverImgId: z.uuidv4().nullable().optional(),
  coverImgUrl: z.url().nullable().optional(),
  coverFile: z.file().nullable().optional(),
  userId: z.uuidv4().nullable().optional(),
  title: z.string().trim().min(1),
  description: z.string().nullable().optional(),
  portion: z.int().positive().nullable().optional(),
  isPublic: z.boolean().optional(),
  isSnapshot: z.boolean().optional(),
  createdAt: z.date().optional(),
  updatedAt: z.date().optional(),
});

export const RecipeCreateSchema = RecipeSchema.omit({
  id: true,
  createdAt: true,
  updatedAt: true,
});

export const RecipeUpdateSchema = RecipeSchema.omit({
  createdAt: true,
  updatedAt: true,
}).partial();

export const RecipeUpdatePayloadSchema = RecipeUpdateSchema.extend({
  id: z.uuidv4(),
  recipeIngredients: relationMutationSchema(
    RecipeIngredientCreateSchema.omit({ recipeId: true }),
    RecipeIngredientUpdateSchema.extend({ id: z.uuidv4() }),
  ).optional(),
  recipeTools: relationMutationSchema(
    RecipeToolCreateSchema.omit({ recipeId: true }),
    RecipeToolUpdateSchema.extend({ id: z.uuidv4() }),
  ).optional(),
  steps: relationMutationSchema(
    StepCreateSchema.omit({ recipeId: true }),
    StepUpdateSchema.extend({ id: z.uuidv4() }),
  ).optional(),
  recipeNotes: relationMutationSchema(
    RecipeNoteCreateSchema.omit({ recipeId: true }),
    RecipeNoteUpdateSchema.extend({ id: z.uuidv4() }),
  ).optional(),
  recipeTags: relationMutationSchema(
    RecipeTagCreateSchema.omit({ recipeId: true }),
    RecipeTagUpdateSchema.extend({ id: z.uuidv4() }),
  ).optional(),
});

export type RecipeData = z.infer<typeof RecipeSchema>;
export type RecipeCreate = z.infer<typeof RecipeCreateSchema>;
export type RecipeUpdate = z.infer<typeof RecipeUpdateSchema>;

export type RecipeCursor = {
  createdAt: Date | undefined;
  id: string | undefined;
};
export type GetRecipesResult = {
  data: Recipe[];
  cursor: RecipeCursor | null;
};

export class Recipe implements RecipeData {
  id?: string;
  coverImgId?: string | null;
  coverImgUrl?: string | null;
  userId?: string | null;
  title!: string;
  description?: string | null;
  portion?: number | null;
  isPublic?: boolean;
  isSnapshot?: boolean;
  createdAt?: Date;
  updatedAt?: Date;

  constructor(data?: Partial<RecipeData>) {
    if (data) {
      Object.assign(this, data);
    }
  }
}
