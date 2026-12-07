import db from '#/db/index.js';
import type { Knex } from 'knex';
import type { Paginated } from '#/models/admin/admin.model.js';
import type {
	AdminVendorApplicationQuery,
	ApplicationFile,
	ApplicationStatus,
	VendorApplicationCreate,
	VendorApplicationDetail,
	VendorApplicationSummary,
} from '#/models/vendor-applications/vendor-applications.model.js';
import { paginate } from '#/utils/pagination.js';

type SummaryRow = Omit<VendorApplicationSummary, 'applicant' | 'reviewedBy' | 'signInMethod'> & {
	googleProviderUserId: string | null;
	applicantId: string | null;
	applicantDisplayName: string | null;
	applicantEmail: string | null;
	reviewedById: string | null;
	reviewedByDisplayName: string | null;
};

/** How the account created on approval will sign in. */
export type VendorSignupAccountRow = {
	email: string;
	passwordHash: string | null;
	googleProviderUserId: string | null;
	// Google already checked the email; an email + password waits for its link
	emailVerified: boolean;
};

export type LockedApplication = {
	status: ApplicationStatus;
	email: string;
	passwordHash: string | null;
	googleProviderUserId: string | null;
	emailVerifiedAt: Date | null;
};

/** Ids of the files uploaded with the application. */
export type ApplicationFileIds =
	| { identityCardFrontDocId: string; identityCardBackDocId: string }
	| { businessLicenseDocId: string };

/** Values another vendor already uses; each must stay unique across vendors. */
export type VendorConflicts = {
	taxCode: boolean;
	brandName: boolean;
	businessEmail: boolean;
	businessPhone: boolean;
	citizenId: boolean;
};

/**
 * Vendor applications (VendorApplication + IndividualVendorApplication / CompanyVendorApplication),
 * sent by someone without an account, and the account + vendor created from one when it is approved.
 */
class VendorApplicationDAO {
	private readonly tableName = 'vendor_applications';
	private db = db;

	// ---------- writing ----------

	public async create(
		signup: VendorSignupAccountRow,
		input: VendorApplicationCreate,
		files: ApplicationFileIds,
		trx: Knex.Transaction,
	): Promise<string> {
		const [created] = await trx(this.tableName)
			.insert({
				email: signup.email,
				passwordHash: signup.passwordHash,
				googleProviderUserId: signup.googleProviderUserId,
				emailVerifiedAt: signup.emailVerified ? trx.fn.now() : null,
				businessType: input.businessType,
				brandName: input.brandName,
				taxCode: input.taxCode,
			})
			.returning('id');

		await trx('vendor_application_contact_infos').insert({ id: created.id, ...input.contactInfo });
		await this.insertTypeDetails(created.id, input, files, trx);

		return created.id;
	}

	/** The email link was opened: admins can see the application from now on. False when already done or gone. */
	public async markEmailVerified(id: string): Promise<boolean> {
		const updated = await this.db.instance(this.tableName)
			.where({ id, status: 'PENDING' })
			.whereNull('emailVerifiedAt')
			.update({ emailVerifiedAt: this.db.instance.fn.now(), updatedAt: this.db.instance.fn.now() });

		return updated > 0;
	}

	/**
	 * Drops applications whose email was never verified: those for this email (a new one replaces
	 * them) and any older than a day. Returns the ids of their files, to delete from storage.
	 */
	public async deleteUnverified(email: string, trx: Knex.Transaction): Promise<string[]> {
		const rows: { id: string }[] = await trx(this.tableName)
			.select('id')
			.where('status', 'PENDING')
			.whereNull('emailVerifiedAt')
			.where((builder) =>
				builder
					.whereRaw('lower(email) = lower(?)', [email])
					.orWhere('createdAt', '<', trx.raw("now() - interval '1 day'")),
			)
			.forUpdate();
		if (rows.length === 0) return [];

		const ids = rows.map((row) => row.id);
		const [individuals, companies] = await Promise.all([
			trx('individual_vendor_applications')
				.select('identityCardFrontDocId', 'identityCardBackDocId')
				.whereIn('id', ids),
			trx('company_vendor_applications').select('businessLicenseDocId').whereIn('id', ids),
		]);

		await trx(this.tableName).whereIn('id', ids).del();

		return [
			...individuals.flatMap((row) => [row.identityCardFrontDocId, row.identityCardBackDocId]),
			...companies.map((row) => row.businessLicenseDocId),
		];
	}

