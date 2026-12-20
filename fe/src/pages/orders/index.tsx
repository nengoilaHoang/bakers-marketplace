import { useTranslations } from 'next-intl';

import AppLayout from '@/components/layout/AppLayout';
import { KIEN_BASKET, ShopEmpty } from '@/components/orders/kienShop';
import MyOrdersTabs from '@/components/orders/MyOrdersTabs';
import OrderCard from '@/components/orders/OrderCard';
import { ORDER_STATUS, useStatusLabel } from '@/components/orders/OrderStatus';
import { ButtonLink } from '@/components/ui/Button';
import Chip from '@/components/ui/Chip';
import Container from '@/components/ui/Container';
import { ErrorState } from '@/components/ui/ErrorState';
import PageTitle from '@/components/ui/PageTitle';
import Pagination from '@/components/ui/Pagination';
import { useApiData } from '@/hooks/useApiData';
import { readEnum, readPage, useUrlFilters } from '@/hooks/useUrlFilters';
import useAuth from '@/hooks/user/useAuthContext';
import { getMyOrders, type OrderStatus } from '@/services/orders';

// REFUNDED gắn với thanh toán, chưa dùng nên không có tab riêng.
const FILTERS: OrderStatus[] = ['PENDING', 'APPROVED', 'COMPLETED', 'CANCELLED', 'DECLINED', 'EXPIRED'];
const PAGE_SIZE = 10;

export default function MyOrdersPage() {
  const t = useTranslations('shop.myOrders');
  const statusLabel = useStatusLabel();
  const { query, isReady, update } = useUrlFilters();
  const status = readEnum(query.status, FILTERS);
  const page = readPage(query.page);
  const { account, isAuthenticating } = useAuth();
  // Baker xem đặt định kỳ ở tab riêng, nên ở đây chỉ còn đơn mua lẻ
  const isBaker = account?.role === 'BAKER';
  const kind = isBaker ? 'single' : undefined;

  const { data, isLoading, error, reload } = useApiData(
    (signal) => getMyOrders({ status, page, pageSize: PAGE_SIZE, kind }, { signal }),
    `${status}|${page}|${kind}`,
    isReady && !isAuthenticating,
  );

  return (
    <>
      <PageTitle title={t('title')} />

      <Container size='narrow' className='pt-10 pb-20 sm:pt-14'>
        <h1 className='font-heading text-h1 font-semibold text-primary-deep'>{t('title')}</h1>

        <MyOrdersTabs active='single' className='mt-6' />

        <nav aria-label={t('filterLabel')} className='mt-6'>
          {/* Điện thoại: một hàng chip cuộn ngang (tràn sát mép màn hình) thay vì xếp 4 hàng */}
          <ul className='flex flex-wrap gap-2 max-sm:-mx-4 max-sm:flex-nowrap max-sm:overflow-x-auto max-sm:px-4 max-sm:pb-1 max-sm:[scrollbar-width:none]'>
            <li className='shrink-0'>
              <Chip href='/orders' active={!status} scroll={false} className='whitespace-nowrap'>
                {t('all')}
              </Chip>
            </li>
            {FILTERS.map((item) => (
              <li key={item} className='shrink-0'>
                <Chip href={`/orders?status=${item}`} active={status === item} scroll={false} className='whitespace-nowrap'>
                  {statusLabel(ORDER_STATUS[item])}
                </Chip>
              </li>
            ))}
          </ul>
        </nav>

        <div className='mt-8'>
          {!isReady || isLoading ? (
            <ul aria-label={t('loading')} className='flex flex-col gap-4'>
              {Array.from({ length: 3 }, (_, index) => (
                <li key={index} className='h-44 animate-pulse rounded-card bg-card shadow-rest' />
              ))}
            </ul>
          ) : error || !data ? (
            <ErrorState title={t('loadError')} message={error ?? t('genericError')} onRetry={reload} />
          ) : data.data.length === 0 ? (
            <ShopEmpty
              kien={{ holding: KIEN_BASKET, expression: status ? 'smile' : 'surprised' }}
              title={
                status
                  ? t('empty.filtered')
                  : isBaker
                    ? t('empty.noSingle')
                    : t('empty.none')
              }
              description={t('empty.description')}
              action={<ButtonLink href='/products'>{t('empty.action')}</ButtonLink>}
            />
          ) : (
            <div className='flex flex-col gap-6'>
              <ul className='flex flex-col gap-4'>
                {data.data.map((order) => (
                  <li key={order.id}>
                    <OrderCard order={order} />
                  </li>
                ))}
              </ul>
              <Pagination pagination={data.pagination} onPageChange={(next) => update({ page: next })} />
            </div>
          )}
        </div>
      </Container>
    </>
  );
}

MyOrdersPage.getLayout = function getLayout(page: React.ReactElement) {
  return <AppLayout>{page}</AppLayout>;
};
