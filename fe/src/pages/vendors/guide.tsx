import { useEffect } from 'react';

import DashboardPage from '@/components/dashboard/DashboardPage';
import VendorLayout from '@/components/layout/VendorLayout';
import VendorScope from '@/components/layout/VendorScope';
import TourList from '@/components/tour/TourList';
import GuideVideo from '@/components/vendor/guide/GuideVideo';
import { VENDOR_GUIDES } from '@/components/vendor/guide/vendorGuides';
import type { NextPageWithLayout } from '@/pages/_app';

// Hướng dẫn cho người bán: các tour tooltip (vendorTours.ts) và video (vendorGuides.ts).
const VendorGuidePage: NextPageWithLayout = () => {
  // Link từ trang khác mở kèm #video: khung nội dung cuộn riêng nên tự cuộn tới neo.
  useEffect(() => {
    const id = decodeURIComponent(window.location.hash.slice(1));
    if (id) document.getElementById(id)?.scrollIntoView({ block: 'start' });
  }, []);

  return (
    <DashboardPage
      title='Hướng dẫn'
      heading='Bắt đầu vận hành tiệm của bạn'
      description='Xem video dựng cửa hàng hoặc chọn một hướng dẫn bên dưới. Quay lại đây bất cứ lúc nào.'
      size='narrow'
    >
      <section aria-labelledby='guide-videos-title' className='flex flex-col gap-4'>
        <div>
          <h2 id='guide-videos-title' className='text-h4 font-semibold text-ink'>
            Video hướng dẫn
          </h2>
          <p className='mt-1 text-body-sm text-ink-muted'>Xem thao tác đầy đủ. Bấm vào một bước để tua tới đó.</p>
        </div>
        {VENDOR_GUIDES.map((guide) => (
          <GuideVideo key={guide.id} guide={guide} />
        ))}
      </section>

      <section aria-labelledby='guide-tours-title' className='flex flex-col gap-4 pt-4'>
        <div>
          <h2 id='guide-tours-title' className='text-h4 font-semibold text-ink'>
            Hướng dẫn từng phần
          </h2>
          <p className='mt-1 text-body-sm text-ink-muted'>
            Màn hình tối lại và khoanh từng phần cần chú ý, kèm lời giải thích ngay bên cạnh.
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