	private async insertTypeDetails(
		id: string,
		input: VendorApplicationCreate,
		files: ApplicationFileIds,
		trx: Knex.Transaction,
	): Promise<void> {
		if (input.businessType === 'INDIVIDUAL' && 'identityCardFrontDocId' in files) {
			await trx('individual_vendor_applications').insert({
				id,
				citizenId: input.citizenId,
				identityCardFrontDocId: files.identityCardFrontDocId,
				identityCardBackDocId: files.identityCardBackDocId,
			});
		} else if (input.businessType !== 'INDIVIDUAL' && 'businessLicenseDocId' in files) {
			await trx('company_vendor_applications').insert({
				id,
				legalBusinessName: input.legalBusinessName,
				entityType: input.entityType,
				yearOfEstablishment: input.yearOfEstablishment,
				businessLicenseDocId: files.businessLicenseDocId,
				businessDescription: input.businessDescription,
				businessWebsiteUrl: input.businessWebsiteUrl ?? null,
			});
		} else {
			throw new Error('Application files do not match its business type');
		}
	}

	/** The uploaded PDFs are documents (files with a documents row). */
	public async markDocuments(fileIds: string[], trx: Knex.Transaction): Promise<void> {
		if (fileIds.length === 0) return;
		await trx('documents').insert(fileIds.map((id) => ({ id })));
	}

	/** Locks the application row so two admins cannot settle it at once. */
	public async lock(
		id: string,
		trx: Knex.Transaction,
	): Promise<LockedApplication | null> {
		const row = await trx(this.tableName)
			.select('status', 'email', 'passwordHash', 'googleProviderUserId', 'emailVerifiedAt')
			.where('id', id)
			.forUpdate()
			.first();

		return row ?? null;
	}

	public async settle(
		id: string,
		review: {
			status: Exclude<ApplicationStatus, 'PENDING'>;
			reviewedBy: string;
			declineReason?: string;
			// The account created on approval
			applicantId?: string;
		},
		trx: Knex.Transaction,
	): Promise<void> {
		await trx(this.tableName)
			.where('id', id)
			.update({
				status: review.status,
				...(review.applicantId ? { applicantId: review.applicantId } : {}),
				reviewedBy: review.reviewedBy,
				declineReason: review.declineReason ?? null,
				reviewedAt: trx.fn.now(),
				updatedAt: trx.fn.now(),
			});
	}

	/** A pending application for this login (email or Google account) whose email is verified: one an admin is to review. */
	public async findVerifiedPending(
		by: { email: string } | { googleProviderUserId: string },
		trx?: Knex.Transaction,
	): Promise<{ id: string; passwordHash: string | null } | null> {
		const query = (trx ?? this.db.instance)(this.tableName)
			.select('id', 'passwordHash')
			.where('status', 'PENDING')
			.whereNotNull('emailVerifiedAt');

		if ('email' in by) {
			query.whereRaw('lower(email) = lower(?)', [by.email]);
		} else {
			query.where('googleProviderUserId', by.googleProviderUserId);
		}

		return (await query.first()) ?? null;
	}

	/** The VENDOR account an approved application turns into (signs in like the application said). */
	public async createAccount(
		account: { email: string; displayName: string; passwordHash: string | null; googleProviderUserId: string | null },
		trx: Knex.Transaction,
	): Promise<string> {
		const [user] = await trx('users')
			.insert({
				email: account.email,
				displayname: account.displayName,
				hashedPassword: account.passwordHash,
				role: 'VENDOR',
			})
			.returning('id');

		if (account.googleProviderUserId) {
			await trx('auth_accounts').insert({
				userId: user.id,
				provider: 'GOOGLE',
				providerUserId: account.googleProviderUserId,
			});
		}

		return user.id;
	}

