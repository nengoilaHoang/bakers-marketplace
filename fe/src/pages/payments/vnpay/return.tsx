import { useRouter } from 'next/router';
import { useEffect, useState } from 'react';

import AppLayout from '@/components/layout/AppLayout';
import Mascot from '@/components/mascot/Mascot';
import { KienPop } from '@/components/orders/kienShop';
import Alert from '@/components/ui/Alert';
import { ButtonLink } from '@/components/ui/Button';
import Container from '@/components/ui/Container';
import PageTitle from '@/components/ui/PageTitle';
import { ApiError } from '@/lib/api';
import {
  verifyVnpayReturn,
  type VnpayReturnResult,
} from '@/services/payments';

export default function VnpayReturnPage() {
  const router = useRouter();
  const [result, setResult] = useState<VnpayReturnResult | null>(null);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (!router.isReady) return;

    let isActive = true;
    void verifyVnpayReturn(router.query)
      .then((res) => {
        if (!isActive) return;
        // Thanh toán xong: mở luôn trang đơn vừa đặt (giống đặt định kỳ), trang đó tự bắn pháo giấy
        if (res.data.isSuccess && res.data.orderId) {
          void router.replace(`/orders/${res.data.orderId}?placed=1&paid=vnpay`);
          return;
        }
        setResult(res.data);
      })
      .catch((err: unknown) => {
        if (!isActive) return;
        setError(
          err instanceof ApiError
            ? err.message
            : 'Không thể xác thực kết quả thanh toán VNPAY.',
        );
      });

    return () => {
      isActive = false;
    };
  }, [router, router.isReady, router.query]);

  return (
    <>
      <PageTitle title='Kết quả thanh toán VNPAY' />
      <Container size='narrow' className='pt-10 pb-20 sm:pt-14'>
        <h1 className='font-heading text-h1 font-semibold text-primary-deep'>
          Kết quả thanh toán
        </h1>

        <div className='mt-8 flex flex-col items-center gap-2 rounded-card bg-card px-6 py-10 text-center shadow-rest sm:px-10'>
          {error ? (
            <>
              {/* Lỗi thanh toán: Kiến buồn, đứng yên */}
              <Mascot size={128} expression='sad' idle={false} className='h-auto w-28' />
              <Alert
                tone='danger'
                className='mt-4 w-full text-left'
                action={<ButtonLink href='/orders'>Về đơn hàng</ButtonLink>}
              >
                {error}
              </Alert>
            </>
          ) : !result ? (
            <>
              <span aria-hidden className='size-10 animate-spin rounded-full border-4 border-line border-t-primary motion-reduce:animate-none' />
              <p className='mt-3 text-body text-ink-muted'>
                Đang xác thực kết quả thanh toán VNPAY...
              </p>
            </>
          ) : result.isSuccess ? (
            <>
              <KienPop size={150} pose='cheer' expression='star' reaction='jump' className='w-32' />
              <Alert
                tone='success'
                className='mt-4 w-full text-left'
                action={
                  <ButtonLink href={`/orders/${result.orderId}?placed=1`}>
                    Xem đơn hàng
                  </ButtonLink>
                }
              >
                Thanh toán VNPAY thành công!
              </Alert>
            </>
          ) : (
            <>
              <Mascot size={128} expression='sad' idle={false} className='h-auto w-28' />
              <Alert
                tone='danger'
                className='mt-4 w-full text-left'
                action={
                  <ButtonLink href={`/orders/${result.orderId}`}>
                    Xem đơn hàng
                  </ButtonLink>
                }
              >
                {result.responseCode === '24'
                  ? 'Bạn đã hủy thanh toán VNPAY.'
                  : `Thanh toán VNPAY không thành công (mã lỗi: ${result.responseCode}).`}
              </Alert>
            </>
          )}
        </div>
      </Container>
    </>
  );
}

VnpayReturnPage.getLayout = function getLayout(page: React.ReactElement) {
  return <AppLayout>{page}</AppLayout>;
};
