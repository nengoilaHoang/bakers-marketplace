import Link from 'next/link';
import { useRouter } from 'next/router';

import DashboardPage from '@/components/dashboard/DashboardPage';
import Panel, { PanelSkeleton } from '@/components/dashboard/Panel';
import StatCard from '@/components/dashboard/StatCard';
import VendorLayout from '@/components/layout/VendorLayout';
import VendorScope from '@/components/layout/VendorScope';
import { ORDER_STATUS } from '@/components/orders/OrderStatus';
import { PRE_ORDER_STATUS } from '@/components/pre-orders/PreOrderStatus';
import BarChart from '@/components/statistics/BarChart';
import BreakdownList from '@/components/statistics/BreakdownList';
import RangeFilter from '@/components/statistics/RangeFilter';
import { useStatisticsRange } from '@/components/statistics/useStatisticsRange';
import Button from '@/components/ui/Button';
import Chip from '@/components/ui/Chip';
import CoverImage from '@/components/ui/CoverImage';
import EmptyState from '@/components/ui/EmptyState';
import { ErrorState } from '@/components/ui/ErrorState';
import Pagination from '@/components/ui/Pagination';
import Select from '@/components/ui/Select';
import RatingStars from '@/components/ui/RatingStars';
import Table, { Td, Th } from '@/components/ui/Table';
import { useApiData } from '@/hooks/useApiData';
import { readEnum, readPage, readString, useUrlFilters } from '@/hooks/useUrlFilters';
import { cn } from '@/lib/cn';
import type { NextPageWithLayout } from '@/pages/_app';
import {
  getVendorOrderStatistics,
  getVendorProductSalesStatistics,
  getVendorRatingList,
  getVendorRatingStatistics,
  getVendorSalesStatistics,
} from '@/services/statistics';
import type { OrderStatus } from '@/types/order';
import type { PreOrderStatus } from '@/types/preOrder';
import type { RatingSort } from '@/types/statistics';
import { formatDateTime, formatMoney } from '@/utils/format';

const TABS = ['sales', 'orders', 'ratings'] as const;
type Tab = (typeof TABS)[number];

const TAB_LABELS: Record<Tab, string> = {
  sales: 'Doanh thu',
  orders: 'Đơn hàng',
  ratings: 'Đánh giá',
};

const TAB_HINTS: Record<Tab, string> = {
  sales: 'Doanh thu chỉ tính đơn đã giao xong (Hoàn thành), theo ngày hoàn thành; món bị từ chối hoặc quá hạn không tính.',
  orders: 'Đơn tính theo ngày đặt, đặt định kỳ theo ngày gửi yêu cầu. Kỳ sắp tới và doanh thu dự kiến tính mọi kỳ chưa tới.',
  ratings: 'Tính các đánh giá khách gửi trong khoảng thời gian, cho sản phẩm của tiệm.',
};

const ORDER_STATUS_ORDER: OrderStatus[] = ['PENDING', 'APPROVED', 'COMPLETED', 'DECLINED', 'EXPIRED', 'CANCELLED', 'REFUNDED'];
const PRE_ORDER_STATUS_ORDER: PreOrderStatus[] = [
  'PENDING',
  'APPROVED',
  'ACTIVE',
  'COMPLETED',
  'DECLINED',
  'EXPIRED',
  'CANCELLED',
];

function percent(part: number, total: number): string {
  return total > 0 ? `${Math.round((part / total) * 100)}%` : '—';
}

// 95 → "1 giờ 35 phút"
function formatMinutes(minutes: number | null): string {
  if (minutes === null) return '—';
  const hours = Math.floor(minutes / 60);
  return hours > 0 ? `${hours} giờ ${minutes % 60} phút` : `${minutes} phút`;
}

type RangeQuery = { from: string; to: string };

