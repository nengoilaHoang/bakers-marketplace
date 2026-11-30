import { Router } from 'express';

import recipeSearchEngineController from '#/controllers/recipe-search-engine.controller.js';
import recipeController from '#/controllers/recipes.controller.js';
import { authenMiddleware } from '#/middlewares/authen.middleware.js';
import {
	availableFilters,
	handleAnyUpload,
} from '#/middlewares/multer.middleware.js';
import { processMultiform } from '#/middlewares/process-multiform.middleware.js';

const router = Router();

// router.get(
//   '/',
//   recipeController.getAll,
// );

router.get('/', recipeController.getRecipes);

router.get('/mine', authenMiddleware, recipeController.getMine);

router.get('/user/:userId', recipeController.getByUserId);

router.get('/search', recipeSearchEngineController.search);

router.get('/:id', recipeController.getById);

router.post('/', authenMiddleware, recipeController.create);

router.patch(
  '/',
  authenMiddleware,
  handleAnyUpload({
    filter: availableFilters.IMAGE_ONLY,
  }),
  processMultiform,
  recipeController.update,
);

router.delete('/:id', authenMiddleware, recipeController.delete);

export default router;
