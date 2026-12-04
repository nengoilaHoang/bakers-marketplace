import { Router } from 'express';

import vendorApplicationController from '#/controllers/vendor-applications.controller.js';
import {
	authenMiddleware,
	validateRole,
} from '#/middlewares/authen.middleware.js';
import {
	availableFilters,
	filterByField,
	handleAnyUpload,
} from '#/middlewares/multer.middleware.js';
import { processMultiform } from '#/middlewares/process-multiform.middleware.js';

const router = Router();

router.use(authenMiddleware);

// Register As Vendor: only a customer sends one. Multipart: `data` (JSON text fields) +
// identityCardFrontDoc / identityCardBackDoc (images, INDIVIDUAL) or businessLicenseDoc (PDF, HOUSEHOLD / COMPANY)
router.post(
  '/',
  validateRole(['CUSTOMER']),
  handleAnyUpload({
    limits: { files: 2 },
    filter: filterByField({
      identityCardFrontDoc: availableFilters.IMAGE_ONLY,
      identityCardBackDoc: availableFilters.IMAGE_ONLY,
      businessLicenseDoc: availableFilters.DOC_ONLY,
    }),
  }),
  processMultiform,
  vendorApplicationController.submit,
);

// the applicant edits a pending application: same multipart body as sending one,
// files optional (a file not sent is kept when the business type kind is unchanged)
router.patch(
  '/:id',
  validateRole(['CUSTOMER']),
  handleAnyUpload({
    limits: { files: 2 },
    filter: filterByField({
      identityCardFrontDoc: availableFilters.IMAGE_ONLY,
      identityCardBackDoc: availableFilters.IMAGE_ONLY,
      businessLicenseDoc: availableFilters.DOC_ONLY,
    }),
  }),
  processMultiform,
  vendorApplicationController.update,
);

// the applicant withdraws a pending application (status CANCELLED)
router.post(
  '/:id/cancel',
  validateRole(['CUSTOMER']),
  vendorApplicationController.cancel,
);

// the applicant's own applications, newest first (still readable once the account became a vendor)
router.get(
  '/mine',
  validateRole(['CUSTOMER', 'VENDOR']),
  vendorApplicationController.getMine,
);

export default router;
