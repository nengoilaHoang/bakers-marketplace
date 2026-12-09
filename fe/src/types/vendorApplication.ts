import type { PageQuery, Paginated, PersonRef } from '@/types/admin';
import type { CompanyEntityType, VendorBusinessType } from '@/types/user';

export type { Paginated };

// CANCELLED: chỉ còn ở đơn cũ (trước đây khách hàng tự huỷ được đơn của mình).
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
	// Email đăng nhập người đăng ký chọn; tài khoản được tạo với email này khi đơn được duyệt.
	email: string;
	signInMethod: 'PASSWORD' | 'GOOGLE';
	// Tài khoản cửa hàng tạo ra khi duyệt (null khi chưa duyệt).
	applicant: (PersonRef & { email: string }) | null;
	businessType: VendorBusinessType;
	brandName: string;
	taxCode: string;
	status: ApplicationStatus;
	declineReason: string | null;
	reviewedBy: PersonRef | null;
	reviewedAt: string | null;
	createdAt: string;
	// Lần thay đổi gần nhất (xác minh email hoặc admin duyệt).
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

// Cách đăng nhập của tài khoản sẽ tạo khi duyệt: email + mật khẩu, hoặc Google đã chọn trước.
export type VendorSignupAccount =
	| { email: string; password: string }
	| { googleSignupToken: string };

// Tài khoản Google đã chọn ở trang đăng ký bán hàng (giữ 1 giờ ở BE).
export type VendorGoogleSignup = {
	googleSignupToken: string;
	email: string;
	displayName: string;
};

export type VendorSignupResult = {
	email: string;
	// true: đã gửi email xác minh; false (Google): đơn đã tới ban quản trị.
	needsEmailVerification: boolean;
};

export type AdminVendorApplicationQuery = PageQuery & {
	status?: ApplicationStatus;
	keyword?: string;
};
