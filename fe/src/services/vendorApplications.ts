import request from '@/lib/api';
import type {
	AdminVendorApplicationQuery,
	Paginated,
	VendorApplication,
	VendorApplicationDetail,
	VendorApplicationFiles,
	VendorApplicationInput,
} from '@/types/vendorApplication';

export type * from '@/types/vendorApplication';

type Options = { signal?: AbortSignal };

/** Gửi đơn đăng ký bán hàng (chỉ CUSTOMER): phần chữ trong `data` (JSON), tệp gửi kèm theo tên field. */
export function submitVendorApplication(
	input: VendorApplicationInput,
	files: VendorApplicationFiles,
): Promise<{ data: VendorApplicationDetail }> {
	return request('/vendor-applications', { method: 'POST', body: toFormData(input, files) });
}

/** Sửa đơn còn chờ duyệt: gửi lại toàn bộ phần chữ; tệp nào không gửi thì giữ tệp cũ. */
export function updateVendorApplication(
	id: string,
	input: VendorApplicationInput,
	files: VendorApplicationFiles,
): Promise<{ data: VendorApplicationDetail }> {
	return request(`/vendor-applications/${id}`, { method: 'PATCH', body: toFormData(input, files) });
}

/** Người nộp tự huỷ đơn còn chờ duyệt; sau đó gửi đơn mới được. */
export function cancelVendorApplication(id: string): Promise<{ data: VendorApplicationDetail }> {
	return request(`/vendor-applications/${id}/cancel`, { method: 'POST' });
}

function toFormData(input: VendorApplicationInput, files: VendorApplicationFiles): FormData {
	const formData = new FormData();
	formData.append('data', JSON.stringify(input));
	for (const [field, file] of Object.entries(files)) {
		if (file) formData.append(field, file);
	}
	return formData;
}

/** Các đơn của tài khoản đang đăng nhập, mới nhất trước. */
export function getMyVendorApplications({ signal }: Options = {}): Promise<{ data: VendorApplicationDetail[] }> {
	return request<{ data: VendorApplicationDetail[] }>('/vendor-applications/mine', { signal });
}

/**
 * Sau khi được duyệt, tài khoản đã là VENDOR trong DB nhưng access token cũ vẫn ghi CUSTOMER.
 * Làm mới token rồi tải lại trang để vào khu cửa hàng ngay, không cần đăng nhập lại.
 */
export async function enterVendorArea(): Promise<void> {
	await request('/authen/refresh', { method: 'POST' });
	// Tải lại cả trang (không dùng router) để phiên đăng nhập được đọc lại với role mới
	// eslint-disable-next-line @next/next/no-location-assign-relative-destination
	window.location.assign('/vendors');
}

// ---------- phía admin ----------

export function getAdminVendorApplications(
	query: AdminVendorApplicationQuery,
	{ signal }: Options = {},
): Promise<Paginated<VendorApplication>> {
	return request<Paginated<VendorApplication>>('/admin/vendor-applications', { signal }, query);
}

export function getAdminVendorApplication(
	id: string,
	{ signal }: Options = {},
): Promise<{ data: VendorApplicationDetail }> {
	return request<{ data: VendorApplicationDetail }>(`/admin/vendor-applications/${id}`, { signal });
}

export function approveVendorApplication(id: string): Promise<{ data: VendorApplicationDetail }> {
	return request(`/admin/vendor-applications/${id}/approve`, { method: 'POST' });
}

export function declineVendorApplication(id: string, reason: string): Promise<{ data: VendorApplicationDetail }> {
	return request(`/admin/vendor-applications/${id}/decline`, {
		method: 'POST',
		body: JSON.stringify({ reason }),
	});
}
