import { Router } from 'express';

import recipeSearchEngineController from '#/controllers/recipe-search-engine.controller.js';
import recipeController from '#/controllers/recipes.controller.js';
import {
	authenMiddleware,
	optionalAuthenMiddleware,
} from '#/middlewares/authen.middleware.js';
import {
	availableFilters,
	handleAnyUpload,
} from '#/middlewares/multer.middleware.js';
import { processMultiform } from '#/middlewares/process-multiform.middleware.js';
import recipeRatingsRouter from '#/routes/recipe-ratings.route.js';

const JSON_FIELDS = [
  'recipeIngredients',
  'recipeTools',
  'steps',
  'recipeNotes',
  'recipeTags',
] as const;

const router = Router();

router.get('/', recipeController.getRecipes);

router.get('/mine', authenMiddleware, recipeController.getMine);

router.get(
  '/users/:userId',
  optionalAuthenMiddleware,
  recipeController.getByUserId,
);

router.get('/search', recipeSearchEngineController.search);

router.use('/:id/ratings', recipeRatingsRouter);

router.get('/:id', optionalAuthenMiddleware, recipeController.getById);

router.post('/', authenMiddleware, recipeController.create);

router.patch(
  ['/', '/:id'],
  authenMiddleware,
  handleAnyUpload({
    filter: availableFilters.IMAGE_ONLY,
  }),
  processMultiform,
  recipeController.update,
);

router.delete('/:id', authenMiddleware, recipeController.delete);

export default router;
