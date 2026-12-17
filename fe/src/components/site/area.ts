// Khu người dùng = mọi trang trừ khu quản lý (vendor, admin) và cửa hàng riêng của tiệm (store).
// Linh vật và giao diện hướng B chỉ xuất hiện trong khu người dùng.
// /storefront: trang sửa thương hiệu của tiệm (dùng VendorLayout).
const OTHER_AREAS = ['/vendors', '/admin', '/store', '/storefront'];

// Trang cần Kiến im lặng: thanh toán và kết quả thanh toán.
const QUIET_PATHS = ['/checkout', '/payments/vnpay/return'];

export function isQuietPath(pathname: string): boolean {
  return QUIET_PATHS.includes(pathname.split(/[?#]/)[0]);
}

export function isCustomerArea(path: string): boolean {
  const pathname = path.split(/[?#]/)[0];
  return !OTHER_AREAS.some((root) => pathname === root || pathname.startsWith(root + '/'));
}
