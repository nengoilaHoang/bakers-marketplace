import { Router } from 'express';

import userController from '#/controllers/users.controller.js';
import {
	authenMiddleware,
	validateRole,
} from '#/middlewares/authen.middleware.js';

const router = Router();

// Register As Baker { acceptTerms: true }: a customer becomes a baker at once, no admin review
router.post('/me/baker', authenMiddleware, validateRole(['CUSTOMER']), userController.registerAsBaker);

// public profile (no email)
router.get('/:id', userController.getProfile);

// reports
router.post('/:id/reports', authenMiddleware, userController.report);

export default router;
