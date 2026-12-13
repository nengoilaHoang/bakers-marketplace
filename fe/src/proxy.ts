import type { NextRequest } from 'next/server';
import { NextResponse } from 'next/server';

import { homePathForRole, roleFromAccessToken } from '@/lib/roleHome';

export const AUTH_ROUTES = new Set([
  '/authen/login',
  '/authen/register',
  '/authen/register-vendor',
  '/authen/forgot-password',
  '/authen/change-email/',
  '/authen/reset-password/',
  '/authen/verify/',
]);

const PUBLIC_ROUTES = new Set([
  '/',
  '/recipes',
  '/recipes/search',
  '/vendors/products/search',
  '/products',
  '/cart',
  '/authen/google/callback',
  '/authen/google/callbackRegister',
  '/payments/vnpay/return',
]);

const PUBLIC_ROUTE_PREFIXES = ['/store/', '/users/'];

// Chỉ khớp trang chi tiết /posts/<uuid> và /recipes/<uuid>,
// không khớp /posts/new, /recipes/new, /<...>/<uuid>/edit
const PUBLIC_DETAIL_PATTERN = /^\/(posts|recipes)\/[0-9a-f-]{36}$/i;

// Trang chi tiết sản phẩm /products/<slug>
const PRODUCT_DETAIL_PATTERN = /^\/products\/[a-z0-9-]+$/i;

export function isPublicRoute(pathname: string): boolean {
  return (
    PUBLIC_ROUTES.has(pathname) ||
    PUBLIC_DETAIL_PATTERN.test(pathname) ||
    PRODUCT_DETAIL_PATTERN.test(pathname) ||
    PUBLIC_ROUTE_PREFIXES.some((prefix) => pathname.startsWith(prefix))
  );
}

export function proxy(request: NextRequest) {
  const { pathname, search } = request.nextUrl;
  const hasAccessToken = request.cookies.has('accessToken');
  const hasRefreshToken = request.cookies.has('refreshToken');
  // Access token chỉ sống 15 phút; còn refresh token là còn phiên đăng nhập,
  // lần gọi API đầu tiên trên trang sẽ tự lấy access token mới (lib/api.ts).
  const canAccessProtectedRoutes = hasRefreshToken;
  const isAuthRoute = [...AUTH_ROUTES.values()].some((route) =>
    pathname.startsWith(route),
  );

  // Chỉ đẩy khỏi trang đăng nhập khi chắc chắn đang đăng nhập (đủ 2 token).
  // Vendor về khu quản lý tiệm, admin về trang quản trị, người dùng khác về trang chủ.
  if (isAuthRoute && hasAccessToken && hasRefreshToken) {
    const role = roleFromAccessToken(request.cookies.get('accessToken')?.value);
    return NextResponse.redirect(new URL(homePathForRole(role), request.url));
  }

  if (isAuthRoute || isPublicRoute(pathname)) {
    return NextResponse.next();
  }

  if (!canAccessProtectedRoutes) {
    const loginUrl = request.nextUrl.clone();
    loginUrl.pathname = '/authen/login';
    loginUrl.search = ''; // clear existing query params if needed
    loginUrl.searchParams.set('next', `${pathname}${search}`);

    return NextResponse.redirect(loginUrl);
  }

  return NextResponse.next();
}

export const config = {
  matcher: [
    // images/, videos/, icon trang: file tĩnh trong public/, tải không cần đăng nhập (next/image lấy ảnh không kèm cookie)
    '/((?!api|_next/static|_next/image|images/|videos/|favicon.ico|icon.svg|apple-touch-icon.png|sitemap.xml|robots.txt).*)',
  ],
};
