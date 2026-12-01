import { Router } from 'express';

import vendorApplicationController from '#/controllers/vendor-applications.controller.js';
import {
	authenMiddleware,
	validateRole,
} from '#/middlewares/authen.middleware.js';
import { DEFAULT_MEMORY_STORAGE, handleAnyUpload } from '#/middlewares/multer.middleware.js';
import { APPLICATION_MAX_FILE_BYTES } from '#/models/vendor-applications/vendor-applications.model.js';

const router = Router();

router.use(authenMiddleware);

// Register As Vendor: only a customer sends one. Multipart: `data` (JSON text fields) +
// identityCardFrontDoc / identityCardBackDoc (images, INDIVIDUAL) or businessLicenseDoc (PDF, HOUSEHOLD / COMPANY)
router.post(
	'/',
	validateRole(['CUSTOMER']),
	handleAnyUpload({
		storage: DEFAULT_MEMORY_STORAGE,
		limits: { fileSize: APPLICATION_MAX_FILE_BYTES, files: 2 },
	}),
	vendorApplicationController.submit,
);

// the applicant edits a pending application: same multipart body as sending one,
// files optional (a file not sent is kept when the business type kind is unchanged)
router.patch(
	'/:id',
	validateRole(['CUSTOMER']),
	handleAnyUpload({
		storage: DEFAULT_MEMORY_STORAGE,
		limits: { fileSize: APPLICATION_MAX_FILE_BYTES, files: 2 },
	}),
	vendorApplicationController.update,
);

// the applicant withdraws a pending application (status CANCELLED)
router.post('/:id/cancel', validateRole(['CUSTOMER']), vendorApplicationController.cancel);

// the applicant's own applications, newest first (still readable once the account became a vendor)
router.get('/mine', validateRole(['CUSTOMER', 'VENDOR']), vendorApplicationController.getMine);

export default router;
