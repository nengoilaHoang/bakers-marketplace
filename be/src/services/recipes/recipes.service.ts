import recipeDAO from '#/daos/recipes/recipes.dao.js';
import db from '#/db/index.js';
import {
    Recipe,
    type GetRecipesResult,
    type RecipeCreate,
    type RecipeCursor,
    type RecipeUpdate,
} from '#/models/recipes/recipes.model.js';
import type { RecipeIngredientSet } from '#/services/recipes/recipe-ingredients.service.js';
import recipeIngredientsService from '#/services/recipes/recipe-ingredients.service.js';
import type { RecipeNoteSet } from '#/services/recipes/recipe-notes.service.js';
import recipeNotesService from '#/services/recipes/recipe-notes.service.js';
import type { StepSet } from '#/services/recipes/recipe-steps.service.js';
import stepsService from '#/services/recipes/recipe-steps.service.js';
import type { RecipeTagSet } from '#/services/recipes/recipe-tags.service.js';
import recipeTagsService from '#/services/recipes/recipe-tags.service.js';
import type { RecipeToolSet } from '#/services/recipes/recipe-tools.service.js';
import recipeToolsService from '#/services/recipes/recipe-tools.service.js';
import type { Knex } from 'knex';
import fileService from '../files.service.js';

type RecipeWithDetails = Recipe & {
  steps: Awaited<ReturnType<typeof stepsService.getAllByRecipeId>>;
  recipeNotes: Awaited<ReturnType<typeof recipeNotesService.getAllByRecipeId>>;
  recipeTags: Awaited<ReturnType<typeof recipeTagsService.getAllByRecipeId>>;
  recipeTools: Awaited<ReturnType<typeof recipeToolsService.getAllByRecipeId>>;
  recipeIngredients: Awaited<
    ReturnType<typeof recipeIngredientsService.getAllByRecipeId>
  >;
};

export type RecipeDetails = {
  steps?: StepSet;
  recipeNotes?: RecipeNoteSet;
  recipeTags?: RecipeTagSet;
  recipeTools?: RecipeToolSet;
  recipeIngredients?: RecipeIngredientSet;
};

export type RecipeCreatePayload = RecipeCreate & RecipeDetails;
export type RecipeUpdatePayload = RecipeUpdate & RecipeDetails;

class RecipeService {
  private readonly recipeDAO = recipeDAO;
  private readonly fileService = fileService;

  public async getAll(): Promise<Recipe[]> {
    return this.recipeDAO.getAll();
  }

  public async getRecipes(cursor?: RecipeCursor): Promise<GetRecipesResult> {
    return this.recipeDAO.getRecipes(cursor);
  }

  public async getById(id: string): Promise<RecipeWithDetails | null> {
    const recipe = await this.recipeDAO.getById(id);

    if (!recipe) {
      return null;
    }

    const [steps, recipeNotes, recipeTags, recipeTools, recipeIngredients] =
      await Promise.all([
        stepsService.getAllByRecipeId(id),
        recipeNotesService.getAllByRecipeId(id),
        recipeTagsService.getAllByRecipeId(id),
        recipeToolsService.getAllByRecipeId(id),
        recipeIngredientsService.getAllByRecipeId(id),
      ]);

    return {
      ...recipe,
      steps,
      recipeNotes,
      recipeTags,
      recipeTools,
      recipeIngredients,
    };
  }

  public async getVisibleById(
    id: string,
    viewerId?: string,
  ): Promise<RecipeWithDetails | null> {
    const recipe = await this.getById(id);
    if (
      !recipe ||
      (!recipe.isPublic && (!viewerId || recipe.userId !== viewerId))
    )
      return null;
    return recipe;
  }

  public async getByUserId(
    userId: string,
    viewerId?: string,
  ): Promise<Recipe[]> {
    return this.recipeDAO.getByUserId(userId, viewerId);
  }

  public async set(
    userId: string,
    payload: RecipeCreatePayload,
  ): Promise<RecipeWithDetails | null> {
    const recipeId = await db.instance.transaction(async (trx) => {
      const resolvedPayload = await this.resolveCoverImages(payload, trx);

      return await this.createInTransaction(userId, resolvedPayload, trx);
    });

    return recipeId ? this.getById(recipeId) : null;
  }

