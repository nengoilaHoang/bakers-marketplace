import type { Knex } from 'knex';
import crypto from 'node:crypto';
import path from 'node:path';

import db from '#/db/index.js';
import filesDao from '#/daos/files/files.dao.js';
import vendorApplicationDAO, {
	type ApplicationFileIds,
	type VendorConflicts,
} from '#/daos/vendor-applications/vendor-applications.dao.js';
import s3Service from '#/services/s3.service.js';
import { BadRequestError, ConflictError, NotFoundError } from '#/utils/http-errors.js';
import type { Paginated } from '#/models/admin/admin.model.js';
import {
	APPLICATION_DOCUMENT_TYPES,
	APPLICATION_IMAGE_TYPES,
	APPLICATION_MAX_FILE_BYTES,
	type AdminVendorApplicationQuery,
	type VendorApplicationCreate,
	type VendorApplicationDetail,
	type VendorApplicationSummary,
} from '#/models/vendor-applications/vendor-applications.model.js';

// ID cards and business licenses are kept apart from community uploads
const UPLOAD_PREFIX = 'vendor-applications';

/** The file fields each business type needs, and what each field accepts. */
const REQUIRED_FILES = {
	INDIVIDUAL: { identityCardFrontDoc: APPLICATION_IMAGE_TYPES, identityCardBackDoc: APPLICATION_IMAGE_TYPES },
	COMPANY: { businessLicenseDoc: APPLICATION_DOCUMENT_TYPES },
} as const;

// First conflict found decides the error code the FE shows
const CONFLICT_CODES: [keyof VendorConflicts, string, string][] = [
	['taxCode', 'TAX_CODE_TAKEN', 'This tax code already belongs to a vendor'],
	['brandName', 'BRAND_NAME_TAKEN', 'This brand name is already used'],
	['businessEmail', 'BUSINESS_EMAIL_TAKEN', 'This business email already belongs to a vendor'],
	['businessPhone', 'BUSINESS_PHONE_TAKEN', 'This business phone already belongs to a vendor'],
];

