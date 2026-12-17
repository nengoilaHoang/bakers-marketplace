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

// Mỗi tệp tối đa 100MB (video); FE chặn trước với cùng giới hạn (utils/media.ts)
const MAX_RECIPE_FILE_SIZE = 100 * 1024 * 1024;

// Gửi kèm khi tạo hoặc sửa: ảnh hoặc video bìa công thức, ảnh hoặc video từng bước,
// ảnh của từng nguyên liệu, dụng cụ
const uploadRecipeImages = handleUploadsByPatterns(
  [
    {
      pattern: /^(recipeIngredients|recipeTools)\.(create|update)\.\d+\.coverFile$/,
      options: { maxCount: 1, filter: availableFilters.IMAGE_ONLY },
    },
    {
      pattern: /^steps\.(create|update)\.\d+\.coverFile$/,
      options: { maxCount: 1, filter: availableFilters.MEDIA_ONLY },
    },
    {
      pattern: /^(coverFile)$/,
      options: { maxCount: 1, filter: availableFilters.MEDIA_ONLY },
    },
  ],
  { limits: { fileSize: MAX_RECIPE_FILE_SIZE } },
);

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
