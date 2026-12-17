import viCommon from '@/i18n/messages/vi/common.json';

const BASE_URL = process.env.NEXT_PUBLIC_API_URL ?? 'http://localhost:4000/api';
let refreshAccessTokenPromise: Promise<void> | null = null;

const REFRESHABLE_ACCESS_TOKEN_CODES = new Set([
  'ACCESS_TOKEN_EXPIRED',
  'ACCESS_TOKEN_REQUIRED',
]);

type QueryPrimitive = string | number | boolean;
type QueryValue =
  | QueryPrimitive
  | readonly (QueryPrimitive | null | undefined)[]
  | null
  | undefined;

export class ApiError extends Error {
  public readonly status: number;
  public readonly details: unknown;
  // Mã lỗi nghiệp vụ BE trả kèm (ví dụ 'INSUFFICIENT_STOCK'), để FE hiện câu tiếng Việt phù hợp.
  public readonly code?: string;
  // Có khi câu báo lỗi do FE tự đặt (BE không gửi message, mất mạng): key trong common.apiErrors
  // để dịch lúc hiển thị (errorMessage/useErrorMessage). `message` khi đó là bản tiếng Việt.
  public readonly messageKey?: ApiErrorKey;

  constructor(
    status: number,
    message: string,
    details?: unknown,
    code?: string,
    messageKey?: ApiErrorKey,
  ) {
    super(message);
    this.status = status;
    this.details = details;
    this.code = code;
    this.messageKey = messageKey;
  }
}

// Câu báo lỗi FE tự đặt; bản tiếng Việt nằm ở common.apiErrors (file dịch), đây chỉ là key.
export type ApiErrorKey = keyof typeof viCommon.apiErrors;
export type ApiErrorTranslator = (key: ApiErrorKey) => string;

// Lỗi khi BE không gửi kèm message (proxy, gateway, máy chủ sập…).
function fallbackKey(status: number): ApiErrorKey {
  if (status === 401) return 'unauthorized';
  if (status === 403) return 'forbidden';
  if (status === 404) return 'notFound';
  if (status === 413) return 'tooLarge';
  if (status === 429) return 'tooManyRequests';
  if (status >= 500) return 'server';
  return 'generic';
}

function responseError(
  status: number,
  body: { message?: string; errors?: unknown; code?: string } | null,
  withCode = true,
): ApiError {
  if (body?.message) {
    return new ApiError(status, body.message, body.errors, withCode ? body.code : undefined);
  }
  const key = fallbackKey(status);
  return new ApiError(
    status,
    viCommon.apiErrors[key],
    body?.errors,
    withCode ? body?.code : undefined,
    key,
  );
}

export const NETWORK_ERROR_MESSAGE = viCommon.apiErrors.network;

// fetch chỉ ném TypeError khi mất mạng/không tới được máy chủ; huỷ request (AbortError) thì giữ nguyên.
async function send(url: string, init: RequestInit): Promise<Response> {
  try {
    return await fetch(url, init);
  } catch (error) {
    if (error instanceof TypeError && !init.signal?.aborted) {
      throw new ApiError(0, NETWORK_ERROR_MESSAGE, undefined, 'NETWORK_ERROR', 'network');
    }
    throw error;
  }
}

const VIETNAMESE = /[À-ỹđĐ]/; // i18n-ignore

/**
 * Câu báo lỗi để hiện cho người dùng. Lỗi API mang câu tiếng Việt từ BE (giữ nguyên); câu FE tự đặt
 * (ApiError.messageKey) được dịch qua `translate` nếu có; lỗi do FE tự ném (câu tiếng Việt) giữ
 * nguyên; lỗi kỹ thuật của trình duyệt/JS (tiếng Anh) đổi thành `fallback`.
 * Trong component nên dùng `useErrorMessage()` (tự truyền `translate` theo ngôn ngữ đang chọn).
 */
export function errorMessage(
  error: unknown,
  fallback?: string,
  translate?: ApiErrorTranslator,
): string {
  const defaultFallback = () =>
    fallback ?? (translate ? translate('generic') : viCommon.apiErrors.generic);
  if (error instanceof ApiError) {
    if (error.messageKey && translate) return translate(error.messageKey);
    return error.message || defaultFallback();
  }
  if (error instanceof Error && VIETNAMESE.test(error.message)) return error.message;
  return defaultFallback();
}

export default async function request<T>(
  path: string,
  init?: RequestInit,
  query?: Record<string, QueryValue>,
): Promise<T> {
  const url = new URL(`${BASE_URL}${path}`);
  if (query) {
    for (const [key, value] of Object.entries(query)) {
      const values = Array.isArray(value) ? value : [value];

      for (const item of values) {
        if (item !== undefined && item !== null) {
          url.searchParams.append(key, String(item));
        }
      }
    }
  }

  // Get only the part after the domain name, e.g. "/api/products" instead of "http://localhost:4000/api/products"
  const targetUrl =
    typeof window === 'undefined' ? url.toString() : url.pathname + url.search;

  const isFormData = init?.body instanceof FormData;
  const requestInit: RequestInit = {
    ...(isFormData ? {} : { headers: { 'Content-Type': 'application/json' } }),
    credentials: init?.credentials ?? 'include',
    ...init,
  };

  let res = await send(targetUrl, requestInit);
  let body = res.status === 204 ? null : await res.json().catch(() => null);

  if (
    res.status === 401 &&
    REFRESHABLE_ACCESS_TOKEN_CODES.has(body?.code) &&
    path !== '/authen/refresh'
  ) {
    await refreshAccessToken();
    res = await send(targetUrl, requestInit);
    body = res.status === 204 ? null : await res.json().catch(() => null);
  }

  if (res.status === 204) {
    return undefined as T;
  }

  if (!res.ok) {
    throw responseError(res.status, body);
  }

  return {
    ...body,
    data: normalizeNumbers(body?.data),
  } as T;
}

async function refreshAccessToken(): Promise<void> {
  if (!refreshAccessTokenPromise) {
    const refreshUrl = new URL(`${BASE_URL}/authen/refresh`);
    const targetRefreshUrl =
      typeof window === 'undefined'
        ? refreshUrl.toString()
        : refreshUrl.pathname + refreshUrl.search;

    refreshAccessTokenPromise = send(targetRefreshUrl, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      credentials: 'include',
    })
      .then(async (res) => {
        if (res.ok) {
          return;
        }

        const body = await res.json().catch(() => null);
        throw responseError(res.status, body, false);
      })
      .finally(() => {
        refreshAccessTokenPromise = null;
      });
  }

  return refreshAccessTokenPromise;
}

/**
 * Driver `pg` trả cột NUMERIC dưới dạng chuỗi ("85000.00") để không mất
 * độ chính xác. Chuyển các trường tiền tệ về number để hiển thị.
 */
const NUMERIC_FIELDS = new Set(['unitPrice', 'unitCost']);

function normalizeNumbers(value: unknown): unknown {
  if (Array.isArray(value)) {
    return value.map(normalizeNumbers);
  }

  if (value !== null && typeof value === 'object') {
    return Object.fromEntries(
      Object.entries(value as Record<string, unknown>).map(([key, val]) => [
        key,
        NUMERIC_FIELDS.has(key) && typeof val === 'string'
          ? Number(val)
          : normalizeNumbers(val),
      ]),
    );
  }

  return value;
}
