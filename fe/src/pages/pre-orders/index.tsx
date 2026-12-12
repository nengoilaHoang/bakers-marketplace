import AppLayout from '@/components/layout/AppLayout';
import { KIEN_CALENDAR, KienPop, ShopEmpty } from '@/components/orders/kienShop';
import PreOrderCard from '@/components/pre-orders/PreOrderCard';
import { PRE_ORDER_STATUS } from '@/components/pre-orders/PreOrderStatus';
import { ButtonLink } from '@/components/ui/Button';
import Chip from '@/components/ui/Chip';
import Container from '@/components/ui/Container';
import { ErrorState } from '@/components/ui/ErrorState';
import PageTitle from '@/components/ui/PageTitle';
import Pagination from '@/components/ui/Pagination';
import { useApiData } from '@/hooks/useApiData';
import { readEnum, readPage, useUrlFilters } from '@/hooks/useUrlFilters';
import { getMyPreOrders, type PreOrderStatus } from '@/services/preOrders';

const FILTERS: PreOrderStatus[] = [
  'PENDING',
  'APPROVED',
  'ACTIVE',
  'COMPLETED',
  'CANCELLED',
  'DECLINED',
  'EXPIRED',
];
const PAGE_SIZE = 10;

// Các yêu cầu đặt định kỳ của Baker.
export default function MyPreOrdersPage() {
  const { query, isReady, update } = useUrlFilters();
  const status = readEnum(query.status, FILTERS);
  const page = readPage(query.page);

  const { data, isLoading, error, reload } = useApiData(
    (signal) => getMyPreOrders({ status, page, pageSize: PAGE_SIZE }, { signal }),
    `${status}|${page}`,
    isReady,
  );

  return (
    <>
      <PageTitle title='Đặt định kỳ của tôi' />

      <Container size='narrow' className='pt-10 pb-20 sm:pt-14'>
        <header className='flex items-end justify-between gap-4'>
          <div>
            <h1 className='font-heading text-h1 font-semibold text-primary-deep'>Đặt định kỳ</h1>
            <p className='mt-2 text-body-sm text-ink-muted'>
              Các tiệm duyệt một lần, sau đó mỗi kỳ hệ thống tự tạo đơn cho bạn. Đặt định kỳ ở bước Đặt hàng trong
              giỏ.
            </p>
          </div>
          <KienPop size={112} holding={KIEN_CALENDAR} lookAt={{ x: 0.7, y: 0.2 }} className='-mb-2 hidden w-24 sm:block' />
        </header>

        <nav aria-label='Lọc theo trạng thái' className='mt-6'>
          <ul className='flex flex-wrap gap-2'>
            <li>
              <Chip href='/pre-orders' active={!status} scroll={false}>
                Tất cả
              </Chip>
            </li>
            {FILTERS.map((item) => (
              <li key={item}>
                <Chip href={`/pre-orders?status=${item}`} active={status === item} scroll={false}>
                  {PRE_ORDER_STATUS[item].label}
                </Chip>
              </li>
            ))}
          </ul>
        </nav>

        <div className='mt-8'>
          {!isReady || isLoading ? (
            <ul aria-label='Đang tải' className='flex flex-col gap-4'>
              {Array.from({ length: 3 }, (_, index) => (
                <li key={index} className='h-44 animate-pulse rounded-card bg-card shadow-rest' />
              ))}
            </ul>
          ) : error || !data ? (
            <ErrorState
              title='Không thể tải đặt định kỳ'
              message={error ?? 'Đã có lỗi xảy ra.'}
              onRetry={reload}
            />
          ) : data.data.length === 0 ? (
            <ShopEmpty
              kien={{ holding: KIEN_CALENDAR, expression: status ? 'smile' : 'surprised' }}
              title={status ? 'Không có yêu cầu nào ở trạng thái này' : 'Bạn chưa đặt định kỳ lần nào'}
              description='Chọn món vào giỏ, tới bước Đặt hàng rồi chọn "Đặt định kỳ".'
              action={<ButtonLink href='/products'>Đến cửa hàng</ButtonLink>}
            />
          ) : (
            <div className='flex flex-col gap-6'>
              <ul className='flex flex-col gap-4'>
                {data.data.map((preOrder) => (
                  <li key={preOrder.id}>
                    <PreOrderCard preOrder={preOrder} />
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

MyPreOrdersPage.getLayout = function getLayout(page: React.ReactElement) {
  return <AppLayout>{page}</AppLayout>;
};
