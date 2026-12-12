import bcrypt from 'bcrypt';
import type { Knex } from 'knex';
import { randomBytes } from 'node:crypto';

import authAccountDAO from '#/daos/users/auth-accounts.dao.js';
import userDAO from '#/daos/users/users.dao.js';
import vendorApplicationDAO, {
	type ApplicationFileIds,
	type VendorConflicts,
	type VendorSignupAccountRow,
} from '#/daos/vendor-applications/vendor-applications.dao.js';
import db from '#/db/index.js';
import {
	ALLOWED_DOC_TYPES,
	ALLOWED_IMAGE_TYPES,
} from '#/middlewares/multer.middleware.js';
import type { Paginated } from '#/models/admin/admin.model.js';
import {
	ApplicationFile,
	type AdminVendorApplicationQuery,
	type VendorApplicationCreate,
	type VendorApplicationDetail,
	type VendorApplicationSummary,
	type VendorSignupAccount,
} from '#/models/vendor-applications/vendor-applications.model.js';
import googleOAuthService from '#/services/authen/google-oauth.service.js';
import cloudfrontService from '#/services/cloudfront.service.js';
import fileService from '#/services/files.service.js';
import mailService from '#/services/mail.service.js';
import redisService from '#/services/redis.service.js';
import storefrontService from '#/services/storefronts/storefronts.service.js';
import s3Service from '#/services/s3.service.js';
import { createVendorApplicationEmail } from '#/templates/vendor-applications/vendor-application-email.template.js';
import {
	BadRequestError,
	ConflictError,
	InternalServerError,
	NotFoundError,
} from '#/utils/http-errors.js';

// ID cards and business licenses are kept apart from community uploads
const UPLOAD_PREFIX = 'vendors';

// Same cost as account passwords (bcrypt.service)
const SALT_ROUNDS = 12;

// Email link of an email + password application: application id, until the unverified row is dropped
const VERIFY_PREFIX = 'vendor-application-verify:';
const VERIFY_TTL_SECONDS = 24 * 60 * 60;

// A Google account confirmed on the sign-up page, until the form is sent
const GOOGLE_SIGNUP_PREFIX = 'vendor-google-signup:';
const GOOGLE_SIGNUP_TTL_SECONDS = 60 * 60;

type GoogleSignup = { providerUserId: string; email: string; displayName: string };

export type VendorSignupResult = {
  email: string;
  // true: a verification link was emailed; false (Google): already waiting for review
  needsEmailVerification: boolean;
};

/** The file fields each business type needs, and what each field accepts. */
const REQUIRED_FILES = {
  INDIVIDUAL: {
    identityCardFrontDoc: ALLOWED_IMAGE_TYPES,
    identityCardBackDoc: ALLOWED_IMAGE_TYPES,
  },
  COMPANY: { businessLicenseDoc: ALLOWED_DOC_TYPES },
} as const;

// Tên tệp hiển thị trong câu báo lỗi
const FILE_LABELS: Record<string, string> = {
  identityCardFrontDoc: 'CCCD mặt trước',
  identityCardBackDoc: 'CCCD mặt sau',
  businessLicenseDoc: 'Giấy phép kinh doanh',
};

// First conflict found decides the error code the FE shows
const CONFLICT_CODES: [keyof VendorConflicts, string, string][] = [
  [
    'taxCode',
    'TAX_CODE_TAKEN',
    'Mã số thuế này đã thuộc về một cửa hàng khác.',
  ],
  ['brandName', 'BRAND_NAME_TAKEN', 'Tên thương hiệu này đã được dùng.'],
  [
    'businessEmail',
    'BUSINESS_EMAIL_TAKEN',
    'Email kinh doanh này đã thuộc về một cửa hàng khác.',
  ],
  [
    'businessPhone',
    'BUSINESS_PHONE_TAKEN',
    'Số điện thoại kinh doanh này đã thuộc về một cửa hàng khác.',
  ],
  ['citizenId', 'CITIZEN_ID_TAKEN', 'Số CCCD này đã thuộc về một cửa hàng khác.'],
];

type ApplicationFileMap = {
  identityCardFrontDoc?: File;
  identityCardBackDoc?: File;
  businessLicenseDoc?: File;
};

type ResolvedApplicationFileIds = {
  identityCardFrontDocId?: string;
  identityCardBackDocId?: string;
  businessLicenseDocId?: string;
};

