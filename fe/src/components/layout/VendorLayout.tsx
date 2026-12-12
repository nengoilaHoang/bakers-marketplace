import DashboardLayout from '@/components/dashboard/DashboardLayout';
import type { DashboardNavItem } from '@/components/dashboard/DashboardSidebar';
import React from 'react';
import VendorSiteHeader from '../vendor/VendorSiteHeader';

const VENDOR_NAV: DashboardNavItem[] = [
  { label: 'Tổng quan', href: '/vendors', icon: 'home', exact: true },
  { label: 'Đơn hàng', href: '/vendors/orders', icon: 'notebook' },
  { label: 'Đặt định kỳ', href: '/vendors/pre-orders', icon: 'repeat' },
  { label: 'Thống kê', href: '/vendors/statistics', icon: 'chart' },
  { label: 'Ví', href: '/vendors/wallet', icon: 'wallet' },
  { label: 'Sản phẩm', href: '/vendors/products', icon: 'cart' },
  { label: 'Tồn kho', href: '/vendors/stocks', icon: 'summary' },
  { label: 'Bộ sưu tập', href: '/vendors/collections', icon: 'hand-platter' },
  {
    label: 'Storefront',
    href: '/vendors/storefronts',
    icon: 'smartphone',
    inners: [
      {
        label: 'Tổng quan',
        href: '/vendors/storefronts',
      },
      { label: 'Thương hiệu', href: '/storefront/brand' },
    ],
  },
  { label: 'Cài đặt', href: '/settings', icon: 'edit' },
  { label: 'Hướng dẫn', href: '/vendors/guide', icon: 'book-open' },
  { label: 'Hỏi đáp', href: '/vendors/help', icon: 'help' },
];

// Khu vendor dùng chung khung DashboardLayout với khu quản trị.
const VendorLayout = ({
  children,
  title,
}: Readonly<{
  children: React.ReactNode;
  title?: string;
}>) => {
  return (
    <DashboardLayout
      header={<VendorSiteHeader />}
      nav={VENDOR_NAV}
      navLabel='Điều hướng cửa hàng'
      title={title}
      className='h-screen overflow-hidden'
    >
      {children}
    </DashboardLayout>
  );
};

export default VendorLayout;
