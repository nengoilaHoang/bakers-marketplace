import DashboardLayout from '@/components/dashboard/DashboardLayout';
import type { DashboardNavItem } from '@/components/dashboard/DashboardSidebar';
import { useTranslations } from 'next-intl';
import { useRouter } from 'next/router';
import React from 'react';
import VendorAiChatSidebar from '../vendor/VendorAiChatSidebar';
import VendorSiteHeader from '../vendor/VendorSiteHeader';

type T = ReturnType<typeof useTranslations<'vendor.nav'>>;

function vendorNav(t: T): DashboardNavItem[] {
  return [
    { label: t('overview'), href: '/vendors', icon: 'home', exact: true },
    { label: t('orders'), href: '/vendors/orders', icon: 'notebook' },
    { label: t('preOrders'), href: '/vendors/pre-orders', icon: 'repeat' },
    { label: t('statistics'), href: '/vendors/statistics', icon: 'chart' },
    { label: t('wallet'), href: '/vendors/wallet', icon: 'wallet' },
    { label: t('products'), href: '/vendors/products', icon: 'cart' },
    { label: t('stocks'), href: '/vendors/stocks', icon: 'summary' },
    {
      label: t('collections'),
      href: '/vendors/collections',
      icon: 'hand-platter',
    },
    {
      label: t('storefront'),
      href: '/vendors/storefronts',
      icon: 'smartphone',
      inners: [
        {
          label: t('storefrontOverview'),
          href: '/vendors/storefronts',
        },
        { label: t('brand'), href: '/vendors/storefronts/brand' },
      ],
    },
    { label: t('guide'), href: '/vendors/guide', icon: 'book-open' },
    { label: t('help'), href: '/vendors/help', icon: 'help' },
  ];
}

// Khu vendor dùng chung khung DashboardLayout với khu quản trị.
const VendorLayout = ({
  children,
  title,
}: Readonly<{
  children: React.ReactNode;
  title?: string;
}>) => {
  const t = useTranslations('vendor.nav');
  const { pathname } = useRouter();
  // Mục Storefront không hiện trợ lý AI
  const showAiChat = !pathname.startsWith('/vendors/storefronts');
  return (
    <DashboardLayout
      header={<VendorSiteHeader />}
      nav={vendorNav(t)}
      navLabel={t('ariaLabel')}
      title={title}
      className='h-screen overflow-hidden'
    >
      {/* Dưới lg: chừa đáy để cuối trang cuộn lên khỏi nút "Trợ lý AI" nổi */}
      {showAiChat ? <div className='max-lg:pb-16'>{children}</div> : children}
      {showAiChat && <VendorAiChatSidebar />}
    </DashboardLayout>
  );
};

export default VendorLayout;
