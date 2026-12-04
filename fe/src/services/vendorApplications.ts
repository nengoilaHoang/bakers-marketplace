import request from '@/lib/api';
import type {
	AdminVendorApplicationQuery,
	Paginated,
	VendorApplication,
	VendorApplicationDetail,
	VendorApplicationInput
} from '@/types/vendorApplication';
import { extractBlobs } from '@/utils/extractBlobs';

export type * from '@/types/vendorApplication';

type Options = { signal?: AbortSignal };

/** Gửi đơn đăng ký bán hàng (chỉ CUSTOMER): phần chữ trong `data` (JSON), tệp gửi kèm theo tên field. */
export function submitVendorApplication(
  input: VendorApplicationInput,
): Promise<{ data: VendorApplicationDetail }> {
  return request('/vendor-applications', {
    method: 'POST',
    body: toFormData(input),
  });
}

/** Sửa đơn còn chờ duyệt: gửi lại toàn bộ phần chữ; tệp nào không gửi thì giữ tệp cũ. */
export function updateVendorApplication(
  id: string,
  input: VendorApplicationInput,
): Promise<{ data: VendorApplicationDetail }> {
  return request(`/vendor-applications/${id}`, {
    method: 'PATCH',
    body: toFormData(input),
  });
}

/** Người nộp tự huỷ đơn còn chờ duyệt; sau đó gửi đơn mới được. */
export function cancelVendorApplication(
  id: string,
): Promise<{ data: VendorApplicationDetail }> {
  return request(`/vendor-applications/${id}/cancel`, { method: 'POST' });
}

function toFormData(input: VendorApplicationInput): FormData {
  const formData = new FormData();
  const serialized = extractBlobs(input, formData) as Record<string, unknown>;
  delete serialized.imageFiles;
  for (const [key, value] of Object.entries(serialized)) {
    if (value === undefined) continue;
    formData.append(key, JSON.stringify(value));
  }

  return formData;
}

/** Các đơn của tài khoản đang đăng nhập, mới nhất trước. */
export function getMyVendorApplications({ signal }: Options = {}): Promise<{
  data: VendorApplicationDetail[];
}> {
  return request<{ data: VendorApplicationDetail[] }>(
    '/vendor-applications/mine',
    { signal },
  );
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
  return request<Paginated<VendorApplication>>(
    '/admin/vendor-applications',
    { signal },
    query,
  );
}

export function getAdminVendorApplication(
  id: string,
  { signal }: Options = {},
): Promise<{ data: VendorApplicationDetail }> {
  return request<{ data: VendorApplicationDetail }>(
    `/admin/vendor-applications/${id}`,
    { signal },
  );
}

export function approveVendorApplication(
  id: string,
): Promise<{ data: VendorApplicationDetail }> {
  return request(`/admin/vendor-applications/${id}/approve`, {
    method: 'POST',
  });
}

export function declineVendorApplication(
  id: string,
  reason: string,
): Promise<{ data: VendorApplicationDetail }> {
  return request(`/admin/vendor-applications/${id}/decline`, {
    method: 'POST',
    body: JSON.stringify({ reason }),
  });
}
