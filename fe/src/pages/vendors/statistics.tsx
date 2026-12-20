import { useFormatter, useTranslations } from 'next-intl';
import Link from 'next/link';
import { useRouter } from 'next/router';

import DashboardPage from '@/components/dashboard/DashboardPage';
import Panel, { PanelSkeleton } from '@/components/dashboard/Panel';
import StatCard from '@/components/dashboard/StatCard';
import VendorLayout from '@/components/layout/VendorLayout';
import VendorScope from '@/components/layout/VendorScope';
import { ORDER_STATUS, useStatusLabel } from '@/components/orders/OrderStatus';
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
import RatingStars from '@/components/ui/RatingStars';
import Select from '@/components/ui/Select';
import Table, { Td, Th } from '@/components/ui/Table';
import { useApiData } from '@/hooks/useApiData';
import {
  readEnum,
  readPage,
  readString,
  useUrlFilters,
} from '@/hooks/useUrlFilters';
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
import { useFormat } from '@/utils/format';

const TABS = ['sales', 'orders', 'ratings'] as const;

// Nhãn và chú thích từng tab: vendor.statistics.tabs.<tab>, vendor.statistics.hints.<tab>
type T = ReturnType<typeof useTranslations<'vendor.statistics'>>;

const ORDER_STATUS_ORDER: OrderStatus[] = [
  'PENDING',
  'APPROVED',
  'COMPLETED',
  'DECLINED',
  'EXPIRED',
  'CANCELLED',
  'REFUNDED',
];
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
function formatMinutes(minutes: number | null, t: T): string {
  if (minutes === null) return '—';
  const hours = Math.floor(minutes / 60);
  return hours > 0
    ? t('duration.hoursMinutes', { hours, minutes: minutes % 60 })
    : t('duration.minutes', { minutes });
}

type RangeQuery = { from: string; to: string };