// View Sales Statistics + View Product Sales Statistics
function SalesTab({ range, rangeKey, isReady }: { range: RangeQuery; rangeKey: string; isReady: boolean }) {
  const sales = useApiData((signal) => getVendorSalesStatistics(range, { signal }), rangeKey, isReady);
  const products = useApiData((signal) => getVendorProductSalesStatistics(range, { signal }), rangeKey, isReady);

  if (sales.isLoading) return <PanelSkeleton className='h-80' />;
  if (sales.error || !sales.data) {
    return <ErrorState title='Không thể tải doanh thu' message={sales.error ?? 'Đã có lỗi xảy ra.'} onRetry={sales.reload} />;
  }

  const data = sales.data;
  const money = (value: number) => formatMoney(value, data.currency);

  return (
    <>
      <div className='grid gap-4 sm:grid-cols-2 xl:grid-cols-3'>
        <StatCard label='Doanh thu' value={money(data.grossAmount)} icon='chart' tone='success' />
        <StatCard label='Hoa hồng sàn (5%)' value={money(data.commissionAmount)} icon='summary' />
        <StatCard label='Tiệm thực nhận' value={money(data.netAmount)} icon='store' tone='success' />
        <StatCard label='Đơn hoàn thành' value={data.orderCount} icon='package-check' />
        <StatCard label='Trung bình mỗi đơn' value={money(data.averageOrderAmount)} icon='cart' />
        <StatCard
          label={`Đang giao (${data.inDelivery.orderCount} đơn, chưa tính)`}
          value={money(data.inDelivery.grossAmount)}
          icon='truck'
          tone='info'
        />
      </div>

      <Panel title='Doanh thu theo thời gian' description='Rê chuột lên từng cột để xem số tiền và số đơn.'>
        <BarChart points={data.chart} bucket={data.range.bucket} label='Doanh thu' formatValue={money} />
      </Panel>

      <Panel title='Sản phẩm bán chạy' description='Theo doanh thu, tối đa 20 sản phẩm.'>
        {products.isLoading ? (
          <PanelSkeleton className='h-40' />
        ) : products.error || !products.data ? (
          <ErrorState title='Không thể tải sản phẩm' message={products.error ?? 'Đã có lỗi xảy ra.'} onRetry={products.reload} />
        ) : products.data.products.length === 0 ? (
          <EmptyState icon='cart' title='Chưa bán được sản phẩm nào trong khoảng này' />
        ) : (
          <Table caption='Sản phẩm bán chạy'>
            <thead>
              <tr>
                <Th>Sản phẩm</Th>
                <Th>Đã bán</Th>
                <Th>Số đơn</Th>
                <Th>Doanh thu</Th>
                <Th>Thực nhận</Th>
              </tr>
            </thead>
            <tbody>
              {products.data.products.map((product, index) => (
                <tr key={product.productId ?? product.productTitle}>
                  <Td>
                    <span className='flex items-center gap-3'>
                      <span className='w-5 shrink-0 text-ink-muted'>{index + 1}</span>
                      <CoverImage src={product.imageUrl} alt='' sizes='40px' iconSize='none' className='size-10 shrink-0 rounded-media' />
                      {product.productSlug ? (
                        <Link href={`/products/${product.productSlug}`} className='font-medium text-ink hover:underline'>
                          {product.productTitle}
                        </Link>
                      ) : (
                        <span className='font-medium text-ink'>{product.productTitle}</span>
                      )}
                    </span>
                  </Td>
                  <Td className='whitespace-nowrap'>
                    {product.quantity} {product.unit}
                  </Td>
                  <Td className='whitespace-nowrap'>{product.orderCount}</Td>
                  <Td className='whitespace-nowrap font-medium'>{money(product.grossAmount)}</Td>
                  <Td className='whitespace-nowrap'>{money(product.netAmount)}</Td>
                </tr>
              ))}
            </tbody>
          </Table>
        )}
      </Panel>
    </>
  );
}

