import { Router } from 'express';

import recipeSearchEngineController from '#/controllers/recipe-search-engine.controller.js';
import recipeController from '#/controllers/recipes.controller.js';
import {
	authenMiddleware,
	optionalAuthenMiddleware,
} from '#/middlewares/authen.middleware.js';
import {
	availableFilters,
	handleUploadsByPatterns,
} from '#/middlewares/multer.middleware.js';
import { processMultiform } from '#/middlewares/process-multiform.middleware.js';
import recipeRatingsRouter from '#/routes/recipe-ratings.route.js';

const router = Router();

// Ảnh bìa công thức + ảnh của từng nguyên liệu, dụng cụ, bước (gửi kèm khi tạo hoặc sửa)
const uploadRecipeImages = handleUploadsByPatterns([
  {
    pattern:
      /^(recipeIngredients|recipeTools|steps)\.(create|update)\.\d+\.coverFile$/,
    options: { maxCount: 1, filter: availableFilters.IMAGE_ONLY },
  },
  {
    pattern: /^(coverFile)$/,
    options: { maxCount: 1, filter: availableFilters.IMAGE_ONLY },
  },
]);

router.get('/', recipeController.getRecipes);

router.get('/mine', authenMiddleware, recipeController.getMine);

router.get(
  '/users/:userId',
  optionalAuthenMiddleware,
  recipeController.getByUserId,
);

router.get('/search', recipeSearchEngineController.search);

router.use('/:id/ratings', recipeRatingsRouter);

router.get(
  '/:id/suggested-products',
  optionalAuthenMiddleware,
  recipeController.getSuggestedProducts,
);

router.get('/:id', optionalAuthenMiddleware, recipeController.getById);

router.post(
  '/',
  authenMiddleware,
  uploadRecipeImages,
  processMultiform,
  recipeController.create,
);

router.patch(
  ['/', '/:id'],
  authenMiddleware,
  uploadRecipeImages,
  processMultiform,
  recipeController.update,
);

router.delete('/:id', authenMiddleware, recipeController.delete);

export default router;