// View Sales Statistics + View Product Sales Statistics
function SalesTab({
  range,
  rangeKey,
  isReady,
}: Readonly<{ range: RangeQuery; rangeKey: string; isReady: boolean }>) {
  const t = useTranslations('vendor.statistics');
  const { formatMoney } = useFormat();
  const sales = useApiData(
    (signal) => getVendorSalesStatistics(range, { signal }),
    rangeKey,
    isReady,
  );
  const products = useApiData(
    (signal) => getVendorProductSalesStatistics(range, { signal }),
    rangeKey,
    isReady,
  );

  if (sales.isLoading) return <PanelSkeleton className='h-80' />;
  if (sales.error || !sales.data) {
    return (
      <ErrorState
        title={t('sales.loadError')}
        message={sales.error ?? t('genericError')}
        onRetry={sales.reload}
      />
    );
  }

  const data = sales.data;
  const money = (value: number) => formatMoney(value, data.currency);

  return (
    <>
      <div className='grid gap-4 sm:grid-cols-2 xl:grid-cols-3'>
        <StatCard
          label={t('sales.gross')}
          value={money(data.grossAmount)}
          icon='chart'
          tone='success'
        />
        <StatCard
          label={t('sales.commission')}
          value={money(data.commissionAmount)}
          icon='summary'
        />
        <StatCard
          label={t('sales.net')}
          value={money(data.netAmount)}
          icon='store'
          tone='success'
        />
        <StatCard
          label={t('sales.completedOrders')}
          value={data.orderCount}
          icon='package-check'
        />
        <StatCard
          label={t('sales.average')}
          value={money(data.averageOrderAmount)}
          icon='cart'
        />
        <StatCard
          label={t('sales.inDelivery', { count: data.inDelivery.orderCount })}
          value={money(data.inDelivery.grossAmount)}
          icon='truck'
          tone='info'
        />
      </div>

      <Panel
        title={t('sales.chartTitle')}
        description={t('sales.chartDescription')}
      >
        <BarChart
          points={data.chart}
          bucket={data.range.bucket}
          label={t('sales.gross')}
          formatValue={money}
        />
      </Panel>

      <Panel
        title={t('sales.topProducts')}
        description={t('sales.topProductsDescription')}
      >
        {products.isLoading ? (
          <PanelSkeleton className='h-40' />
        ) : products.error || !products.data ? (
          <ErrorState
            title={t('sales.productsLoadError')}
            message={products.error ?? t('genericError')}
            onRetry={products.reload}
          />
        ) : products.data.products.length === 0 ? (
          <EmptyState icon='cart' title={t('sales.productsEmpty')} />
        ) : (
          <Table caption={t('sales.topProducts')} stack>
            <thead>
              <tr>
                <Th>{t('sales.columns.product')}</Th>
                <Th>{t('sales.columns.sold')}</Th>
                <Th>{t('sales.columns.orders')}</Th>
                <Th>{t('sales.columns.gross')}</Th>
                <Th>{t('sales.columns.net')}</Th>
              </tr>
            </thead>
            <tbody>
              {products.data.products.map((product, index) => (
                <tr key={product.productId ?? product.productTitle}>
                  <Td>
                    <span className='flex items-center gap-3'>
                      <span className='text-ink-muted w-5 shrink-0'>
                        {index + 1}
                      </span>
                      <CoverImage
                        src={product.imageUrl}
                        alt=''
                        sizes='40px'
                        iconSize='none'
                        className='rounded-media size-10 shrink-0'
                      />
                      {product.productSlug ? (
                        <Link
                          href={`/products/${product.productSlug}`}
                          className='text-ink font-medium hover:underline'
                        >
                          {product.productTitle}
                        </Link>
                      ) : (
                        <span className='text-ink font-medium'>
                          {product.productTitle}
                        </span>
                      )}
                    </span>
                  </Td>
                  <Td label={t('sales.columns.sold')} className='whitespace-nowrap'>
                    {product.quantity} {product.unit}
                  </Td>
                  <Td label={t('sales.columns.orders')} className='whitespace-nowrap'>
                    {product.orderCount}
                  </Td>
                  <Td label={t('sales.columns.gross')} className='font-medium whitespace-nowrap'>
                    {money(product.grossAmount)}
                  </Td>
                  <Td label={t('sales.columns.net')} className='whitespace-nowrap'>
                    {money(product.netAmount)}
                  </Td>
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
function OrdersTab({
  range,
  rangeKey,
  isReady,
}: {
  range: RangeQuery;
  rangeKey: string;
  isReady: boolean;
}) {
  const t = useTranslations('vendor.statistics');
  const statusLabel = useStatusLabel();
  const { formatMoney } = useFormat();
  const { data, isLoading, error, reload } = useApiData(
    (signal) => getVendorOrderStatistics(range, { signal }),
    rangeKey,
    isReady,
  );

  if (isLoading) return <PanelSkeleton className='h-80' />;
  if (error || !data) {
    return (
      <ErrorState
        title={t('orders.loadError')}
        message={error ?? t('genericError')}
        onRetry={reload}
      />
    );
  }

  const { orders, preOrders } = data;
  // Đơn tiệm phải duyệt (không tính đơn tự tạo từ đặt định kỳ): 5 ô cộng lại bằng số này,
  // cộng thêm đơn tự tạo thì bằng "Đơn nhận được"
  const { pending, approved, declined, expired, cancelled } = orders.answers;
  const toAnswer = pending + approved + declined + expired + cancelled;

  return (
    <>
      <Panel title={t('orders.title')} description={t('orders.description')}>
        <div className='flex flex-col gap-6'>
          <div className='grid gap-4 sm:grid-cols-3'>
            <StatCard
              label={t('orders.received')}
              value={orders.total}
              icon='notebook'
            />
            <StatCard
              label={t('orders.averageAnswer')}
              value={formatMinutes(orders.averageAnswerMinutes, t)}
              icon='clock'
            />
            <StatCard
              label={t('orders.fromPreOrders')}
              value={orders.fromPreOrders}
              icon='repeat'
              tone='info'
            />
          </div>
          <div>
            <h3 className='text-meta text-ink mb-3 font-semibold uppercase'>
              {t('orders.myPart', { count: toAnswer })}
            </h3>
            <div className='grid gap-4 sm:grid-cols-2 lg:grid-cols-3 2xl:grid-cols-5'>
              <StatCard
                label={t('orders.answers.pending')}
                value={`${pending} · ${percent(pending, toAnswer)}`}
                icon='clipboard'
                tone='warning'
                href='/vendors/orders?view=awaiting'
              />
              <StatCard
                label={t('orders.answers.approved')}
                value={`${approved} · ${percent(approved, toAnswer)}`}
                icon='circle-check'
                tone='success'
              />
              <StatCard
                label={t('orders.answers.declined')}
                value={`${declined} · ${percent(declined, toAnswer)}`}
                icon='close'
                tone='danger'
              />
              <StatCard
                label={t('orders.answers.expired')}
                value={`${expired} · ${percent(expired, toAnswer)}`}
                icon='timer'
              />
              <StatCard
                label={t('orders.answers.cancelled')}
                value={`${cancelled} · ${percent(cancelled, toAnswer)}`}
                icon='remove'
              />
            </div>
          </div>
          <div>
            <h3 className='text-meta text-ink mb-3 font-semibold uppercase'>
              {t('orders.byStatus')}
            </h3>
            <BreakdownList
              emptyText={t('orders.empty')}
              items={ORDER_STATUS_ORDER.filter(
                (status) => orders.byStatus[status],
              ).map((status) => ({
                key: status,
                label: statusLabel(ORDER_STATUS[status]),
                value: orders.byStatus[status] ?? 0,
              }))}
            />
          </div>
        </div>
      </Panel>

      <Panel
        title={t('preOrders.title')}
        description={t('preOrders.description')}
      >
        <div className='flex flex-col gap-6'>
          <div className='grid gap-4 sm:grid-cols-2 xl:grid-cols-3'>
            <StatCard
              label={t('preOrders.new')}
              value={preOrders.total}
              icon='repeat'
            />
            <StatCard
              label={t('preOrders.upcoming')}
              value={preOrders.upcomingCycles}
              icon='calendar'
              tone='info'
            />
            <StatCard
              label={t('preOrders.upcomingAmount')}
              value={formatMoney(preOrders.upcomingAmount, data.currency)}
              icon='chart'
              tone='success'
            />
            <StatCard
              label={t('preOrders.skipped')}
              value={preOrders.skippedCycles}
              icon='refresh'
            />
            <StatCard
              label={t('preOrders.shortStock')}
              value={preOrders.shortStockCycles}
              icon='triangle-alert'
              tone='warning'
            />
          </div>
          <div>
            <h3 className='text-meta text-ink mb-3 font-semibold uppercase'>
              {t('preOrders.byStatus')}
            </h3>
            <BreakdownList
              emptyText={t('preOrders.empty')}
              items={PRE_ORDER_STATUS_ORDER.filter(
                (status) => preOrders.byStatus[status],
              ).map((status) => ({
                key: status,
                label: statusLabel(PRE_ORDER_STATUS[status]),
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
// Nhãn thứ tự: vendor.statistics.ratings.sorts.<thứ tự>

// View Rating Statistics: số liệu tổng hợp + tất cả đánh giá (lọc theo số sao / sản phẩm, có phân trang)
function RatingsTab({
  range,
  rangeKey,
  isReady,
}: {
  range: RangeQuery;
  rangeKey: string;
  isReady: boolean;
}) {
  const t = useTranslations('vendor.statistics');
  const format = useFormatter();
  const { formatDateTime } = useFormat();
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
        {
          ...range,
          stars: stars ? Number(stars) : undefined,
          productId,
          sort,
          page,
          pageSize: RATING_PAGE_SIZE,
        },
        { signal },
      ),
    `${rangeKey}|${stars}|${productId}|${sort}|${page}`,
    isReady,
  );

  if (isLoading) return <PanelSkeleton className='h-80' />;
  if (error || !data) {
    return (
      <ErrorState
        title={t('ratings.loadError')}
        message={error ?? t('genericError')}
        onRetry={reload}
      />
    );
  }

  if (data.ratingCount === 0) {
    return <EmptyState icon='star' title={t('ratings.empty')} />;
  }

  // Bấm lại đúng dòng đang chọn thì bỏ lọc
  const toggle = (
    key: 'stars' | 'product',
    value: string,
    current: string | undefined,
  ) => update({ [key]: current === value ? undefined : value });

  return (
    <>
      <div className='grid grid-cols-2 gap-3 sm:gap-4'>
        <StatCard
          label={t('ratings.average')}
          value={`${data.averageRating === null ? '—' : format.number(data.averageRating)} / 5`}
          icon='star'
          tone='warning'
        />
        <StatCard
          label={t('ratings.count')}
          value={data.ratingCount}
          icon='message'
        />
      </div>

      <div className='grid grid-cols-1 items-start gap-6 lg:grid-cols-2'>
        <Panel
          title={t('ratings.distribution')}
          description={t('ratings.distributionDescription')}
        >
          <BreakdownList
            total={data.ratingCount}
            selectedKey={stars ?? null}
            onSelect={(key) => toggle('stars', key, stars)}
            items={([5, 4, 3, 2, 1] as const).map((count) => ({
              key: String(count),
              label: t('ratings.stars', { count }),
              value: data.distribution[String(count) as '1'],
            }))}
          />
        </Panel>

        <Panel
          title={t('ratings.byProduct')}
          description={t('ratings.byProductDescription')}
        >
          <ul className='divide-line flex flex-col divide-y'>
            {data.products.map((product) => {
              const key = product.productId ?? '';
              const isSelected =
                Boolean(product.productId) && productId === product.productId;
              return (
                <li key={product.productId ?? product.productTitle}>
                  <button
                    type='button'
                    disabled={!product.productId}
                    aria-pressed={isSelected}
                    onClick={() => toggle('product', key, productId)}
                    className={cn(
                      'rounded-box hover:bg-surface-soft focus-visible:ring-accent flex w-full items-center justify-between gap-3 px-2 py-3 text-left transition-colors outline-none focus-visible:ring-2 max-sm:flex-col max-sm:items-start max-sm:gap-1',
                      isSelected && 'bg-surface-soft ring-ink ring-1',
                    )}
                  >
                    <span className='text-body-sm text-ink min-w-0 truncate font-medium max-sm:whitespace-normal'>
                      {product.productTitle}
                    </span>
                    <span className='text-body-sm text-ink-muted flex shrink-0 items-center gap-2'>
                      <RatingStars
                        value={product.averageRating}
                        valuePosition='none'
                        size='sm'
                      />
                      {format.number(product.averageRating)} ·{' '}
                      {t('ratings.reviewCount', { count: product.ratingCount })}
                    </span>
                  </button>
                </li>
              );
            })}
          </ul>
        </Panel>
      </div>

      <Panel title={t('ratings.all')} description={t('ratings.allDescription')}>
        {/* Điện thoại: các select xếp dọc, rộng đều nhau */}
        <div className='mb-4 flex flex-wrap items-center gap-3 max-sm:flex-col max-sm:items-stretch'>
          <Select
            aria-label={t('ratings.filterStars')}
            value={stars ?? ''}
            onChange={(event) =>
              update({ stars: event.target.value || undefined })
            }
          >
            <option value=''>{t('ratings.allStars')}</option>
            {(['5', '4', '3', '2', '1'] as const).map((count) => (
              <option key={count} value={count}>
                {t('ratings.stars', { count: Number(count) })}
              </option>
            ))}
          </Select>
          <Select
            aria-label={t('ratings.filterProduct')}
            value={productId ?? ''}
            onChange={(event) =>
              update({ product: event.target.value || undefined })
            }
          >
            <option value=''>{t('ratings.allProducts')}</option>
            {data.products
              .filter((product) => product.productId)
              .map((product) => (
                <option key={product.productId} value={product.productId!}>
                  {product.productTitle}
                </option>
              ))}
          </Select>
          <Select
            aria-label={t('ratings.sort')}
            value={sort}
            onChange={(event) =>
              update({
                sort:
                  event.target.value === 'newest'
                    ? undefined
                    : event.target.value,
              })
            }
          >
            {RATING_SORTS.map((item) => (
              <option key={item} value={item}>
                {t(`ratings.sorts.${item}`)}
              </option>
            ))}
          </Select>
          {(stars || productId) && (
            <Button
              variant='ghost'
              size='sm'
              onClick={() => update({ stars: undefined, product: undefined })}
            >
              {t('ratings.clearFilters')}
            </Button>
          )}
          {list.data && (
            <span className='text-body-sm text-ink-muted'>
              {t('ratings.total', { count: list.data.pagination.total })}
            </span>
          )}
        </div>
        {list.isLoading ? (
          <PanelSkeleton className='h-40' />
        ) : list.error || !list.data ? (
          <ErrorState
            title={t('ratings.loadError')}
            message={list.error ?? t('genericError')}
            onRetry={list.reload}
          />
        ) : list.data.data.length === 0 ? (
          <p className='text-body-sm text-ink-muted'>{t('ratings.noMatch')}</p>
        ) : (
          <div className='flex flex-col gap-4'>
            <ul className='divide-line flex flex-col divide-y'>
              {list.data.data.map((rating) => (
                <li key={rating.id} className='flex flex-col gap-1 py-3'>
                  <div className='flex flex-wrap items-center justify-between gap-2'>
                    <span className='text-body-sm text-ink font-medium'>
                      {rating.productTitle}
                    </span>
                    <RatingStars
                      value={rating.rating}
                      valuePosition='none'
                      size='sm'
                    />
                  </div>
                  {rating.comment ? (
                    <p className='text-body-sm text-ink'>{rating.comment}</p>
                  ) : (
                    <p className='text-body-sm text-ink-muted font-light'>
                      {t('ratings.noComment')}
                    </p>
                  )}
                  <p className='text-caption text-ink-muted font-light'>
                    {rating.raterName ?? t('deletedAccount')} ·{' '}
                    {formatDateTime(rating.ratedAt)}
                  </p>
                </li>
              ))}
            </ul>
            <Pagination
              pagination={list.data.pagination}
              onPageChange={(next) => update({ page: next })}
            />
          </div>
        )}
      </Panel>
    </>
  );
}

// Thống kê của tiệm: doanh thu (và sản phẩm bán chạy), đơn hàng (đơn thường + đặt định kỳ), đánh giá.
const VendorStatisticsPage: NextPageWithLayout = () => {
  const t = useTranslations('vendor.statistics');
  const router = useRouter();
  const rangeState = useStatisticsRange();
  const tab = readEnum(router.query.tab, TABS) ?? 'sales';
  const props = {
    range: rangeState.range,
    rangeKey: rangeState.key,
    isReady: rangeState.isReady,
  };

  return (
    <DashboardPage title={t('title')} description={t('description')}>
      <nav data-tour='stats-tabs' aria-label={t('tabsLabel')}>
        {/* Điện thoại: ba tab chia đều một hàng */}
        <ul className='grid grid-cols-3 gap-2 sm:flex sm:flex-wrap'>
          {TABS.map((item) => (
            <li key={item} className='max-sm:grid'>
              <Chip
                className='max-sm:justify-center max-sm:px-2 max-sm:whitespace-nowrap'
                href={{
                  pathname: router.pathname,
                  query: { ...router.query, tab: item },
                }}
                active={tab === item}
                scroll={false}
                aria-current={tab === item ? 'page' : undefined}
              >
                {t(`tabs.${item}`)}
              </Chip>
            </li>
          ))}
        </ul>
      </nav>

      <RangeFilter state={rangeState} hint={t(`hints.${tab}`)} />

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