export type UploadedFile = Pick<Express.Multer.File, 'fieldname' | 'originalname' | 'mimetype' | 'size' | 'buffer'>;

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
	private vendorApplicationDAO = vendorApplicationDAO;

	public async submit(
		applicantId: string,
		input: VendorApplicationCreate,
		uploads: UploadedFile[],
	): Promise<VendorApplicationDetail> {
		const files = this.pickFiles(input, uploads, true);

		if (await this.vendorApplicationDAO.hasPending(applicantId)) {
			throw new ConflictError('You already have an application waiting for review', 'APPLICATION_PENDING');
		}

		throwIfConflict(await this.vendorApplicationDAO.findConflicts({ ...input, ...input.contactInfo }));

		const stored = await this.upload(files);

		try {
			const id = await db.instance.transaction(async (trx) => {
				const idByField = await this.saveFileRows(stored, trx);

				return this.vendorApplicationDAO.create(applicantId, input, this.toFileIds(input, idByField, null), trx);
			});

			return (await this.vendorApplicationDAO.getDetail(id))!;
		} catch (error) {
			// Nothing was saved: drop the uploaded objects too
			await Promise.allSettled(stored.map(({ key }) => s3Service.deleteFile(key)));

			// Two submissions at once: the single-pending unique index keeps the second out
			if ((error as { code?: string }).code === '23505') {
				throw new ConflictError('You already have an application waiting for review', 'APPLICATION_PENDING');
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
		uploads: UploadedFile[],
	): Promise<VendorApplicationDetail> {
		const files = this.pickFiles(input, uploads, false);
		const current = await this.vendorApplicationDAO.getDetail(id);

		if (!current || current.applicant?.id !== applicantId) {
			throw new NotFoundError('Vendor application not found');
		}

		if (current.status !== 'PENDING') {
			throw new ConflictError('Only a pending application can be changed', 'APPLICATION_NOT_PENDING');
		}

		// Fails before uploading when a needed file is neither sent nor already there
		this.toFileIds(input, new Map(files.map((file) => [file.fieldname, 'new'])), current);
		throwIfConflict(await this.vendorApplicationDAO.findConflicts({ ...input, ...input.contactInfo }));

		const stored = await this.upload(files);

		try {
			await db.instance.transaction(async (trx) => {
				// An admin may be settling it right now: whoever locks first wins
				const locked = await this.vendorApplicationDAO.lock(id, trx);

				if (locked?.status !== 'PENDING') {
					throw new ConflictError('Only a pending application can be changed', 'APPLICATION_NOT_PENDING');
				}

				const idByField = await this.saveFileRows(stored, trx);
				await this.vendorApplicationDAO.replaceContent(id, input, this.toFileIds(input, idByField, current), trx);
			});
		} catch (error) {
			await Promise.allSettled(stored.map(({ key }) => s3Service.deleteFile(key)));
			throw error;
		}

		return (await this.vendorApplicationDAO.getDetail(id))!;
	}

	/** The applicant withdraws a pending application; a new one can be sent afterwards. */
	public async cancel(applicantId: string, id: string): Promise<VendorApplicationDetail> {
		await db.instance.transaction(async (trx) => {
			const locked = await this.vendorApplicationDAO.lock(id, trx);

			if (!locked || locked.applicantId !== applicantId) {
				throw new NotFoundError('Vendor application not found');
			}

			if (locked.status !== 'PENDING') {
				throw new ConflictError('Only a pending application can be cancelled', 'APPLICATION_NOT_PENDING');
			}

			await this.vendorApplicationDAO.cancel(id, trx);
		});

		return (await this.vendorApplicationDAO.getDetail(id))!;
	}

	/** The applicant's applications, newest first. */
	public async getMine(applicantId: string): Promise<VendorApplicationDetail[]> {
		return this.vendorApplicationDAO.getByApplicant(applicantId);
	}

	// ---------- admin: Review Vendor Application ----------

	public async getPage(query: AdminVendorApplicationQuery): Promise<Paginated<VendorApplicationSummary>> {
		return this.vendorApplicationDAO.getPage(query);
	}

	public async getDetail(id: string): Promise<VendorApplicationDetail> {
		const application = await this.vendorApplicationDAO.getDetail(id);

		if (!application) {
			throw new NotFoundError('Vendor application not found');
		}

		return application;
	}

	/** Approve: one transaction creates the vendor, its brand and wallet, and switches the role. */
	public async approve(adminId: string, id: string): Promise<VendorApplicationDetail> {
		await db.instance.transaction(async (trx) => {
			const locked = await this.vendorApplicationDAO.lock(id, trx);

			if (!locked) {
				throw new NotFoundError('Vendor application not found');
			}

			if (locked.status !== 'PENDING') {
				throw new ConflictError('This application has already been reviewed', 'APPLICATION_NOT_PENDING');
			}

			const applicant = await trx('users').select('role', 'status').where('id', locked.applicantId).forUpdate().first();

			// Only a customer becomes a vendor (a role changed since the application was sent)
			if (!applicant || applicant.role !== 'CUSTOMER') {
				throw new ConflictError('The applicant is no longer a customer account', 'APPLICANT_NOT_CUSTOMER');
			}

			const application = (await this.vendorApplicationDAO.getDetail(id, trx))!;

			// Another vendor may have taken these values since the application was sent
			throwIfConflict(
				await this.vendorApplicationDAO.findConflicts({ ...application, ...application.contactInfo }, trx),
			);

			await this.vendorApplicationDAO.createVendor(application, trx);
			await this.vendorApplicationDAO.settle(id, { status: 'APPROVED', reviewedBy: adminId }, trx);
		});

		return this.getDetail(id);
	}

	/** Decline with a reason; the applicant may send a new application afterwards. */
	public async decline(adminId: string, id: string, reason: string): Promise<VendorApplicationDetail> {
		await db.instance.transaction(async (trx) => {
			const locked = await this.vendorApplicationDAO.lock(id, trx);

			if (!locked) {
				throw new NotFoundError('Vendor application not found');
			}

			if (locked.status !== 'PENDING') {
				throw new ConflictError('This application has already been reviewed', 'APPLICATION_NOT_PENDING');
			}

			await this.vendorApplicationDAO.settle(id, { status: 'DECLINED', reviewedBy: adminId, declineReason: reason }, trx);
		});

		return this.getDetail(id);
	}

	/** Checks the uploaded files against what the business type needs; extra files are refused. */
	private pickFiles(input: VendorApplicationCreate, uploads: UploadedFile[], requireAll: boolean): UploadedFile[] {
		const required: Record<string, readonly string[]> =
			input.businessType === 'INDIVIDUAL' ? REQUIRED_FILES.INDIVIDUAL : REQUIRED_FILES.COMPANY;
		const byField = new Map<string, UploadedFile>();

		for (const file of uploads) {
			if (!(file.fieldname in required) || byField.has(file.fieldname)) {
				throw new BadRequestError(`Unexpected file field "${file.fieldname}"`, 'INVALID_APPLICATION_FILE');
			}

			if (!required[file.fieldname].includes(file.mimetype)) {
				throw new BadRequestError(`Wrong file type for "${file.fieldname}"`, 'INVALID_APPLICATION_FILE');
			}

			if (file.size > APPLICATION_MAX_FILE_BYTES) {
				throw new BadRequestError(`"${file.fieldname}" is larger than 10MB`, 'INVALID_APPLICATION_FILE');
			}

			byField.set(file.fieldname, file);
		}

		const missing = Object.keys(required).filter((field) => !byField.has(field));

		if (requireAll && missing.length > 0) {
			throw new BadRequestError(`Missing file: ${missing.join(', ')}`, 'MISSING_APPLICATION_FILE');
		}

		return [...byField.values()];
	}

	/** Inserts the files rows of uploaded objects (PDFs also get a documents row); returns id per field. */
	private async saveFileRows(
		stored: { file: UploadedFile; url: string }[],
		trx: Knex.Transaction,
	): Promise<Map<string, string>> {
		if (stored.length === 0) return new Map();

		const inserted = await filesDao.insertMany(
			stored.map(({ file, url }) => ({
				displayName: file.originalname,
				originalName: file.originalname,
				url,
				contentType: file.mimetype,
				extName: path.extname(file.originalname) || null,
				size: file.size,
				checksum: crypto.createHash('sha256').update(file.buffer).digest('hex'),
				uploadedAt: new Date(),
			})),
			trx,
		);

		await this.vendorApplicationDAO.markDocuments(
			stored.flatMap(({ file }, index) =>
				APPLICATION_DOCUMENT_TYPES.includes(file.mimetype) ? [inserted[index].id] : [],
			),
			trx,
		);

		return new Map(stored.map(({ file }, index) => [file.fieldname, inserted[index].id]));
	}

	/**
	 * The file ids the application ends up with: a newly uploaded file, otherwise the one the
	 * current application already has for that field (same business type kind only).
	 */
	private toFileIds(
		input: VendorApplicationCreate,
		uploaded: Map<string, string>,
		current: VendorApplicationDetail | null,
	): ApplicationFileIds {
		const pick = (field: string, existing: string | undefined): string => {
			const id = uploaded.get(field) ?? existing;
			if (!id) {
				throw new BadRequestError(`Missing file: ${field}`, 'MISSING_APPLICATION_FILE');
			}
			return id;
		};

		return input.businessType === 'INDIVIDUAL'
			? {
					identityCardFrontDocId: pick('identityCardFrontDoc', current?.individual?.identityCardFrontDoc.id),
					identityCardBackDocId: pick('identityCardBackDoc', current?.individual?.identityCardBackDoc.id),
				}
			: { businessLicenseDocId: pick('businessLicenseDoc', current?.company?.businessLicenseDoc.id) };
	}

	/** Uploads with random names (the original name stays in the files row). */
	private async upload(files: UploadedFile[]): Promise<{ file: UploadedFile; url: string; key: string }[]> {
		const named = files.map((file) => {
			const name = `${crypto.randomUUID()}${path.extname(file.originalname).toLowerCase()}`;
			return {
				file,
				key: `${UPLOAD_PREFIX}/${name}`,
				webFile: new File([new Uint8Array(file.buffer)], name, { type: file.mimetype }),
			};
		});

		const results = await s3Service.uploadFiles(
			named.map((entry) => entry.webFile),
			UPLOAD_PREFIX,
		);

		if (results.some((result) => result.status === 'rejected')) {
			await Promise.allSettled(
				named.filter((_, index) => results[index].status === 'fulfilled').map(({ key }) => s3Service.deleteFile(key)),
			);
			throw new Error('Failed to upload the application files');
		}

		return named.map(({ file, key }, index) => ({
			file,
			key,
			url: (results[index] as PromiseFulfilledResult<{ cloudfrontUrl: string }>).value.cloudfrontUrl,
		}));
	}
}

export default new VendorApplicationService();
