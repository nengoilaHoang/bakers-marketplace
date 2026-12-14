import aiController from '#/controllers/ai.controller.js';
import {
  authenMiddleware,
  validateRole,
} from '#/middlewares/authen.middleware.js';
import aiInternalVendorRouter from '#/routes/ai-internal-vendor.route.js';
import { Router } from 'express';

const router = Router();

router.get('/health', aiController.health);
router.use('/internal/vendor', aiInternalVendorRouter);

router.use(authenMiddleware, validateRole(['VENDOR', 'ADMIN']));

router.post('/chat', aiController.chat);
router.post('/vendor-chat', aiController.vendorChat);
router.post('/embed', aiController.embed);
router.get('/releases/:releaseId/sessions', aiController.getReleaseSessions);
router.get(
  '/storefronts/:storefrontId/sessions',
  aiController.getStorefrontSessions,
);
router.get('/sessions/:sessionId/messages', aiController.getSessionMessages);
router.patch('/sessions/:sessionId', aiController.updateSessionTitle);
router.delete('/sessions/:sessionId', aiController.deleteSession);
router.patch('/messages/:messageId/reject', aiController.rejectPatch);

export default router;
