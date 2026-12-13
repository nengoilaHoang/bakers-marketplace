import { useLocale, useTranslations } from 'next-intl';
import { useEffect } from 'react';

import DashboardPage from '@/components/dashboard/DashboardPage';
import VendorLayout from '@/components/layout/VendorLayout';
import VendorScope from '@/components/layout/VendorScope';
import TourList from '@/components/tour/TourList';
import GuideVideo from '@/components/vendor/guide/GuideVideo';
import { vendorGuidesFor } from '@/components/vendor/guide/vendorGuides';
import type { NextPageWithLayout } from '@/pages/_app';

// Hướng dẫn cho người bán: các tour tooltip (vendorTours.ts) và video (vendorGuides.ts).
const VendorGuidePage: NextPageWithLayout = () => {
  const t = useTranslations('vendorHelp.guide');
  const guides = vendorGuidesFor(useLocale());
  // Link từ trang khác mở kèm #video: khung nội dung cuộn riêng nên tự cuộn tới neo.
  useEffect(() => {
    const id = decodeURIComponent(window.location.hash.slice(1));
    if (id) document.getElementById(id)?.scrollIntoView({ block: 'start' });
  }, []);

  return (
    <DashboardPage
      title={t('title')}
      heading={t('heading')}
      description={t('description')}
      size='narrow'
    >
      <section aria-labelledby='guide-videos-title' className='flex flex-col gap-4'>
        <div>
          <h2 id='guide-videos-title' className='text-h4 font-semibold text-ink'>
            {t('videos.title')}
          </h2>
          <p className='mt-1 text-body-sm text-ink-muted'>{t('videos.description')}</p>
        </div>
        {guides.map((guide) => (
          <GuideVideo key={guide.id} guide={guide} />
        ))}
      </section>

      <section aria-labelledby='guide-tours-title' className='flex flex-col gap-4 pt-4'>
        <div>
          <h2 id='guide-tours-title' className='text-h4 font-semibold text-ink'>
            {t('tours.title')}
          </h2>
          <p className='mt-1 text-body-sm text-ink-muted'>
            {t('tours.description')}
          </p>
        </div>
        <TourList />
      </section>
    </DashboardPage>
  );
};

VendorGuidePage.getLayout = function getLayout(page: React.ReactElement) {
  return (
    <VendorScope>
      <VendorLayout>{page}</VendorLayout>
    </VendorScope>
  );
};

export default VendorGuidePage;
