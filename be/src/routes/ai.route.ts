import aiController from '#/controllers/ai.controller.js';
import {
  authenMiddleware,
  validateRole,
} from '#/middlewares/authen.middleware.js';
import { Router } from 'express';

const router = Router();

router.get('/health', aiController.health);

router.use(authenMiddleware, validateRole(['VENDOR', 'ADMIN']));

router.post('/chat', aiController.chat);
router.post('/embed', aiController.embed);
router.get('/releases/:releaseId/sessions', aiController.getReleaseSessions);
router.get('/sessions/:sessionId/messages', aiController.getSessionMessages);
router.patch('/sessions/:sessionId', aiController.updateSessionTitle);
router.delete('/sessions/:sessionId', aiController.deleteSession);
router.patch('/messages/:messageId/reject', aiController.rejectPatch);

export default router;
