import { Router } from 'express';

import vendorApplicationController from '#/controllers/vendor-applications.controller.js';
import {
	availableFilters,
	handleUploadsByFields,
} from '#/middlewares/multer.middleware.js';
import { processMultiform } from '#/middlewares/process-multiform.middleware.js';

const router = Router();

// Register As Vendor is a sign-up: sent by someone without an account (no authentication).
// Multipart: `account` ({ email, password } or { googleSignupToken }) + the shop's text fields,
// identityCardFrontDoc / identityCardBackDoc (images, INDIVIDUAL) or businessLicenseDoc (PDF, HOUSEHOLD / COMPANY)
router.post(
  '/',
  // One multer pass only: a second parser would find the body already read ("Unexpected end of form")
  handleUploadsByFields(
    {
    identityCardFrontDoc: {
      maxCount: 1,
      filter: availableFilters.IMAGE_ONLY,
    },
    identityCardBackDoc: {
      maxCount: 1,
      filter: availableFilters.IMAGE_ONLY,
    },
    businessLicenseDoc: {
      maxCount: 1,
      filter: availableFilters.DOC_ONLY,
    },
    },
    { limits: { files: 2 } },
  ),
  processMultiform,
  vendorApplicationController.submit,
);

// Google sign-up: trades the OAuth code for a token the form sends instead of a password
router.post('/google', vendorApplicationController.startGoogleSignup);

// The link emailed for an email + password application: sends it on to the admins
router.get('/verify/:code', vendorApplicationController.verifyEmail);

export default router;
