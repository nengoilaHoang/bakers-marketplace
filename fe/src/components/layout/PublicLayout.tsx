import type { ReactNode } from 'react';

import SiteShell from '../site/SiteShell';

type PublicLayoutProps = Readonly<{
  children: ReactNode;
}>;

// Khung cho khách (landing): header có nút Đăng nhập / Đăng ký.
export default function PublicLayout({ children }: PublicLayoutProps) {
  return <SiteShell>{children}</SiteShell>;
}