// View Order Statistics: đơn thường và đặt định kỳ
function OrdersTab({ range, rangeKey, isReady }: { range: RangeQuery; rangeKey: string; isReady: boolean }) {
  const { data, isLoading, error, reload } = useApiData(
    (signal) => getVendorOrderStatistics(range, { signal }),
    rangeKey,
    isReady,
  );

  if (isLoading) return <PanelSkeleton className='h-80' />;
  if (error || !data) {
    return <ErrorState title='Không thể tải thống kê đơn' message={error ?? 'Đã có lỗi xảy ra.'} onRetry={reload} />;
  }

  const { orders, preOrders } = data;
  // Đơn tiệm phải duyệt (không tính đơn tự tạo từ đặt định kỳ): 5 ô cộng lại bằng số này,
  // cộng thêm đơn tự tạo thì bằng "Đơn nhận được"
  const { pending, approved, declined, expired, cancelled } = orders.answers;
  const toAnswer = pending + approved + declined + expired + cancelled;

  return (
    <>
      <Panel title='Đơn hàng' description='Đơn có sản phẩm của tiệm, đặt trong khoảng thời gian đã chọn.'>
        <div className='flex flex-col gap-6'>
          <div className='grid gap-4 sm:grid-cols-3'>
            <StatCard label='Đơn nhận được' value={orders.total} icon='notebook' />
            <StatCard label='Thời gian duyệt trung bình' value={formatMinutes(orders.averageAnswerMinutes)} icon='clock' />
            <StatCard label='Đơn tự tạo từ đặt định kỳ' value={orders.fromPreOrders} icon='repeat' tone='info' />
          </div>
          <div>
            <h3 className='mb-3 text-meta font-semibold text-ink uppercase'>
              Phần của tiệm ({toAnswer} đơn, không tính đơn tự tạo từ đặt định kỳ)
            </h3>
            <div className='grid gap-4 sm:grid-cols-2 lg:grid-cols-3 2xl:grid-cols-5'>
              <StatCard
                label='Chờ tiệm duyệt'
                value={`${pending} · ${percent(pending, toAnswer)}`}
                icon='clipboard'
                tone='warning'
                href='/vendors/orders?view=awaiting'
              />
              <StatCard
                label='Tiệm đã duyệt'
                value={`${approved} · ${percent(approved, toAnswer)}`}
                icon='circle-check'
                tone='success'
              />
              <StatCard
                label='Tiệm từ chối'
                value={`${declined} · ${percent(declined, toAnswer)}`}
                icon='close'
                tone='danger'
              />
              <StatCard label='Quá hạn duyệt' value={`${expired} · ${percent(expired, toAnswer)}`} icon='timer' />
              <StatCard
                label='Khách huỷ trước khi duyệt'
                value={`${cancelled} · ${percent(cancelled, toAnswer)}`}
                icon='remove'
              />
            </div>
          </div>
          <div>
            <h3 className='mb-3 text-meta font-semibold text-ink uppercase'>Theo trạng thái đơn</h3>
            <BreakdownList
              emptyText='Chưa có đơn nào trong khoảng này.'
              items={ORDER_STATUS_ORDER.filter((status) => orders.byStatus[status]).map((status) => ({
                key: status,
                label: ORDER_STATUS[status].label,
                value: orders.byStatus[status] ?? 0,
              }))}
            />
          </div>
        </div>
      </Panel>

      <Panel title='Đặt định kỳ' description='Yêu cầu có sản phẩm của tiệm.'>
        <div className='flex flex-col gap-6'>
          <div className='grid gap-4 sm:grid-cols-2 xl:grid-cols-3'>
            <StatCard label='Yêu cầu mới' value={preOrders.total} icon='repeat' />
            <StatCard label='Kỳ sắp tới' value={preOrders.upcomingCycles} icon='calendar' tone='info' />
            <StatCard
              label='Doanh thu dự kiến các kỳ tới'
              value={formatMoney(preOrders.upcomingAmount, data.currency)}
              icon='chart'
              tone='success'
            />
            <StatCard label='Kỳ khách bỏ qua' value={preOrders.skippedCycles} icon='refresh' />
            <StatCard label='Kỳ tiệm thiếu hàng' value={preOrders.shortStockCycles} icon='triangle-alert' tone='warning' />
          </div>
          <div>
            <h3 className='mb-3 text-meta font-semibold text-ink uppercase'>Theo trạng thái yêu cầu</h3>
            <BreakdownList
              emptyText='Chưa có yêu cầu đặt định kỳ nào trong khoảng này.'
              items={PRE_ORDER_STATUS_ORDER.filter((status) => preOrders.byStatus[status]).map((status) => ({
                key: status,
                label: PRE_ORDER_STATUS[status].label,
                value: preOrders.byStatus[status] ?? 0,
              }))}
            />
          </div>
        </div>
      </Panel>
    </>
  );
}

const RATING_PAGE_SIZE = 10;
const RATING_SORTS: RatingSort[] = ['newest', 'oldest', 'lowest', 'highest'];
const RATING_SORT_LABELS: Record<RatingSort, string> = {
  newest: 'Mới nhất trước',
  oldest: 'Cũ nhất trước',
  lowest: 'Điểm thấp trước',
  highest: 'Điểm cao trước',
};