  public async createInTransaction(
    userId: string,
    payload: RecipeCreatePayload,
    trx: Knex.Transaction,
  ) {
    const {
      steps,
      recipeNotes,
      recipeTags,
      recipeTools,
      recipeIngredients,
      ...recipe
    } = payload;
    const createdRecipe = await this.recipeDAO.create(userId, recipe, trx);
    const recipeId = createdRecipe.id;

    if (!recipeId) {
      return null;
    }

    await Promise.all([
      stepsService.setSteps(
        recipeId,
        steps ?? { create: [], update: [], delete: [] },
        trx,
      ),
      recipeNotesService.setRecipeNotes(
        recipeId,
        recipeNotes ?? { create: [], update: [], delete: [] },
        trx,
      ),
      recipeTagsService.setRecipeTags(
        recipeId,
        recipeTags ?? { create: [], update: [], delete: [] },
        trx,
      ),
      recipeToolsService.setRecipeTools(
        recipeId,
        recipeTools ?? { create: [], update: [], delete: [] },
        trx,
      ),
      recipeIngredientsService.setRecipeIngredients(
        recipeId,
        recipeIngredients ?? { create: [], update: [], delete: [] },
        trx,
      ),
    ]);

    return recipeId;
  }

  /** A snapshot belongs to a post: it is created and deleted with the post only. */
  public async isSnapshot(id: string): Promise<boolean> {
    const recipe = await this.recipeDAO.getById(id);

    return Boolean(recipe?.isSnapshot);
  }

  /** Copies the recipe into the snapshot a post is attached to; returns the snapshot id. */
  public async createSnapshot(
    recipeId: string,
    trx: Knex.Transaction,
  ): Promise<string> {
    return this.recipeDAO.createSnapshot(recipeId, trx);
  }

  public async checkRecipeOwner(
    userId: string,
    recipeId: string,
  ): Promise<boolean> {
    return this.recipeDAO.checkRecipeOwner(userId, recipeId);
  }

  public async update(
    id: string,
    payload: RecipeUpdatePayload,
  ): Promise<RecipeWithDetails | null> {
    const existingRecipe = await this.recipeDAO.getById(id);

    if (!existingRecipe) {
      return null;
    }

    const updatedRecipe = await db.instance.transaction(async (trx) => {
      const {
        steps: normalizedSteps,
        recipeNotes,
        recipeTags,
        recipeTools: normalizedTools,
        recipeIngredients: normalizedIngredients,
        ...recipe
      } = await this.resolveCoverImages(payload, trx);

      const updatedRecipe = await this.recipeDAO.update(id, recipe, trx);

      if (!updatedRecipe) {
        return null;
      }

      if (normalizedSteps !== undefined) {
        await stepsService.setSteps(id, normalizedSteps, trx);
      }
      if (recipeNotes !== undefined) {
        await recipeNotesService.setRecipeNotes(id, recipeNotes, trx);
      }
      if (recipeTags !== undefined) {
        await recipeTagsService.setRecipeTags(id, recipeTags, trx);
      }
      if (normalizedTools !== undefined) {
        await recipeToolsService.setRecipeTools(id, normalizedTools, trx);
      }
      if (normalizedIngredients !== undefined) {
        await recipeIngredientsService.setRecipeIngredients(
          id,
          normalizedIngredients,
          trx,
        );
      }

      return updatedRecipe;
    });

    return updatedRecipe ? this.getById(id) : null;
  }

  /**
   * Uploads every coverFile in the payload (recipe, ingredients, tools, steps) and turns it
   * into coverImgId. coverImgUrl is only a display field: null means "remove the picture".
   */
  private async resolveCoverImages<T extends RecipeCreatePayload | RecipeUpdatePayload>(
    payload: T,
    trx: Knex.Transaction,
  ): Promise<T> {
    const resolvedPayload = await this.fileService.resolveObjectFiles(
      payload,
      trx,
      (key) => (key === 'coverFile' ? 'coverImgId' : key),
    );

    const normalizeCoverImage = <
      U extends { coverImgUrl?: string | null; coverImgId?: string | null },
    >({
      coverImgUrl,
      ...rest
    }: U): Omit<U, 'coverImgUrl'> => ({
      ...rest,
      ...(rest.coverImgId === undefined && coverImgUrl === null
        ? { coverImgId: null }
        : {}),
    });
    const normalizeSet = <
      S extends {
        create: Array<{ coverImgUrl?: string | null; coverImgId?: string | null }>;
        update: Array<{ coverImgUrl?: string | null; coverImgId?: string | null }>;
      },
    >(
      set: S | undefined,
    ): S | undefined =>
      set
        ? {
            ...set,
            create: set.create.map(normalizeCoverImage),
            update: set.update.map(normalizeCoverImage),
          }
        : undefined;

    const { steps, recipeTools, recipeIngredients, ...rest } = resolvedPayload;

    return {
      ...normalizeCoverImage(rest),
      steps: normalizeSet(steps),
      recipeTools: normalizeSet(recipeTools),
      recipeIngredients: normalizeSet(recipeIngredients),
    } as T;
  }

  public async delete(id: string): Promise<Recipe | null> {
    const existingRecipe = await this.recipeDAO.getById(id);

    if (!existingRecipe) {
      return null;
    }

    return this.recipeDAO.delete(id);
  }
}

export default new RecipeService();
