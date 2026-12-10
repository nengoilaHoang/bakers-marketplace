import { useRouter } from 'next/router';
import { useEffect, useState } from 'react';

import AppLayout from '@/components/layout/AppLayout';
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
        if (isActive) setResult(res.data);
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
  }, [router.isReady, router.query]);

  return (
    <>
      <PageTitle title='Kết quả thanh toán VNPAY' />
      <Container size='content' className='pt-14 pb-20'>
        <h1 className='font-heading text-h1 font-semibold text-ink'>
          Kết quả thanh toán
        </h1>

        <div className='mt-8'>
          {error ? (
            <Alert
              tone='danger'
              action={<ButtonLink href='/orders'>Về đơn hàng</ButtonLink>}
            >
              {error}
            </Alert>
          ) : !result ? (
            <p className='text-body text-ink-muted'>
              Đang xác thực kết quả thanh toán VNPAY...
            </p>
          ) : result.isSuccess ? (
            <Alert
              tone='success'
              action={
                <ButtonLink href={`/orders/${result.orderId}?placed=1`}>
                  Xem đơn hàng
                </ButtonLink>
              }
            >
              Thanh toán VNPAY thành công!
            </Alert>
          ) : (
            <Alert
              tone='danger'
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
          )}
        </div>
      </Container>
    </>
  );
}

VnpayReturnPage.getLayout = function getLayout(page: React.ReactElement) {
  return <AppLayout>{page}</AppLayout>;
};