// View Rating Statistics: số liệu tổng hợp + tất cả đánh giá (lọc theo số sao / sản phẩm, có phân trang)
function RatingsTab({ range, rangeKey, isReady }: { range: RangeQuery; rangeKey: string; isReady: boolean }) {
  const { query, update } = useUrlFilters();
  const stars = readEnum(query.stars, ['1', '2', '3', '4', '5'] as const);
  const productId = readString(query.product);
  const sort = readEnum(query.sort, RATING_SORTS) ?? 'newest';
  const page = readPage(query.page);

  const { data, isLoading, error, reload } = useApiData(
    (signal) => getVendorRatingStatistics(range, { signal }),
    rangeKey,
    isReady,
  );
  const list = useApiData(
    (signal) =>
      getVendorRatingList(
        { ...range, stars: stars ? Number(stars) : undefined, productId, sort, page, pageSize: RATING_PAGE_SIZE },
        { signal },
      ),
    `${rangeKey}|${stars}|${productId}|${sort}|${page}`,
    isReady,
  );

  if (isLoading) return <PanelSkeleton className='h-80' />;
  if (error || !data) {
    return <ErrorState title='Không thể tải đánh giá' message={error ?? 'Đã có lỗi xảy ra.'} onRetry={reload} />;
  }

  if (data.ratingCount === 0) {
    return <EmptyState icon='star' title='Chưa có đánh giá nào trong khoảng này' />;
  }

  // Bấm lại đúng dòng đang chọn thì bỏ lọc
  const toggle = (key: 'stars' | 'product', value: string, current: string | undefined) =>
    update({ [key]: current === value ? undefined : value });

  return (
    <>
      <div className='grid gap-4 sm:grid-cols-2'>
        <StatCard
          label='Điểm trung bình'
          value={`${data.averageRating?.toLocaleString('vi-VN') ?? '—'} / 5`}
          icon='star'
          tone='warning'
        />
        <StatCard label='Số đánh giá' value={data.ratingCount} icon='message' />
      </div>

      <div className='grid items-start gap-6 lg:grid-cols-2'>
        <Panel title='Phân bố số sao' description='Bấm một dòng để xem các đánh giá đó.'>
          <BreakdownList
            total={data.ratingCount}
            selectedKey={stars ?? null}
            onSelect={(key) => toggle('stars', key, stars)}
            items={([5, 4, 3, 2, 1] as const).map((count) => ({
              key: String(count),
              label: `${count} sao`,
              value: data.distribution[String(count) as '1'],
            }))}
          />
        </Panel>

        <Panel title='Theo sản phẩm' description='Điểm thấp nhất ở trên. Bấm một món để xem đánh giá của món đó.'>
          <ul className='flex flex-col divide-y divide-line'>
            {data.products.map((product) => {
              const key = product.productId ?? '';
              const isSelected = Boolean(product.productId) && productId === product.productId;
              return (
                <li key={product.productId ?? product.productTitle}>
                  <button
                    type='button'
                    disabled={!product.productId}
                    aria-pressed={isSelected}
                    onClick={() => toggle('product', key, productId)}
                    className={cn(
                      'flex w-full items-center justify-between gap-3 rounded-box px-2 py-3 text-left outline-none transition-colors hover:bg-surface-soft focus-visible:ring-2 focus-visible:ring-accent',
                      isSelected && 'bg-surface-soft ring-1 ring-ink',
                    )}
                  >
                    <span className='min-w-0 truncate text-body-sm font-medium text-ink'>{product.productTitle}</span>
                    <span className='flex shrink-0 items-center gap-2 text-body-sm text-ink-muted'>
                      <RatingStars value={product.averageRating} valuePosition='none' size='sm' />
                      {product.averageRating.toLocaleString('vi-VN')} · {product.ratingCount} lượt
                    </span>
                  </button>
                </li>
              );
            })}
          </ul>
        </Panel>
      </div>

      <Panel
        title='Tất cả đánh giá'
        description='Trong khoảng thời gian chọn ở đầu trang. Lọc theo số sao, sản phẩm, hoặc đổi thứ tự bên dưới.'
      >
        <div className='mb-4 flex flex-wrap items-center gap-3'>
          <Select
            aria-label='Lọc theo số sao'
            value={stars ?? ''}
            onChange={(event) => update({ stars: event.target.value || undefined })}
          >
            <option value=''>Mọi số sao</option>
            {(['5', '4', '3', '2', '1'] as const).map((count) => (
              <option key={count} value={count}>
                {count} sao
              </option>
            ))}
          </Select>
          <Select
            aria-label='Lọc theo sản phẩm'
            value={productId ?? ''}
            onChange={(event) => update({ product: event.target.value || undefined })}
          >
            <option value=''>Mọi sản phẩm</option>
            {data.products
              .filter((product) => product.productId)
              .map((product) => (
                <option key={product.productId} value={product.productId!}>
                  {product.productTitle}
                </option>
              ))}
          </Select>
          <Select
            aria-label='Thứ tự'
            value={sort}
            onChange={(event) => update({ sort: event.target.value === 'newest' ? undefined : event.target.value })}
          >
            {RATING_SORTS.map((item) => (
              <option key={item} value={item}>
                {RATING_SORT_LABELS[item]}
              </option>
            ))}
          </Select>
          {(stars || productId) && (
            <Button variant='ghost' size='sm' onClick={() => update({ stars: undefined, product: undefined })}>
              Bỏ lọc
            </Button>
          )}
          {list.data && (
            <span className='text-body-sm text-ink-muted'>{list.data.pagination.total} đánh giá</span>
          )}
        </div>
        {list.isLoading ? (
          <PanelSkeleton className='h-40' />
        ) : list.error || !list.data ? (
          <ErrorState title='Không thể tải đánh giá' message={list.error ?? 'Đã có lỗi xảy ra.'} onRetry={list.reload} />
        ) : list.data.data.length === 0 ? (
          <p className='text-body-sm text-ink-muted'>Không có đánh giá nào khớp bộ lọc.</p>
        ) : (
          <div className='flex flex-col gap-4'>
            <ul className='flex flex-col divide-y divide-line'>
              {list.data.data.map((rating) => (
                <li key={rating.id} className='flex flex-col gap-1 py-3'>
                  <div className='flex flex-wrap items-center justify-between gap-2'>
                    <span className='text-body-sm font-medium text-ink'>{rating.productTitle}</span>
                    <RatingStars value={rating.rating} valuePosition='none' size='sm' />
                  </div>
                  {rating.comment ? (
                    <p className='text-body-sm text-ink'>{rating.comment}</p>
                  ) : (
                    <p className='text-body-sm font-light text-ink-muted'>Không có nhận xét.</p>
                  )}
                  <p className='text-caption font-light text-ink-muted'>
                    {rating.raterName ?? 'Tài khoản đã xoá'} · {formatDateTime(rating.ratedAt)}
                  </p>
                </li>
              ))}
            </ul>
            <Pagination pagination={list.data.pagination} onPageChange={(next) => update({ page: next })} />
          </div>
        )}
      </Panel>
    </>
  );
}

