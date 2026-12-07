import { z } from 'zod';

import { PageQuerySchema } from '#/models/admin/admin.model.js';
import type { ReportPerson } from '#/models/reports/reports.model.js';
import {
	CompanyEntityTypeSchema,
	VendorBusinessTypeSchema,
} from '#/models/users/vendors.model.js';

// CANCELLED: kept for old applications (an applicant could withdraw one when it came from a customer account)
export const ApplicationStatusSchema = z.enum([
  'PENDING',
  'APPROVED',
  'DECLINED',
  'CANCELLED',
]);

const PHONE_PATTERN = /^(0|\+84)\d{9,10}$/;

/** Same fields as VendorContactInfo; copied into the vendor when the application is approved. */
export const ApplicationContactInfoSchema = z.object({
  representativeName: z.string().trim().min(1).max(255),
  representativeRole: z.string().trim().min(1).max(100),
  businessEmail: z.email().trim().max(255),
  businessPhone: z
    .string()
    .trim()
    .regex(PHONE_PATTERN, 'Số điện thoại không hợp lệ.'),
  businessAddress: z.string().trim().min(1).max(500),
});

const ApplicationBaseSchema = z.object({
  brandName: z.string().trim().min(1).max(100),
  // 10 digits for an enterprise, 13 for a branch / sub-unit
  taxCode: z
    .string()
    .trim()
    .regex(/^\d{10}(\d{3})?$/, 'Mã số thuế phải có 10 hoặc 13 chữ số.'),
  contactInfo: ApplicationContactInfoSchema,
});

/** IndividualVendorApplication: an ID card (citizenId + both sides, uploaded as images). */
export const IndividualApplicationSchema = ApplicationBaseSchema.extend({
  businessType: z.literal('INDIVIDUAL'),
  citizenId: z
    .string()
    .trim()
    .regex(/^\d{12}$/, 'Số CCCD phải có 12 chữ số.'),
  identityCardFrontDoc: z.file().optional(),
  identityCardBackDoc: z.file().optional(),
});

/** CompanyVendorApplication (HOUSEHOLD or COMPANY): business details + a business license (PDF document). */
export const CompanyApplicationSchema = ApplicationBaseSchema.extend({
  businessType: z.enum(['HOUSEHOLD', 'COMPANY']),
  legalBusinessName: z.string().trim().min(1).max(255),
  entityType: CompanyEntityTypeSchema,
  yearOfEstablishment: z.coerce
    .number()
    .int()
    .min(1900)
    .max(new Date().getFullYear()),
  businessDescription: z.string().trim().min(1).max(1000),
  businessWebsiteUrl: z
    .url()
    .max(2048)
    .optional()
    .or(z.literal('').transform(() => undefined)),
  businessLicenseDoc: z.file().optional(),
});

/** The text part of a submitted application (files travel beside it in the multipart body). */
export const VendorApplicationCreateSchema = z.discriminatedUnion(
  'businessType',
  [IndividualApplicationSchema, CompanyApplicationSchema],
);

/**
 * How the account created on approval signs in: an email + password (the email is verified by a
 * link first), or a Google account confirmed just before (`googleSignupToken`, see the Google step).
 */
export const VendorSignupAccountSchema = z.union([
  z.object({
    email: z.email().trim().toLowerCase().max(255),
    password: z.string().min(8).max(72),
  }),
  z.object({
    googleSignupToken: z.string().trim().min(1).max(200),
  }),
]);

export const VendorGoogleSignupSchema = z.object({
  code: z.string().trim().min(1),
  redirectUri: z.url(),
});

export const AdminVendorApplicationQuerySchema = PageQuerySchema.extend({
  status: ApplicationStatusSchema.optional(),
  keyword: z.string().trim().max(100).optional(),
});

export const VendorApplicationDeclineSchema = z.object({
  reason: z.string().trim().min(1).max(1000),
});

// Files accepted per field

export type ApplicationStatus = z.infer<typeof ApplicationStatusSchema>;
export type VendorBusinessType = z.infer<typeof VendorBusinessTypeSchema>;
export type ApplicationContactInfo = z.infer<
  typeof ApplicationContactInfoSchema
>;
export type VendorApplicationCreate = z.infer<
  typeof VendorApplicationCreateSchema
>;
export type VendorSignupAccount = z.infer<typeof VendorSignupAccountSchema>;
export type AdminVendorApplicationQuery = z.infer<
  typeof AdminVendorApplicationQuerySchema
>;

/** An uploaded file as the reviewer opens it. */
export type ApplicationFile = {
  id: string;
  url: string;
  originalName: string | null;
  contentType: string | null;
};

export type VendorApplicationSummary = {
  id: string;
  // The login email asked for; the account is created with it on approval
  email: string;
  signInMethod: 'PASSWORD' | 'GOOGLE';
  // The VENDOR account created on approval (null before)
  applicant: (ReportPerson & { email: string }) | null;
  businessType: VendorBusinessType;
  brandName: string;
  taxCode: string;
  status: ApplicationStatus;
  declineReason: string | null;
  reviewedBy: ReportPerson | null;
  reviewedAt: Date | null;
  createdAt: Date;
  // Last change by the applicant (edit / cancel) or the reviewer
  updatedAt: Date;
};

export type VendorApplicationDetail = VendorApplicationSummary & {
  contactInfo: ApplicationContactInfo;
  // Set for INDIVIDUAL
  individual: {
    citizenId: string;
    identityCardFrontDoc: ApplicationFile;
    identityCardBackDoc: ApplicationFile;
  } | null;
  // Set for HOUSEHOLD and COMPANY
  company: {
    legalBusinessName: string;
    entityType: z.infer<typeof CompanyEntityTypeSchema>;
    yearOfEstablishment: number;
    businessDescription: string;
    businessWebsiteUrl: string | null;
    businessLicenseDoc: ApplicationFile;
  } | null;
};
