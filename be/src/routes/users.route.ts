import userSocialController from '#/controllers/user-social.controller.js';
import userController from '#/controllers/users.controller.js';
import {
	authenMiddleware,
	optionalAuthenMiddleware,
	validateRole,
} from '#/middlewares/authen.middleware.js';
import {
	availableFilters,
	handleSingleUpload
} from '#/middlewares/multer.middleware.js';
import { processMultiform } from '#/middlewares/process-multiform.middleware.js';
import { sameOriginJsonMiddleware } from '#/middlewares/same-origin-json.middleware.js';
import userProfileService from '#/services/users/user-profile.service.js';
import type { OptionalAuthenticatedRequest } from '#/types/request.types.js';
import { Router } from 'express';
import rateLimit from 'express-rate-limit';

const router = Router();
const reportLimit = rateLimit({
  windowMs: 60 * 60 * 1000,
  limit: 20,
  standardHeaders: 'draft-8',
  legacyHeaders: false,
  keyGenerator: (req: OptionalAuthenticatedRequest) => req.user!.id,
  message: { message: 'Bạn gửi báo cáo quá nhanh. Vui lòng thử lại sau.' },
});

router.get(
  '/me/settings',
  authenMiddleware,
  async (req: OptionalAuthenticatedRequest, res) => {
    res.set('Cache-Control', 'no-store');
    res.json({ data: await userProfileService.getSettings(req.user!.id) });
  },
);

router.get('/me/media', authenMiddleware, userController.getMyMedia);

router.get(
  '/:userId',
  optionalAuthenMiddleware,
  userSocialController.getProfile,
);

router.use(authenMiddleware);

router.patch(
  '/me',
  handleSingleUpload('avatarFile', { filter: availableFilters.IMAGE_ONLY }),
  processMultiform,
  userController.updateMe,
);

router.use(sameOriginJsonMiddleware);

// Register As Baker { acceptTerms: true }: a customer becomes a baker at once, no admin review
router.post(
  '/me/baker',
  validateRole(['CUSTOMER']),
  userController.registerAsBaker,
);

router.post('/:userId/follow', userSocialController.follow);

router.delete('/:userId/follow', userSocialController.unfollow);

router.post('/:userId/reports', reportLimit, userSocialController.report);

export default router;
