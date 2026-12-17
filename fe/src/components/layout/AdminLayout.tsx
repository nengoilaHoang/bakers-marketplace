import { useTranslations } from 'next-intl';
import type { ReactNode } from 'react';

import DashboardHeader from '@/components/dashboard/DashboardHeader';
import DashboardLayout from '@/components/dashboard/DashboardLayout';
import type { DashboardNavItem } from '@/components/dashboard/DashboardSidebar';

import AdminGuard from './AdminGuard';

type NavKey = 'overview' | 'posts' | 'recipes' | 'users' | 'vendors' | 'vendorApplications' | 'shipments';

// Nhãn dịch lúc render: admin.layout.nav.<key>
const ADMIN_NAV: Array<Omit<DashboardNavItem, 'label'> & { key: NavKey }> = [
  { key: 'overview', href: '/admin', icon: 'summary', exact: true },
  { key: 'posts', href: '/admin/posts', icon: 'message' },
  { key: 'recipes', href: '/admin/recipes', icon: 'chef-hat' },
  { key: 'users', href: '/admin/users', icon: 'users' },
  { key: 'vendors', href: '/admin/vendors', icon: 'cart' },
  { key: 'vendorApplications', href: '/admin/vendor-applications', icon: 'store' },
  { key: 'shipments', href: '/admin/shipments', icon: 'truck' },
];

// Khu quản trị: chỉ tài khoản ADMIN, dùng chung khung với khu vendor.
export default function AdminLayout({ children }: Readonly<{ children: ReactNode }>) {
  const t = useTranslations('admin.layout');
  const nav: DashboardNavItem[] = ADMIN_NAV.map(({ key, ...item }) => ({
    ...item,
    label: t(`nav.${key}`),
  }));

  return (
    <AdminGuard>
      <DashboardLayout
        header={<DashboardHeader label={t('headerLabel')} />}
        nav={nav}
        navLabel={t('navLabel')}
      >
        {children}
      </DashboardLayout>
    </AdminGuard>
  );
}
