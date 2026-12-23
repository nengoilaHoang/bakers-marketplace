import storefrontController from '#/controllers/storefronts.controller.js';
import {
	authenMiddleware,
	validateRole,
} from '#/middlewares/authen.middleware.js';
import e from 'express';
import {
  availableFilters,
  DEFAULT_MEMORY_STORAGE,
  handleSingleUpload,
} from '#/middlewares/multer.middleware.js';
import { processMultiform } from '#/middlewares/process-multiform.middleware.js';
import { MAX_BRAND_LOGO_BYTES } from '#/models/storefronts/brands.model.js';

const router = e.Router();

router.get('/', storefrontController.listPublicShops); // Public shop list, ?q= searches by name
router.get(
  '/domain/:domain/pages/:slug',
  storefrontController.getPublicStorefrontPage,
);
router.get('/domain/:domain/pages', storefrontController.getNavPages); // Give the pages of the active release

router.use(authenMiddleware, validateRole(['VENDOR']));

router.get('/mine', storefrontController.getMyStorefront);
router.get('/mine/brand', storefrontController.getMyBrand);
router.patch(
  '/mine/brand',
  handleSingleUpload('logoFile', {
    storage: DEFAULT_MEMORY_STORAGE,
    filter: availableFilters.IMAGE_ONLY,
    limits: { fileSize: MAX_BRAND_LOGO_BYTES, files: 1, fields: 1 },
  }),
  processMultiform,
  storefrontController.updateMyBrand,
);
router.get('/releases/:releaseId/pages', storefrontController.getReleasePages);
router.get(
  '/releases/:releaseId/pages/summary',
  storefrontController.getReleaseSummaryPages,
);
router.post('/releases/:releaseId/copy', storefrontController.copyRelease);
router.post(
  '/releases/:releaseId/activate',
  storefrontController.activateRelease,
);
router.delete('/releases/:releaseId', storefrontController.deleteRelease);
router.patch('/releases/:releaseId', storefrontController.updateRelease);
router.post(
  '/releases/:releaseId/pages',
  storefrontController.createReleasePage,
);
router.put(
  '/releases/:releaseId/theme-settings',
  storefrontController.updateThemeSettings,
);
router.get('/:id/releases/active', storefrontController.getActiveRelease);
router.get('/:storeId/releases/:releaseId', storefrontController.getRelease);

export default router;
