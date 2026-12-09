import type { Request, Response } from 'express';

import { z } from 'zod';

import asyncHandler from '#/utils/asyncHandler.js';

import vendorApplicationService from '#/services/vendor-applications/vendor-applications.service.js';

import {
	AdminVendorApplicationQuerySchema,
	VendorApplicationCreateSchema,
	VendorApplicationDeclineSchema,
	VendorGoogleSignupSchema,
	VendorSignupAccountSchema,
} from '#/models/vendor-applications/vendor-applications.model.js';
import { AuthenticatedRequest } from '#/types/request.types.js';

const IdParamsSchema = z.object({
  id: z.uuidv4(),
});

const VerifyParamsSchema = z.object({
  code: z.string().trim().min(1).max(200),
});

class VendorApplicationController {
  private readonly vendorApplicationService = vendorApplicationService;

  /** Sign-up form (no account yet): `account` + the shop's text fields in multipart, papers as files. */
  public submit = asyncHandler(
    async (req: Request, res: Response): Promise<void> => {
      const account = VendorSignupAccountSchema.parse(req.body?.account);
      const input = VendorApplicationCreateSchema.parse(req.body);

      const result = await this.vendorApplicationService.submit(account, input);

      res.status(201).json({ data: result });
    },
  );

  /** Google step of the sign-up page: returns a token the form sends back instead of a password. */
  public startGoogleSignup = asyncHandler(
    async (req: Request, res: Response): Promise<void> => {
      const { code, redirectUri } = VendorGoogleSignupSchema.parse(req.body);

      const signup = await this.vendorApplicationService.startGoogleSignup(
        code,
        redirectUri,
      );

      res.status(200).json({ data: signup });
    },
  );

  public verifyEmail = asyncHandler(
    async (req: Request, res: Response): Promise<void> => {
      const { code } = VerifyParamsSchema.parse(req.params);

      const application =
        await this.vendorApplicationService.verifyEmail(code);

      res.status(200).json({ data: application });
    },
  );

  // ---------- admin ----------

  public getPage = asyncHandler(
    async (req: AuthenticatedRequest, res: Response): Promise<void> => {
      const query = AdminVendorApplicationQuerySchema.parse(req.query);

      const page = await this.vendorApplicationService.getPage(query);

      res.status(200).json(page);
    },
  );

  public getById = asyncHandler(
    async (req: AuthenticatedRequest, res: Response): Promise<void> => {
      const { id } = IdParamsSchema.parse(req.params);

      const application = await this.vendorApplicationService.getDetail(id);

      res.status(200).json({ data: application });
    },
  );

  public approve = asyncHandler(
    async (req: AuthenticatedRequest, res: Response): Promise<void> => {
      const { id } = IdParamsSchema.parse(req.params);

      const application = await this.vendorApplicationService.approve(
        req.user.id,
        id,
      );

      res.status(200).json({ data: application });
    },
  );

  public decline = asyncHandler(
    async (req: AuthenticatedRequest, res: Response): Promise<void> => {
      const { id } = IdParamsSchema.parse(req.params);
      const { reason } = VendorApplicationDeclineSchema.parse(req.body);

      const application = await this.vendorApplicationService.decline(
        req.user.id,
        id,
        reason,
      );

      res.status(200).json({ data: application });
    },
  );
}

export default new VendorApplicationController();