	/** Which of these values an existing vendor (or brand) already uses. */
	public async findConflicts(
		values: { taxCode: string; brandName: string; businessEmail: string; businessPhone: string; citizenId?: string },
		trx?: Knex.Transaction,
	): Promise<VendorConflicts> {
		const knex = trx ?? this.db.instance;
		const row = await knex
			.select(
				knex.raw('EXISTS (SELECT 1 FROM vendors WHERE rtrim(tax_code) = ?) AS tax_code', [values.taxCode]),
				knex.raw('EXISTS (SELECT 1 FROM brands WHERE lower(name) = lower(?)) AS brand_name', [values.brandName]),
				knex.raw('EXISTS (SELECT 1 FROM vendor_contact_infos WHERE lower(business_email) = lower(?)) AS business_email', [
					values.businessEmail,
				]),
				knex.raw('EXISTS (SELECT 1 FROM vendor_contact_infos WHERE business_phone = ?) AS business_phone', [
					values.businessPhone,
				]),
				// An ID card belongs to one individual vendor only
				knex.raw('EXISTS (SELECT 1 FROM individual_vendors WHERE citizen_id = ?) AS citizen_id', [
					values.citizenId ?? '',
				]),
			)
			.first();

		return {
			taxCode: row.taxCode,
			brandName: row.brandName,
			businessEmail: row.businessEmail,
			businessPhone: row.businessPhone,
			citizenId: row.citizenId,
		};
	}

	/**
	 * Turns an approved application into a vendor: Vendor (+ IndividualVendor / CompanyVendor),
	 * VendorContactInfo, Brand and VendorWallet, all keyed by the account created for it.
	 */
	public async createVendor(
		vendorId: string,
		application: VendorApplicationDetail,
		trx: Knex.Transaction,
	): Promise<void> {
		await trx('vendors').insert({
			id: vendorId,
			businessType: application.businessType,
			taxCode: application.taxCode,
			registeredAt: trx.fn.now(),
		});

		if (application.individual) {
			await trx('individual_vendors').insert({
				id: vendorId,
				citizenId: application.individual.citizenId,
				identityCardFrontDocId: application.individual.identityCardFrontDoc.id,
				identityCardBackDocId: application.individual.identityCardBackDoc.id,
			});
		} else if (application.company) {
			await trx('company_vendors').insert({
				id: vendorId,
				legalBusinessName: application.company.legalBusinessName,
				entityType: application.company.entityType,
				yearOfEstablishment: application.company.yearOfEstablishment,
				businessLicenseDocId: application.company.businessLicenseDoc.id,
				businessDescription: application.company.businessDescription,
				businessWebsiteUrl: application.company.businessWebsiteUrl,
			});
		}

		await trx('vendor_contact_infos').insert({ id: vendorId, ...application.contactInfo });
		await trx('brands').insert({ name: application.brandName, vendorId });
		await trx('vendor_wallets').insert({ vendorId });
	}

	// ---------- reading ----------

	public async getPage(query: AdminVendorApplicationQuery): Promise<Paginated<VendorApplicationSummary>> {
		// An application waiting for its email link is not shown yet
		const filtered = this.db.instance(`${this.tableName} as a`)
			.leftJoin('users as applicant', 'applicant.id', 'a.applicantId')
			.whereNotNull('a.emailVerifiedAt');

		if (query.status) {
			filtered.where('a.status', query.status);
		}

		if (query.keyword) {
			const pattern = `%${query.keyword}%`;
			filtered.where((builder) =>
				builder
					.whereILike('a.brandName', pattern)
					.orWhereILike('a.taxCode', pattern)
					.orWhereILike('a.email', pattern)
					.orWhereILike('applicant.displayname', pattern),
			);
		}

		return paginate<SummaryRow, VendorApplicationSummary>(
			filtered,
			(rows) =>
				this.withSummaryColumns(rows)
					// Oldest pending first would hide new ones; newest first like the other admin lists
					.orderBy('a.createdAt', 'desc')
					.orderBy('a.id', 'desc'),
			query,
			(row) => this.toSummary(row),
		);
	}

