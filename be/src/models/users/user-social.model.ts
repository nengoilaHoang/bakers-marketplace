import {
	ReportCreateSchema
} from '#/models/moderation/reports.model.js';
import { z } from 'zod';
import { UserReport } from './user-reports.model.js';

export const UserSocialParamsSchema = z.object({
  userId: z.uuidv4().transform((value) => value.toLowerCase()),
});

export const UserReportCreateSchema = ReportCreateSchema;

export type UserReportCreate = z.infer<typeof UserReportCreateSchema>;

export type PublicUserProfile = {
  id: string;
  displayName: string;
  avatarImgUrl?: string | null;
  createdAt: Date;
  followerCount: number;
  followingCount: number;
  following: boolean;
  /** Domain of the vendor's public storefront (/store/<domain>); null for other users. */
  storefrontDomain: string | null;
};

export type UserFollowStatus = { following: boolean; followerCount: number };

export type UserReportReceipt = Pick<UserReport, 'id' | 'status'>;