function throwIfConflict(conflicts: VendorConflicts): void {
  const found = CONFLICT_CODES.find(([key]) => conflicts[key]);

  if (found) {
    throw new ConflictError(found[2], found[1]);
  }
}

function frontendUrl(path: string): string {
  const base = process.env.FE_URL?.trim();

  if (!base) {
    throw new Error('FE_URL is not configured');
  }

  return new URL(path, base).toString();
}

function filesOf(input: VendorApplicationCreate): ApplicationFileMap {
  return input.businessType === 'INDIVIDUAL'
    ? {
        ...(input.identityCardFrontDoc
          ? { identityCardFrontDoc: input.identityCardFrontDoc }
          : {}),
        ...(input.identityCardBackDoc
          ? { identityCardBackDoc: input.identityCardBackDoc }
          : {}),
      }
    : {
        ...(input.businessLicenseDoc
          ? { businessLicenseDoc: input.businessLicenseDoc }
          : {}),
      };
}

const APPLICATION_PENDING = (): ConflictError =>
  new ConflictError(
    'Email này đang có một đơn đăng ký bán hàng chờ duyệt.',
    'APPLICATION_PENDING',
  );

/**
 * Register As Vendor is a sign-up: someone without an account sends one form (login + shop +
 * papers) from the sign-in page. An admin reviews it; approving creates the VENDOR account with its
 * vendor, brand and wallet. A declined applicant is told by email and may send a new form.
 */
class VendorApplicationService {
  private readonly vendorApplicationDAO = vendorApplicationDAO;

  /**
   * Google step of the sign-up page: checks the Google account can still become a vendor and keeps
   * it for an hour under a token the form sends back.
   */
  public async startGoogleSignup(
    code: string,
    redirectUri: string,
  ): Promise<{ googleSignupToken: string; email: string; displayName: string }> {
    const profile = await googleOAuthService.exchangeCode(code, redirectUri);

    await this.assertCanSignUp(profile.email, profile.providerUserId);

    const googleSignupToken = randomBytes(32).toString('hex');
    await redisService.set(
      `${GOOGLE_SIGNUP_PREFIX}${googleSignupToken}`,
      profile satisfies GoogleSignup,
      GOOGLE_SIGNUP_TTL_SECONDS,
    );

    return {
      googleSignupToken,
      email: profile.email,
      displayName: profile.displayName,
    };
  }

  /**
   * Sends the form. Email + password: saved unverified and a link is emailed (admins see it once
   * the link is opened). Google: already verified, so it goes straight to review.
   */
  public async submit(
    account: VendorSignupAccount,
    input: VendorApplicationCreate,
  ): Promise<VendorSignupResult> {
    const fileMap = filesOf(input);
    // Fails before anything is uploaded when a needed file is missing
    this.toFileIds(input, {
      identityCardFrontDocId: fileMap.identityCardFrontDoc ? 'new' : undefined,
      identityCardBackDocId: fileMap.identityCardBackDoc ? 'new' : undefined,
      businessLicenseDocId: fileMap.businessLicenseDoc ? 'new' : undefined,
    });
    const signup = await this.toSignupRow(account);

    await this.assertCanSignUp(signup.email, signup.googleProviderUserId);
    throwIfConflict(
      await this.vendorApplicationDAO.findConflicts({
        ...input,
        ...input.contactInfo,
      }),
    );

    let id: string;
    let staleFileIds: string[] = [];
    try {
      id = await db.instance.transaction(async (trx) => {
        staleFileIds = await this.vendorApplicationDAO.deleteUnverified(
          signup.email,
          trx,
        );
        const resolvedIds = await this.resolveAndMarkFiles(fileMap, trx);

        return this.vendorApplicationDAO.create(
          signup,
          input,
          this.toFileIds(input, resolvedIds),
          trx,
        );
      });
    } catch (error) {
      await this.deleteUploads(fileMap);

      // Two forms for one email at once: the pending-email unique index keeps the second out
      if ((error as { code?: string }).code === '23505') {
        throw APPLICATION_PENDING();
      }

      throw error;
    }

    await this.deleteStoredFiles(staleFileIds);

    if ('googleSignupToken' in account) {
      await redisService.delete(
        `${GOOGLE_SIGNUP_PREFIX}${account.googleSignupToken}`,
      );
      return { email: signup.email, needsEmailVerification: false };
    }

    await this.sendVerificationLink(id, signup.email, input.brandName);
    return { email: signup.email, needsEmailVerification: true };
  }

