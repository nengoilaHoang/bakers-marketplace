import request from '@/lib/api';
import type {
	AdminVendorApplicationQuery,
	Paginated,
	VendorApplication,
	VendorApplicationDetail,
	VendorApplicationInput,
	VendorGoogleSignup,
	VendorSignupAccount,
	VendorSignupResult
} from '@/types/vendorApplication';
import { extractBlobs } from '@/utils/extractBlobs';

export type * from '@/types/vendorApplication';

type Options = { signal?: AbortSignal };

/**
 * Đăng ký bán hàng (chưa có tài khoản): `account` + phần chữ của đơn, mỗi khoá là một JSON trong
 * multipart; tệp gửi kèm theo tên field.
 */
export function submitVendorSignup(
  account: VendorSignupAccount,
  input: VendorApplicationInput,
): Promise<{ data: VendorSignupResult }> {
  return request('/vendor-applications', {
    method: 'POST',
    body: toFormData({ ...input, account }),
  });
}

/** Đổi mã Google (callback đăng ký) lấy token giữ tài khoản Google cho form đăng ký bán hàng. */
export function startVendorGoogleSignup(
  code: string,
  redirectUri: string,
): Promise<{ data: VendorGoogleSignup }> {
  return request('/vendor-applications/google', {
    method: 'POST',
    body: JSON.stringify({ code, redirectUri }),
  });
}

/** Liên kết trong email xác minh: đơn được chuyển tới ban quản trị. */
export function verifyVendorSignupEmail(
  code: string,
  { signal }: Options = {},
): Promise<{ data: { brandName: string; email: string } }> {
  return request(`/vendor-applications/verify/${encodeURIComponent(code)}`, {
    signal,
  });
}

function toFormData(input: Record<string, unknown>): FormData {
  const formData = new FormData();
  const serialized = extractBlobs(input, formData) as Record<string, unknown>;
  delete serialized.imageFiles;
  for (const [key, value] of Object.entries(serialized)) {
    if (value === undefined) continue;
    formData.append(key, JSON.stringify(value));
  }

  return formData;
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
