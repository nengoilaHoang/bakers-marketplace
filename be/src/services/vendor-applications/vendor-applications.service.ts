import type { Knex } from 'knex';

import vendorApplicationDAO, {
	type ApplicationFileIds,
	type VendorConflicts,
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
} from '#/models/vendor-applications/vendor-applications.model.js';
import fileService from '#/services/files.service.js';
import s3Service from '#/services/s3.service.js';
import {
	BadRequestError,
	ConflictError,
	NotFoundError,
} from '#/utils/http-errors.js';
import cloudfrontService from '../cloudfront.service.js';

// ID cards and business licenses are kept apart from community uploads
const UPLOAD_PREFIX = 'vendors';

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
  ['taxCode', 'TAX_CODE_TAKEN', 'This tax code already belongs to a vendor'],
  ['brandName', 'BRAND_NAME_TAKEN', 'This brand name is already used'],
  [
    'businessEmail',
    'BUSINESS_EMAIL_TAKEN',
    'This business email already belongs to a vendor',
  ],
  [
    'businessPhone',
    'BUSINESS_PHONE_TAKEN',
    'This business phone already belongs to a vendor',
  ],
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

/**
 * Register As Vendor: a customer sends an application with its papers; an admin reviews it.
 * Approving creates the vendor (with its brand and wallet) and makes the customer a VENDOR.
 */
class VendorApplicationService {
  private readonly vendorApplicationDAO = vendorApplicationDAO;
  private readonly cloudfrontService = cloudfrontService;

  public async submit(
    applicantId: string,
    input: VendorApplicationCreate,
  ): Promise<VendorApplicationDetail> {
    const fileMap: ApplicationFileMap =
      input.businessType === 'INDIVIDUAL'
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

    if (await this.vendorApplicationDAO.hasPending(applicantId)) {
      throw new ConflictError(
        'Bạn đang có một đơn đăng ký chờ duyệt.',
        'APPLICATION_PENDING',
      );
    }

    throwIfConflict(
      await this.vendorApplicationDAO.findConflicts({
        ...input,
        ...input.contactInfo,
      }),
    );

    try {
      const id = await db.instance.transaction(async (trx) => {
        const resolvedIds = await this.resolveAndMarkFiles(fileMap, trx);

        return this.vendorApplicationDAO.create(
          applicantId,
          input,
          this.toFileIds(input, resolvedIds, null),
          trx,
        );
      });

      return (await this.vendorApplicationDAO.getDetail(id))!;
    } catch (error) {
      await Promise.allSettled(
        Object.values(fileMap)
          .filter((file): file is File => Boolean(file))
          .map((file) => s3Service.deleteFile(`${UPLOAD_PREFIX}/${file.name}`)),
      );

      // Two submissions at once: the single-pending unique index keeps the second out
      if ((error as { code?: string }).code === '23505') {
        throw new ConflictError(
          'Bạn đang có một đơn đăng ký chờ duyệt.',
          'APPLICATION_PENDING',
        );
      }

      throw error;
    }
  }

  /**
   * The applicant edits a pending application: all text fields are sent again; a file is
   * replaced only when a new one is sent (an unchanged business type keeps its old files).
   */
  public async update(
    applicantId: string,
    id: string,
    input: VendorApplicationCreate,
  ): Promise<VendorApplicationDetail> {
    const fileMap: ApplicationFileMap =
      input.businessType === 'INDIVIDUAL'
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
    const current = await this.vendorApplicationDAO.getDetail(id);

    if (!current || current.applicant?.id !== applicantId) {
      throw new NotFoundError('Không tìm thấy đơn đăng ký bán hàng.');
    }

    if (current.status !== 'PENDING') {
      throw new ConflictError(
        'Chỉ sửa được đơn đang chờ duyệt.',
        'APPLICATION_NOT_PENDING',
      );
    }

    // Fails before uploading when a needed file is neither sent nor already there
    this.toFileIds(
      input,
      {
        identityCardFrontDocId: fileMap.identityCardFrontDoc
          ? 'new'
          : undefined,
        identityCardBackDocId: fileMap.identityCardBackDoc ? 'new' : undefined,
        businessLicenseDocId: fileMap.businessLicenseDoc ? 'new' : undefined,
      },
      current,
    );
    throwIfConflict(
      await this.vendorApplicationDAO.findConflicts({
        ...input,
        ...input.contactInfo,
      }),
    );

    try {
      await db.instance.transaction(async (trx) => {
        // An admin may be settling it right now: whoever locks first wins
        const locked = await this.vendorApplicationDAO.lock(id, trx);

        if (locked?.status !== 'PENDING') {
          throw new ConflictError(
            'Chỉ sửa được đơn đang chờ duyệt.',
            'APPLICATION_NOT_PENDING',
          );
        }

        const resolvedIds = await this.resolveAndMarkFiles(fileMap, trx);
        await this.vendorApplicationDAO.replaceContent(
          id,
          input,
          this.toFileIds(input, resolvedIds, current),
          trx,
        );
      });
    } catch (error) {
      await Promise.allSettled(
        Object.values(fileMap)
          .filter((file): file is File => Boolean(file))
          .map((file) => s3Service.deleteFile(`${UPLOAD_PREFIX}/${file.name}`)),
      );
      throw error;
    }

    return (await this.vendorApplicationDAO.getDetail(id))!;
  }

