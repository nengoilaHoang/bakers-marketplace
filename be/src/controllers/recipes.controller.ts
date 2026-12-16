import type { Request, Response } from 'express';

import asyncHandler from '#/utils/asyncHandler.js';
import { BadRequestError, ForbiddenError } from '#/utils/http-errors.js';

import stepsService from '#/services/recipes/recipe-steps.service.js';
import type {
	RecipeCreatePayload,
	RecipeUpdatePayload,
} from '#/services/recipes/recipes.service.js';
import recipeService from '#/services/recipes/recipes.service.js';
import recipeProductSuggestionService from '#/services/recipes/recipe-product-suggestions.service.js';

import {
	RecipeCreateSchema,
	RecipeIdParamsSchema,
	RecipeUpdatePayloadSchema,
	RecipeUserParamsSchema,
	type RecipeCursor,
} from '#/models/recipes/recipes.model.js';
import {
	AuthenticatedRequest,
	OptionalAuthenticatedRequest,
} from '#/types/request.types.js';

type RecipeIdParams = {
  id: string;
};
type RecipeUserIdParams = {
  userId: string;
};

class RecipeController {
  private readonly recipeService = recipeService;
  private readonly stepsService = stepsService;
  public getAll = asyncHandler(
    async (req: Request, res: Response): Promise<void> => {
      const recipes = await this.recipeService.getAll();

      res.status(200).json({
        data: recipes,
      });
    },
  );

  public getRecipes = asyncHandler(
    async (req: Request, res: Response): Promise<void> => {
      const { createdAt, id } = req.query;
      let recipes;
      if (typeof createdAt !== 'string' || typeof id !== 'string') {
        recipes = await this.recipeService.getRecipes();
      } else {
        const recipeCursor: RecipeCursor = {
          createdAt: new Date(createdAt),
          id,
        };
        recipes = await this.recipeService.getRecipes(recipeCursor);
      }
      res.status(200).json({
        data: recipes,
      });
    },
  );

  public getById = asyncHandler(
    async (
      req: OptionalAuthenticatedRequest<RecipeIdParams>,
      res: Response,
    ): Promise<void> => {
      res.set('Cache-Control', 'private, no-store');
      const { id } = RecipeIdParamsSchema.parse(req.params);

      const recipe = await recipeService.getVisibleById(id, req.user?.id);

      if (!recipe) {
        res.status(404).json({
          message: 'Không tìm thấy công thức.',
        });

        return;
      }

      res.status(200).json({
        data: recipe,
      });
    },
  );

  /** Ingredients and tools on sale that fit the recipe (GET /recipes/:id/suggested-products). */
  public getSuggestedProducts = asyncHandler(
    async (
      req: OptionalAuthenticatedRequest<RecipeIdParams>,
      res: Response,
    ): Promise<void> => {
      res.set('Cache-Control', 'private, no-store');
      const { id } = RecipeIdParamsSchema.parse(req.params);

      const suggestions = await recipeProductSuggestionService.suggestFor(
        id,
        req.user?.id,
      );

      if (!suggestions) {
        res.status(404).json({
          message: 'Không tìm thấy công thức.',
        });

        return;
      }

      res.status(200).json({
        data: suggestions,
      });
    },
  );

  public getByUserId = asyncHandler(
    async (
      req: OptionalAuthenticatedRequest<RecipeUserIdParams>,
      res: Response,
    ): Promise<void> => {
      const { userId } = RecipeUserParamsSchema.parse(req.params);

      const recipes = await recipeService.getByUserId(userId, req.user?.id);

      res.set('Cache-Control', 'private, no-store');
      res.status(200).json({
        data: recipes,
      });
    },
  );

  public getMine = asyncHandler(
    async (req: AuthenticatedRequest, res: Response): Promise<void> => {
      const recipes = await recipeService.getByUserId(req.user.id, req.user.id);

      res.set('Cache-Control', 'private, no-store');
      res.status(200).json({
        data: recipes,
      });
    },
  );

  public create = asyncHandler(
    async (req: AuthenticatedRequest, res: Response): Promise<void> => {
      const parsedRecipe = RecipeCreateSchema.parse(req.body);
      const recipe = {
        ...parsedRecipe,
        ...req.body,
      } as RecipeCreatePayload;
      recipe.isSnapshot = false;
      const createdRecipe = await recipeService.set(req.user.id, recipe);

      res.status(201).json({
        data: createdRecipe,
      });
    },
  );

  public update = asyncHandler(
    async (
      req: AuthenticatedRequest<RecipeIdParams>,
      res: Response,
    ): Promise<void> => {
      const recipe = RecipeUpdatePayloadSchema.parse(
        req.body,
      ) as RecipeUpdatePayload & { id: string };
      const recipeId = req.params.id || recipe.id;
      if (!recipeId) {
        throw new BadRequestError('Thiếu mã công thức.');
      }
      const isOwner = await this.recipeService.checkRecipeOwner(
        req.user.id,
        recipeId,
      );
      if (!isOwner) {
        throw new ForbiddenError('Bạn không có quyền sửa công thức này.');
      }
      if (await this.recipeService.isSnapshot(recipeId)) {
        throw new BadRequestError(
          'Công thức đã gắn vào bài viết thì không sửa riêng được.',
        );
      }
      // Only the post flow creates snapshots
      delete recipe.isSnapshot;
      const updatedRecipe = await recipeService.update(recipeId, recipe);
      if (!updatedRecipe) {
        res.status(404).json({
          message: 'Không tìm thấy công thức.',
        });

        return;
      }
      res.status(200).json({
        data: updatedRecipe,
      });
    },
  );

  public delete = asyncHandler(
    async (
      req: AuthenticatedRequest<RecipeIdParams>,
      res: Response,
    ): Promise<void> => {
      const { id } = req.params;
      const isOwner = await this.recipeService.checkRecipeOwner(
        req.user.id,
        id,
      );
      if (!isOwner) {
        throw new ForbiddenError('Bạn không có quyền xoá công thức này.');
      }
      if (await this.recipeService.isSnapshot(id)) {
        throw new BadRequestError(
          'Công thức đã gắn vào bài viết sẽ được xoá cùng bài viết.',
        );
      }
      const deletedRecipe = await recipeService.delete(id);
      if (!deletedRecipe) {
        res.status(404).json({
          message: 'Không tìm thấy công thức.',
        });
        return;
      }
      res.status(200).json({
        data: deletedRecipe,
      });
    },
  );
}

export default new RecipeController();