  /** The email link: the application goes to the admins. Opening it again is fine. */
  public async verifyEmail(
    code: string,
  ): Promise<{ brandName: string; email: string }> {
    const id = code.trim()
      ? await redisService.get<string>(`${VERIFY_PREFIX}${code.trim()}`)
      : null;
    const application = id
      ? await this.vendorApplicationDAO.getDetail(id)
      : null;

    if (!id || !application || application.status !== 'PENDING') {
      throw new NotFoundError(
        'Liên kết xác minh không đúng hoặc đã hết hạn.',
        'VERIFY_LINK_INVALID',
      );
    }

    await this.vendorApplicationDAO.markEmailVerified(id);

    return { brandName: application.brandName, email: application.email };
  }

  /** An application under review will create an account with this email. */
  public async hasPendingApplication(email: string): Promise<boolean> {
    return Boolean(
      await this.vendorApplicationDAO.findVerifiedPending({ email: email.trim() }),
    );
  }

  /**
   * Sign-in tells a waiting applicant why there is no account yet: the email + password of an
   * application under review, or its Google account (already confirmed by Google).
   */
  public async isWaitingApplicant(
    signIn: { email: string; password: string } | { googleProviderUserId: string },
  ): Promise<boolean> {
    if ('googleProviderUserId' in signIn) {
      return Boolean(await this.vendorApplicationDAO.findVerifiedPending(signIn));
    }

    const pending = await this.vendorApplicationDAO.findVerifiedPending({
      email: signIn.email.trim(),
    });

    return Boolean(
      pending?.passwordHash &&
        (await bcrypt.compare(signIn.password, pending.passwordHash)),
    );
  }

  // ---------- admin: Review Vendor Application ----------

  public async getPage(
    query: AdminVendorApplicationQuery,
  ): Promise<Paginated<VendorApplicationSummary>> {
    return this.vendorApplicationDAO.getPage(query);
  }

  public async getDetail(id: string): Promise<VendorApplicationDetail> {
    const application = await this.vendorApplicationDAO.getDetail(id);

    if (!application) {
      throw new NotFoundError('Không tìm thấy đơn đăng ký bán hàng.');
    }

    // Papers live behind signed CloudFront URLs (1 hour)
    const sign = (file: ApplicationFile): ApplicationFile =>
      file.url.includes(`/${UPLOAD_PREFIX}/`)
        ? { ...file, url: cloudfrontService.signVendorUrl(file.url) }
        : file;

    return {
      ...application,
      individual: application.individual && {
        ...application.individual,
        identityCardFrontDoc: sign(application.individual.identityCardFrontDoc),
        identityCardBackDoc: sign(application.individual.identityCardBackDoc),
      },
      company: application.company && {
        ...application.company,
        businessLicenseDoc: sign(application.company.businessLicenseDoc),
      },
    };
  }

  /** Approve: one transaction creates the VENDOR account, its vendor, brand, wallet and starter storefront. */
  public async approve(
    adminId: string,
    id: string,
  ): Promise<VendorApplicationDetail> {
    await db.instance.transaction(async (trx) => {
      const locked = await this.vendorApplicationDAO.lock(id, trx);

      if (!locked) {
        throw new NotFoundError('Không tìm thấy đơn đăng ký bán hàng.');
      }

      if (locked.status !== 'PENDING') {
        throw new ConflictError(
          'Đơn đăng ký này đã được xét duyệt.',
          'APPLICATION_NOT_PENDING',
        );
      }

      if (!locked.emailVerifiedAt) {
        throw new ConflictError(
          'Người đăng ký chưa xác minh email.',
          'EMAIL_NOT_VERIFIED',
        );
      }

      // Someone may have signed up with this email (or Google account) since the form was sent
      const emailTaken = await trx('users')
        .whereRaw('lower(email) = lower(?)', [locked.email])
        .first('id');
      const googleTaken = locked.googleProviderUserId
        ? await trx('auth_accounts')
            .where({
              provider: 'GOOGLE',
              providerUserId: locked.googleProviderUserId,
            })
            .first('id')
        : null;

      if (emailTaken || googleTaken) {
        throw new ConflictError(
          'Email đăng nhập của đơn này đã thuộc về một tài khoản khác. Hãy từ chối đơn.',
          'EMAIL_TAKEN',
        );
      }

      const application = (await this.vendorApplicationDAO.getDetail(id, trx))!;

      // Another vendor may have taken these values since the application was sent
      throwIfConflict(
        await this.vendorApplicationDAO.findConflicts(
          {
            ...application,
            ...application.contactInfo,
            citizenId: application.individual?.citizenId,
          },
          trx,
        ),
      );

      const vendorId = await this.vendorApplicationDAO.createAccount(
        {
          email: locked.email,
          displayName: application.brandName,
          passwordHash: locked.passwordHash,
          googleProviderUserId: locked.googleProviderUserId,
        },
        trx,
      );
      await this.vendorApplicationDAO.createVendor(vendorId, application, trx);
      await storefrontService.ensureDefaultStorefront(vendorId, trx);
      await this.vendorApplicationDAO.settle(
        id,
        { status: 'APPROVED', reviewedBy: adminId, applicantId: vendorId },
        trx,
      );
    });

    const approved = await this.getDetail(id);
    await this.sendReviewEmail(approved);
    return approved;
  }