  /** The applicant withdraws a pending application; a new one can be sent afterwards. */
  public async cancel(
    applicantId: string,
    id: string,
  ): Promise<VendorApplicationDetail> {
    await db.instance.transaction(async (trx) => {
      const locked = await this.vendorApplicationDAO.lock(id, trx);

      if (!locked || locked.applicantId !== applicantId) {
        throw new NotFoundError('Không tìm thấy đơn đăng ký bán hàng.');
      }

      if (locked.status !== 'PENDING') {
        throw new ConflictError(
          'Chỉ huỷ được đơn đang chờ duyệt.',
          'APPLICATION_NOT_PENDING',
        );
      }

      await this.vendorApplicationDAO.cancel(id, trx);
    });

    return (await this.vendorApplicationDAO.getDetail(id))!;
  }

  /** The applicant's applications, newest first. */
  public async getMine(
    applicantId: string,
  ): Promise<VendorApplicationDetail[]> {
    const applications =
      await this.vendorApplicationDAO.getByApplicant(applicantId);

    return applications.map((application) => {
      if ('individual' in application && application.individual) {
        const individual = application.individual;
        return {
          ...application,
          individual: {
            ...individual,
            identityCardFrontDoc: this.signFileUrls([
              individual.identityCardFrontDoc,
            ])[0],
            identityCardBackDoc: this.signFileUrls([
              individual.identityCardBackDoc,
            ])[0],
          },
        };
      } else if ('company' in application && application.company) {
        const company = application.company;
        return {
          ...application,
          company: {
            ...company,
            businessLicenseDoc: this.signFileUrls([
              company.businessLicenseDoc,
            ])[0],
          },
        };
      } else {
        return application;
      }
    });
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

    return application;
  }

  /** Approve: one transaction creates the vendor, its brand and wallet, and switches the role. */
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

      const applicant = await trx('users')
        .select('role', 'status')
        .where('id', locked.applicantId)
        .forUpdate()
        .first();

      // Only a customer becomes a vendor (a role changed since the application was sent)
      if (!applicant || applicant.role !== 'CUSTOMER') {
        throw new ConflictError(
          'Người đăng ký không còn là tài khoản khách hàng.',
          'APPLICANT_NOT_CUSTOMER',
        );
      }

      const application = (await this.vendorApplicationDAO.getDetail(id, trx))!;

      // Another vendor may have taken these values since the application was sent
      throwIfConflict(
        await this.vendorApplicationDAO.findConflicts(
          { ...application, ...application.contactInfo },
          trx,
        ),
      );

      await this.vendorApplicationDAO.createVendor(application, trx);
      await this.vendorApplicationDAO.settle(
        id,
        { status: 'APPROVED', reviewedBy: adminId },
        trx,
      );
    });

    return this.getDetail(id);
  }

  /** Decline with a reason; the applicant may send a new application afterwards. */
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

    return this.getDetail(id);
  }

  private signFileUrls(files: ApplicationFile[]) {
    return files.map((file) => ({
      ...file,
      url: this.cloudfrontService.signVendorUrl(file.url),
    }));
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

  /**
   * The file ids the application ends up with: a newly uploaded file, otherwise the one the
   * current application already has for that field (same business type kind only).
   */
  private toFileIds(
    input: VendorApplicationCreate,
    uploaded: ResolvedApplicationFileIds,
    current: VendorApplicationDetail | null,
  ): ApplicationFileIds {
    const pick = (
      field: string,
      uploadedId: string | undefined,
      existing: string | undefined,
    ): string => {
      const id = uploadedId ?? existing;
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
            current?.individual?.identityCardFrontDoc.id,
          ),
          identityCardBackDocId: pick(
            'identityCardBackDoc',
            uploaded.identityCardBackDocId,
            current?.individual?.identityCardBackDoc.id,
          ),
        }
      : {
          businessLicenseDocId: pick(
            'businessLicenseDoc',
            uploaded.businessLicenseDocId,
            current?.company?.businessLicenseDoc.id,
          ),
        };
  }
}

export default new VendorApplicationService();