// Thống kê của tiệm: doanh thu (và sản phẩm bán chạy), đơn hàng (đơn thường + đặt định kỳ), đánh giá.
const VendorStatisticsPage: NextPageWithLayout = () => {
  const router = useRouter();
  const rangeState = useStatisticsRange();
  const tab = readEnum(router.query.tab, TABS) ?? 'sales';
  const props = { range: rangeState.range, rangeKey: rangeState.key, isReady: rangeState.isReady };

  return (
    <DashboardPage title='Thống kê' description='Số liệu bán hàng của tiệm theo khoảng thời gian.'>
      <nav aria-label='Loại thống kê'>
        <ul className='flex flex-wrap gap-2'>
          {TABS.map((item) => (
            <li key={item}>
              <Chip
                href={{ pathname: router.pathname, query: { ...router.query, tab: item } }}
                active={tab === item}
                scroll={false}
                aria-current={tab === item ? 'page' : undefined}
              >
                {TAB_LABELS[item]}
              </Chip>
            </li>
          ))}
        </ul>
      </nav>

      <RangeFilter state={rangeState} hint={TAB_HINTS[tab]} />

      {tab === 'sales' && <SalesTab {...props} />}
      {tab === 'orders' && <OrdersTab {...props} />}
      {tab === 'ratings' && <RatingsTab {...props} />}
    </DashboardPage>
  );
};

VendorStatisticsPage.getLayout = function getLayout(page: React.ReactElement) {
  return (
    <VendorScope>
      <VendorLayout>{page}</VendorLayout>
    </VendorScope>
  );
};

export default VendorStatisticsPage;