  /** Decline with a reason (emailed); the applicant may send a new form afterwards. */
  public async decline(
    adminId: string,
    id: string,
    reason: string,
  ): Promise<VendorApplicationDetail> {
    await db.instance.transaction(async (trx) => {
      const locked = await this.vendorApplicationDAO.lock(id, trx);

      if (!locked) {
        throw new NotFoundError('Không tìm thấy đơn đăng ký bán hàng.');
      }

      if (locked.status !== 'PENDING') {
        throw new ConflictError(
          'Đơn đăng ký này đã được xét duyệt.',
          'APPLICATION_NOT_PENDING',
        );
      }

      await this.vendorApplicationDAO.settle(
        id,
        { status: 'DECLINED', reviewedBy: adminId, declineReason: reason },
        trx,
      );
    });

    const declined = await this.getDetail(id);
    await this.sendReviewEmail(declined);
    return declined;
  }

  /** Who may sign up: the email has no account and no application waiting; nor the Google account. */
  private async assertCanSignUp(
    email: string,
    googleProviderUserId: string | null,
  ): Promise<void> {
    if (await userDAO.getCredentialsByEmail(email)) {
      throw new ConflictError(
        'Email này đã có tài khoản. Hãy dùng một email khác để đăng ký bán hàng.',
        'EMAIL_TAKEN',
      );
    }

    if (
      googleProviderUserId &&
      (await authAccountDAO.getByProviderIdentity('GOOGLE', googleProviderUserId))
    ) {
      throw new ConflictError(
        'Tài khoản Google này đã được dùng cho một tài khoản khác.',
        'GOOGLE_ACCOUNT_TAKEN',
      );
    }

    if (
      (await this.vendorApplicationDAO.findVerifiedPending({ email })) ||
      (googleProviderUserId &&
        (await this.vendorApplicationDAO.findVerifiedPending({
          googleProviderUserId,
        })))
    ) {
      throw APPLICATION_PENDING();
    }
  }

  private async toSignupRow(
    account: VendorSignupAccount,
  ): Promise<VendorSignupAccountRow> {
    if ('googleSignupToken' in account) {
      const google = await redisService.get<GoogleSignup>(
        `${GOOGLE_SIGNUP_PREFIX}${account.googleSignupToken}`,
      );

      if (!google) {
        throw new BadRequestError(
          'Phiên đăng ký bằng Google đã hết hạn. Hãy chọn lại tài khoản Google.',
          'GOOGLE_SIGNUP_EXPIRED',
        );
      }

      return {
        email: google.email.toLowerCase(),
        passwordHash: null,
        googleProviderUserId: google.providerUserId,
        emailVerified: true,
      };
    }

    return {
      email: account.email,
      passwordHash: await bcrypt.hash(account.password, SALT_ROUNDS),
      googleProviderUserId: null,
      emailVerified: false,
    };
  }

