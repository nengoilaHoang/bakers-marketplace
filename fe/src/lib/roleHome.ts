// Trang "nhà" của từng vai trò: vendor vào khu quản lý tiệm, admin vào trang quản trị,
// còn lại vào nền tảng. Dùng sau khi đăng nhập và khi đã đăng nhập mà mở lại trang đăng nhập.

export function homePathForRole(role?: string | null): string {
  if (role === 'ADMIN') return '/admin';
  if (role === 'VENDOR') return '/vendors';
  return '/';
}

function isAdminArea(path: string): boolean {
  return path === '/admin' || path.startsWith('/admin/') || path.startsWith('/admin?');
}

// /vendors/products/search là trang tìm sản phẩm cho khách, không thuộc khu vendor
function isVendorArea(path: string): boolean {
  if (path.startsWith('/vendors/products/search')) return false;
  return (
    path === '/vendors' ||
    path.startsWith('/vendors/') ||
    path.startsWith('/vendors?') ||
    path.startsWith('/storefront/')
  );
}

/**
 * Trang mở ra sau khi đăng nhập. `next` (trang đang xem dở) chỉ được giữ khi nó nằm
 * trong khu của vai trò đó; vendor và admin còn lại luôn vào khu quản lý của mình.
 */
export function postLoginDestination(role: string | null | undefined, next: unknown): string {
  const safeNext =
    typeof next === 'string' && next.startsWith('/') && !next.startsWith('//') ? next : null;

  if (role === 'ADMIN') return safeNext && isAdminArea(safeNext) ? safeNext : '/admin';
  if (role === 'VENDOR') return safeNext && isVendorArea(safeNext) ? safeNext : '/vendors';
  if (!safeNext || isAdminArea(safeNext) || isVendorArea(safeNext)) return '/';
  return safeNext;
}

/** Đọc vai trò trong access token (JWT) chỉ để chọn trang chuyển tới; quyền thật do BE kiểm tra. */
export function roleFromAccessToken(token?: string | null): string | null {
  const payload = token?.split('.')[1];
  if (!payload) return null;
  try {
    const base64 = payload.replace(/-/g, '+').replace(/_/g, '/');
    const json = JSON.parse(atob(base64.padEnd(Math.ceil(base64.length / 4) * 4, '='))) as {
      role?: unknown;
    };
    return typeof json.role === 'string' ? json.role : null;
  } catch {
    return null;
  }
}
