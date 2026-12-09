import recipeIngredientsDAO from '#/daos/recipes/recipe-ingredients.dao.js';
import {
	RecipeIngredient,
	type RecipeIngredientCreate,
	type RecipeIngredientUpdate,
} from '#/models/recipes/recipe-ingredients.model.js';
import fileService from '#/services/files.service.js';
import type { Knex } from 'knex';

export type RecipeIngredientSet = {
  create: Omit<RecipeIngredientCreate, 'recipeId'>[];
  update: (RecipeIngredientUpdate & { id: string })[];
  delete: string[];
};

class RecipeIngredientService {
  private readonly recipeIngredientDAO = recipeIngredientsDAO;
  private readonly fileService = fileService;

  public async getAllByRecipeId(recipeId: string): Promise<RecipeIngredient[]> {
    return this.recipeIngredientDAO.getAllByRecipeId(recipeId);
  }

  public async getAllByRecipeIds(
    recipeIds: string[],
  ): Promise<RecipeIngredient[]> {
    return this.recipeIngredientDAO.getAllByRecipeIds(recipeIds);
  }

  public async setRecipeIngredients(
    recipeId: string,
    data: RecipeIngredientSet,
    trx?: Knex.Transaction,
  ): Promise<RecipeIngredient[]> {
    const ingredients = data.create.map((ingredient) => ({
      ...ingredient,
      recipeId,
    }));
    const deleted = data.delete.length
      ? await this.recipeIngredientDAO.delete(data.delete, trx)
      : [];
    const imgsToDelete = [
      ...deleted.map((d) => d.coverImgId),
      ...(await this.recipeIngredientDAO.getImageIds(
        data.update
          .filter((update) => update.coverImgId !== undefined)
          .map((update) => update.id),
        trx,
      )),
    ].filter((id): id is string => Boolean(id));
    const updated = data.update.length
      ? await this.recipeIngredientDAO.update(data.update, trx)
      : [];
    const created = ingredients.length
      ? await this.recipeIngredientDAO.create(ingredients, trx)
      : [];

    await this.fileService.deleteS3FilesByIds(imgsToDelete);

    return [...created, ...updated, ...deleted];
  }
}

export default new RecipeIngredientService();