  /** Emails the verification link; without it the application is useless, so it is dropped. */
  private async sendVerificationLink(
    id: string,
    email: string,
    brandName: string,
  ): Promise<void> {
    const code = randomBytes(32).toString('hex');
    const key = `${VERIFY_PREFIX}${code}`;

    try {
      await redisService.set(key, id, VERIFY_TTL_SECONDS);
      const sent = await mailService.send({
        to: email,
        ...createVendorApplicationEmail({
          kind: 'verify',
          brandName,
          actionUrl: frontendUrl(
            `/authen/register-vendor/verify/${encodeURIComponent(code)}`,
          ),
        }),
      });

      if (!sent) {
        throw new InternalServerError(
          'Không gửi được email xác minh. Vui lòng thử lại.',
        );
      }
    } catch (error) {
      await redisService.delete(key);
      const fileIds = await db.instance.transaction(async (trx) =>
        this.vendorApplicationDAO.deleteUnverified(email, trx),
      );
      await this.deleteStoredFiles(fileIds);
      throw error;
    }
  }

  /** Tells the applicant the decision. Best effort: the review is already saved. */
  private async sendReviewEmail(
    application: VendorApplicationDetail,
  ): Promise<void> {
    try {
      const mail =
        application.status === 'APPROVED'
          ? createVendorApplicationEmail({
              kind: 'approved',
              brandName: application.brandName,
              email: application.email,
              signInMethod: application.signInMethod,
              actionUrl: frontendUrl('/authen/login'),
            })
          : createVendorApplicationEmail({
              kind: 'declined',
              brandName: application.brandName,
              reason: application.declineReason ?? '',
              actionUrl: frontendUrl('/authen/register-vendor'),
            });

      const sent = await mailService.send({ to: application.email, ...mail });
      if (!sent) {
        console.error('Vendor application review email not sent', application.id);
      }
    } catch (error) {
      console.error('Vendor application review email failed', application.id, error);
    }
  }

  /** Files of a form that failed: only uploaded to storage so far. */
  private async deleteUploads(fileMap: ApplicationFileMap): Promise<void> {
    await Promise.allSettled(
      Object.values(fileMap)
        .filter((file): file is File => Boolean(file))
        .map((file) => s3Service.deleteFile(`${UPLOAD_PREFIX}/${file.name}`)),
    );
  }

  /** Files of dropped applications: storage objects, then their rows. Best effort. */
  private async deleteStoredFiles(fileIds: string[]): Promise<void> {
    if (fileIds.length === 0) return;

    try {
      await fileService.deleteS3FilesByIds(fileIds);
      await db.instance('files').whereIn('id', fileIds).del();
    } catch (error) {
      console.error('Could not delete files of unverified vendor applications', error);
    }
  }

  /** Uploads via FileService.resolveComponentFiles (PDFs also get a documents row). */
  private async resolveAndMarkFiles(
    fileMap: ApplicationFileMap,
    trx: Knex.Transaction,
  ): Promise<ResolvedApplicationFileIds> {
    const resolved = (await fileService.resolveObjectFiles(
      fileMap,
      trx,
      undefined,
      UPLOAD_PREFIX,
    )) as ResolvedApplicationFileIds;

    const documentIds =
      fileMap.businessLicenseDoc &&
      ALLOWED_DOC_TYPES.test(fileMap.businessLicenseDoc.type) &&
      resolved.businessLicenseDocId
        ? [resolved.businessLicenseDocId]
        : [];

    await this.vendorApplicationDAO.markDocuments(documentIds, trx);
    return resolved;
  }

  /** The file ids of the application; every file its business type needs must be there. */
  private toFileIds(
    input: VendorApplicationCreate,
    uploaded: ResolvedApplicationFileIds,
  ): ApplicationFileIds {
    const pick = (field: string, id: string | undefined): string => {
      if (!id) {
        throw new BadRequestError(
          `Còn thiếu tệp: ${FILE_LABELS[field] ?? field}.`,
          'MISSING_APPLICATION_FILE',
        );
      }
      return id;
    };

    return input.businessType === 'INDIVIDUAL'
      ? {
          identityCardFrontDocId: pick(
            'identityCardFrontDoc',
            uploaded.identityCardFrontDocId,
          ),
          identityCardBackDocId: pick(
            'identityCardBackDoc',
            uploaded.identityCardBackDocId,
          ),
        }
      : {
          businessLicenseDocId: pick(
            'businessLicenseDoc',
            uploaded.businessLicenseDocId,
          ),
        };
  }
}

export default new VendorApplicationService();
