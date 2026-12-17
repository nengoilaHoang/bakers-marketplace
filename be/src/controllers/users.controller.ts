import type { Request, Response } from 'express';

import { z } from 'zod';

import asyncHandler from '#/utils/asyncHandler.js';

import fileService from '#/services/files.service.js';
import userProfileService from '#/services/users/user-profile.service.js';
import userReportService from '#/services/users/user-reports.service.js';
import userService from '#/services/users/users.service.js';

import { UserProfileUpdateSchema } from '#/models/users/user-profile.model.js';
import { UserReportCreateSchema } from '#/models/users/user-reports.model.js';
import { BakerRegistrationSchema } from '#/models/users/users.model.js';
import { AuthenticatedRequest } from '#/types/request.types.js';

const UserIdParamsSchema = z.object({
  id: z.uuidv4(),
});

const UserMediaQuerySchema = z.object({
  type: z.enum(['all', 'image', 'video']).default('all'),
});

class UserController {
  private readonly userService = userService;
  private readonly userProfileService = userProfileService;
  private readonly userReportService = userReportService;
  private readonly fileService = fileService;

  // ---------- profiles ----------

  public updateMe = asyncHandler(
    async (req: AuthenticatedRequest, res: Response): Promise<void> => {
      const payload = UserProfileUpdateSchema.parse(req.body);
      const user = await this.userProfileService.update(req.user.id, payload);

      res.set('Cache-Control', 'no-store');
      res.status(200).json({ data: user });
    },
  );

  public getMyMedia = asyncHandler(
    async (req: AuthenticatedRequest, res: Response): Promise<void> => {
      const { type } = UserMediaQuerySchema.parse(req.query);
      const media = await this.fileService.getUserMedia(req.user.id, type);

      res.status(200).json({ data: media });
    },
  );

  public getProfile = asyncHandler(
    async (req: Request, res: Response): Promise<void> => {
      const { id } = UserIdParamsSchema.parse(req.params);

      const profile = await this.userService.getPublicProfile(id);

      res.status(200).json({ data: profile });
    },
  );

  // ---------- Register As Baker ----------

  public registerAsBaker = asyncHandler(
    async (req: AuthenticatedRequest, res: Response): Promise<void> => {
      BakerRegistrationSchema.parse(req.body ?? {});

      const user = await this.userService.registerAsBaker(req.user.id);

      res.status(200).json({ data: user });
    },
  );

  // ---------- reports ----------

  public report = asyncHandler(
    async (req: AuthenticatedRequest, res: Response): Promise<void> => {
      const { id } = UserIdParamsSchema.parse(req.params);
      const input = UserReportCreateSchema.parse(req.body);

      const report = await this.userReportService.report(
        req.user.id,
        id,
        input,
      );

      res.status(201).json({ data: report });
    },
  );
}

export default new UserController();
