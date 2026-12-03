import { Router } from 'express';
import rateLimit from 'express-rate-limit';
import { z } from 'zod';
import { authenMiddleware } from '#/middlewares/authen.middleware.js';
import { sameOriginJsonMiddleware } from '#/middlewares/same-origin-json.middleware.js';
import type { OptionalAuthenticatedRequest } from '#/types/request.types.js';
import {
  changeSchema,
  listInbox,
  markRead,
  preferences,
  setPreferences,
  unreadCount,
} from '#/services/notifications/inbox.js';
import { publishReadChange } from '#/services/notifications/delivery.js';

export const inboxRouter = Router();
export const preferenceRouter = Router();
const mutationLimit = rateLimit({
  windowMs: 60000,
  limit: 60,
  standardHeaders: 'draft-8',
  legacyHeaders: false,
  keyGenerator: (req: OptionalAuthenticatedRequest) => req.user!.id,
});
for (const router of [inboxRouter, preferenceRouter]) {
  router.use((_req, res, next) => {
    res.set('Cache-Control', 'no-store');
    next();
  }, authenMiddleware);
}
const listQuery = z
  .object({
    limit: z.coerce.number().int().min(1).max(50).default(10),
    cursor: z.string().min(1).max(512).optional(),
  })
  .strict();
inboxRouter.get('/', async (req: OptionalAuthenticatedRequest, res) => {
  const { limit, cursor } = listQuery.parse(req.query);
  res.json({ data: await listInbox(req.user!.id, limit, cursor) });
});
inboxRouter.get(
  '/unread-count',
  async (req: OptionalAuthenticatedRequest, res) => {
    res.json({ data: { count: await unreadCount(req.user!.id) } });
  },
);
inboxRouter.patch(
  ['/read-all', '/:id/read'],
  sameOriginJsonMiddleware,
  mutationLimit,
  async (req: OptionalAuthenticatedRequest, res) => {
    z.object({}).strict().parse(req.body);
    const userId = req.user!.id;
    const id = z.uuid().optional().parse(req.params.id);
    const data = await markRead(userId, id);
    publishReadChange(userId);
    res.json({ data });
  },
);
preferenceRouter.get('/', async (req: OptionalAuthenticatedRequest, res) => {
  res.json({ data: { items: await preferences(req.user!.id) } });
});
preferenceRouter.patch(
  '/',
  sameOriginJsonMiddleware,
  mutationLimit,
  async (req: OptionalAuthenticatedRequest, res) => {
    const { items } = changeSchema.parse(req.body);
    res.json({ data: { items: await setPreferences(req.user!.id, items) } });
  },
);
