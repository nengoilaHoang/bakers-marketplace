import { useRouter } from 'next/router';
import type { ReactNode } from 'react';

import SiteShell from '../site/SiteShell';

type AppLayoutProps = Readonly<{
  children: ReactNode;
}>;

function getActiveHref(pathname: string) {
  if (pathname.startsWith('/recipes')) return '/recipes';
  if (pathname.startsWith('/products') || pathname === '/cart' || pathname === '/checkout') {
    return '/products';
  }
  if (pathname === '/' || pathname.startsWith('/posts')) return '/';
  return undefined;
}

// Khung cho khu cộng đồng: header tự nhận biết phiên đăng nhập.
export default function AppLayout({ children }: AppLayoutProps) {
  const { pathname } = useRouter();

  return (
    <SiteShell activeHref={getActiveHref(pathname)}>{children}</SiteShell>
  );
}
