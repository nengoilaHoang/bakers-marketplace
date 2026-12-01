import type { PageQuery, Paginated, PersonRef } from '@/types/admin';
import type { CompanyEntityType, VendorBusinessType } from '@/types/user';

export type { Paginated };

// CANCELLED: người nộp tự huỷ khi đơn còn chờ duyệt.
export type ApplicationStatus = 'PENDING' | 'APPROVED' | 'DECLINED' | 'CANCELLED';

export type ApplicationContactInfo = {
	representativeName: string;
	representativeRole: string;
	businessEmail: string;
	businessPhone: string;
	businessAddress: string;
};

// Tệp người nộp tải lên (ảnh CCCD hoặc giấy phép kinh doanh PDF).
export type ApplicationFile = {
	id: string;
	url: string;
	originalName: string | null;
	contentType: string | null;
};

export type VendorApplication = {
	id: string;
	applicant: (PersonRef & { email: string }) | null;
	businessType: VendorBusinessType;
	brandName: string;
	taxCode: string;
	status: ApplicationStatus;
	declineReason: string | null;
	reviewedBy: PersonRef | null;
	reviewedAt: string | null;
	createdAt: string;
	// Lần thay đổi gần nhất (người nộp sửa / huỷ, hoặc admin duyệt).
	updatedAt: string;
};

export type VendorApplicationDetail = VendorApplication & {
	contactInfo: ApplicationContactInfo;
	// Có khi INDIVIDUAL.
	individual: {
		citizenId: string;
		identityCardFrontDoc: ApplicationFile;
		identityCardBackDoc: ApplicationFile;
	} | null;
	// Có khi HOUSEHOLD hoặc COMPANY.
	company: {
		legalBusinessName: string;
		entityType: CompanyEntityType;
		yearOfEstablishment: number;
		businessDescription: string;
		businessWebsiteUrl: string | null;
		businessLicenseDoc: ApplicationFile;
	} | null;
};

// Phần chữ của đơn; tệp gửi kèm riêng.
export type VendorApplicationInput = {
	brandName: string;
	taxCode: string;
	contactInfo: ApplicationContactInfo;
} & (
	| { businessType: 'INDIVIDUAL'; citizenId: string }
	| {
			businessType: 'HOUSEHOLD' | 'COMPANY';
			legalBusinessName: string;
			entityType: CompanyEntityType;
			yearOfEstablishment: number;
			businessDescription: string;
			businessWebsiteUrl?: string;
	  }
);

export type VendorApplicationFiles = Partial<
	Record<'identityCardFrontDoc' | 'identityCardBackDoc' | 'businessLicenseDoc', File>
>;

export type AdminVendorApplicationQuery = PageQuery & {
	status?: ApplicationStatus;
	keyword?: string;
};
