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

type SummaryRow = Omit<VendorApplicationSummary, 'applicant' | 'reviewedBy'> & {
	applicantId: string | null;
	applicantDisplayName: string | null;
	applicantEmail: string | null;
	reviewedById: string | null;
	reviewedByDisplayName: string | null;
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
};

/**
 * Vendor applications (VendorApplication + IndividualVendorApplication / CompanyVendorApplication),
 * and the vendor created from one when it is approved.
 */
class VendorApplicationDAO {
	private readonly tableName = 'vendor_applications';
	private db = db;

	// ---------- writing ----------

	public async create(
		applicantId: string,
		input: VendorApplicationCreate,
		files: ApplicationFileIds,
		trx: Knex.Transaction,
	): Promise<string> {
		const [created] = await trx(this.tableName)
			.insert({
				applicantId,
				businessType: input.businessType,
				brandName: input.brandName,
				taxCode: input.taxCode,
			})
			.returning('id');

		await trx('vendor_application_contact_infos').insert({ id: created.id, ...input.contactInfo });
		await this.insertTypeDetails(created.id, input, files, trx);

		return created.id;
	}

	/** The applicant edits a pending application: every text field is replaced, files as given. */
	public async replaceContent(
		id: string,
		input: VendorApplicationCreate,
		files: ApplicationFileIds,
		trx: Knex.Transaction,
	): Promise<void> {
		await trx(this.tableName)
			.where('id', id)
			.update({
				businessType: input.businessType,
				brandName: input.brandName,
				taxCode: input.taxCode,
				updatedAt: trx.fn.now(),
			});

		await trx('vendor_application_contact_infos').where('id', id).update(input.contactInfo);

		// The business type may have changed: drop both kinds of details, then write the right one
		await trx('individual_vendor_applications').where('id', id).del();
		await trx('company_vendor_applications').where('id', id).del();
		await this.insertTypeDetails(id, input, files, trx);
	}

	/** The applicant withdraws a pending application. */
	public async cancel(id: string, trx: Knex.Transaction): Promise<void> {
		await trx(this.tableName).where('id', id).update({ status: 'CANCELLED', updatedAt: trx.fn.now() });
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
	): Promise<{ applicantId: string; status: ApplicationStatus } | null> {
		const row = await trx(this.tableName).select('applicantId', 'status').where('id', id).forUpdate().first();

		return row ?? null;
	}

	public async settle(
		id: string,
		review: { status: Exclude<ApplicationStatus, 'PENDING'>; reviewedBy: string; declineReason?: string },
		trx: Knex.Transaction,
	): Promise<void> {
		await trx(this.tableName)
			.where('id', id)
			.update({
				status: review.status,
				reviewedBy: review.reviewedBy,
				declineReason: review.declineReason ?? null,
				reviewedAt: trx.fn.now(),
				updatedAt: trx.fn.now(),
			});
	}

	public async hasPending(applicantId: string): Promise<boolean> {
		const row = await this.db.instance(this.tableName)
			.select('id')
			.where({ applicantId, status: 'PENDING' })
			.first();

		return Boolean(row);
	}

	/** Which of these values an existing vendor (or brand) already uses. */
	public async findConflicts(
		values: { taxCode: string; brandName: string; businessEmail: string; businessPhone: string },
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
			)
			.first();

		return {
			taxCode: row.taxCode,
			brandName: row.brandName,
			businessEmail: row.businessEmail,
			businessPhone: row.businessPhone,
		};
	}

	/**
	 * Turns an approved application into a vendor: Vendor (+ IndividualVendor / CompanyVendor),
	 * VendorContactInfo, Brand, VendorWallet, and the applicant's role becomes VENDOR.
	 */
	public async createVendor(application: VendorApplicationDetail, trx: Knex.Transaction): Promise<void> {
		const vendorId = application.applicant!.id;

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
		await trx('users').where('id', vendorId).update({ role: 'VENDOR' });
	}

	// ---------- reading ----------

	public async getByApplicant(applicantId: string): Promise<VendorApplicationDetail[]> {
		const rows: { id: string }[] = await this.db.instance(this.tableName)
			.select('id')
			.where('applicantId', applicantId)
			.orderBy('createdAt', 'desc');

		const details = await Promise.all(rows.map((row) => this.getDetail(row.id)));

		return details.filter((detail): detail is VendorApplicationDetail => detail !== null);
	}

	public async getPage(query: AdminVendorApplicationQuery): Promise<Paginated<VendorApplicationSummary>> {
		const filtered = this.db.instance(`${this.tableName} as a`).leftJoin('users as applicant', 'applicant.id', 'a.applicantId');

		if (query.status) {
			filtered.where('a.status', query.status);
		}

		if (query.keyword) {
			const pattern = `%${query.keyword}%`;
			filtered.where((builder) =>
				builder
					.whereILike('a.brandName', pattern)
					.orWhereILike('a.taxCode', pattern)
					.orWhereILike('applicant.displayname', pattern)
					.orWhereILike('applicant.email', pattern),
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
		const { applicantId, applicantDisplayName, applicantEmail, reviewedById, reviewedByDisplayName, ...rest } = row;

		return {
			...rest,
			applicant: applicantId
				? { id: applicantId, displayName: applicantDisplayName ?? '', email: applicantEmail ?? '' }
				: null,
			reviewedBy: reviewedById ? { id: reviewedById, displayName: reviewedByDisplayName ?? '' } : null,
		};
	}
}

export default new VendorApplicationDAO();
