import { useRouter } from 'next/router';
import { useTranslations } from 'next-intl';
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
  const t = useTranslations('shop.vnpayReturn');
  const router = useRouter();
  const [result, setResult] = useState<VnpayReturnResult | null>(null);
  // '' = lỗi không có câu từ BE: hiện câu mặc định theo ngôn ngữ lúc render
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
            : '',
        );
      });

    return () => {
      isActive = false;
    };
  }, [router, router.isReady, router.query]);

  return (
    <>
      <PageTitle title={t('pageTitle')} />
      <Container size='narrow' className='pt-10 pb-20 sm:pt-14'>
        <h1 className='font-heading text-h1 font-semibold text-primary-deep'>
          {t('title')}
        </h1>

        <div className='mt-8 flex flex-col items-center gap-2 rounded-card bg-card px-6 py-10 text-center shadow-rest sm:px-10'>
          {error !== null ? (
            <>
              {/* Lỗi thanh toán: Kiến buồn, đứng yên */}
              <Mascot size={128} expression='sad' idle={false} className='h-auto w-28' />
              <Alert
                tone='danger'
                className='mt-4 w-full text-left'
                action={<ButtonLink href='/orders'>{t('backToOrders')}</ButtonLink>}
              >
                {error || t('verifyError')}
              </Alert>
            </>
          ) : !result ? (
            <>
              <span aria-hidden className='size-10 animate-spin rounded-full border-4 border-line border-t-primary motion-reduce:animate-none' />
              <p className='mt-3 text-body text-ink-muted'>
                {t('verifying')}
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
                    {t('viewOrder')}
                  </ButtonLink>
                }
              >
                {t('success')}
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
                    {t('viewOrder')}
                  </ButtonLink>
                }
              >
                {result.responseCode === '24'
                  ? t('cancelled')
                  : t('failed', { code: result.responseCode })}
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