	public async getDetail(id: string, trx?: Knex.Transaction): Promise<VendorApplicationDetail | null> {
		const knex = trx ?? this.db.instance;
		const row: SummaryRow | undefined = await this.withSummaryColumns(
			knex(`${this.tableName} as a`).leftJoin('users as applicant', 'applicant.id', 'a.applicantId'),
		)
			.where('a.id', id)
			.first();

		if (!row) return null;

		const [contactInfo, individual, company] = await Promise.all([
			knex('vendor_application_contact_infos')
				.select('representativeName', 'representativeRole', 'businessEmail', 'businessPhone', 'businessAddress')
				.where('id', id)
				.first(),
			knex('individual_vendor_applications').select('*').where('id', id).first(),
			knex('company_vendor_applications').select('*').where('id', id).first(),
		]);

		const fileIds = individual
			? [individual.identityCardFrontDocId, individual.identityCardBackDocId]
			: company
				? [company.businessLicenseDocId]
				: [];
		const files = await this.getFiles(fileIds, knex);

		return {
			...this.toSummary(row),
			contactInfo,
			individual: individual
				? {
						citizenId: individual.citizenId,
						identityCardFrontDoc: files.get(individual.identityCardFrontDocId)!,
						identityCardBackDoc: files.get(individual.identityCardBackDocId)!,
					}
				: null,
			company: company
				? {
						legalBusinessName: company.legalBusinessName,
						entityType: company.entityType,
						yearOfEstablishment: company.yearOfEstablishment,
						businessDescription: company.businessDescription,
						businessWebsiteUrl: company.businessWebsiteUrl,
						businessLicenseDoc: files.get(company.businessLicenseDocId)!,
					}
				: null,
		};
	}

	private async getFiles(ids: string[], knex: Knex | Knex.Transaction): Promise<Map<string, ApplicationFile>> {
		if (ids.length === 0) return new Map();

		const rows: ApplicationFile[] = await knex('files')
			.select('id', 'url', 'originalName', 'contentType')
			.whereIn('id', ids);

		return new Map(rows.map((file) => [file.id, file]));
	}

	private withSummaryColumns(query: Knex.QueryBuilder): Knex.QueryBuilder {
		return query
			.select(
				'a.id',
				'a.email',
				'a.googleProviderUserId',
				'a.applicantId',
				'applicant.displayname as applicantDisplayName',
				'applicant.email as applicantEmail',
				'a.businessType',
				'a.brandName',
				'a.taxCode',
				'a.status',
				'a.declineReason',
				'a.reviewedBy as reviewedById',
				'reviewer.displayname as reviewedByDisplayName',
				'a.reviewedAt',
				'a.createdAt',
				'a.updatedAt',
			)
			.leftJoin('users as reviewer', 'reviewer.id', 'a.reviewedBy');
	}

	private toSummary(row: SummaryRow): VendorApplicationSummary {
		const {
			applicantId,
			applicantDisplayName,
			applicantEmail,
			reviewedById,
			reviewedByDisplayName,
			googleProviderUserId,
			...rest
		} = row;

		return {
			...rest,
			signInMethod: googleProviderUserId ? 'GOOGLE' : 'PASSWORD',
			applicant: applicantId
				? { id: applicantId, displayName: applicantDisplayName ?? '', email: applicantEmail ?? '' }
				: null,
			reviewedBy: reviewedById ? { id: reviewedById, displayName: reviewedByDisplayName ?? '' } : null,
		};
	}
}

export default new VendorApplicationDAO();
