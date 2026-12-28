import { useTranslations } from 'next-intl';
import Link from 'next/link';
import { useMemo, useState } from 'react';

import DashboardPage from '@/components/dashboard/DashboardPage';
import { PanelSkeleton } from '@/components/dashboard/Panel';
import StatCard from '@/components/dashboard/StatCard';
import VendorLayout from '@/components/layout/VendorLayout';
import VendorScope from '@/components/layout/VendorScope';
import StockStatusBadge, {
  STOCK_STATUS_STYLES,
} from '@/components/stock/StockStatusBadge';
import Alert from '@/components/ui/Alert';
import Badge from '@/components/ui/Badge';
import { ButtonLink } from '@/components/ui/Button';
import EmptyState from '@/components/ui/EmptyState';
import { ErrorState } from '@/components/ui/ErrorState';
import Icon from '@/components/ui/Icon';
import IconButton from '@/components/ui/IconButton';
import Input from '@/components/ui/Input';
import Select from '@/components/ui/Select';
import Table, { Td, Th } from '@/components/ui/Table';
import RowAction from '@/components/vendor/RowAction';
import { useVendorStocks } from '@/hooks/useVendorStocks';
import type { NextPageWithLayout } from '@/pages/_app';
import { productApi } from '@/services/products';
import type { Product } from '@/types/product';
import type { StockStatus } from '@/types/stock';
import { blockNonNumericKeys } from '@/utils/numericInput';
import {
  STOCK_STATUSES as STATUSES,
  STOCK_ALERT_TYPES,
  STOCK_STATUS_PRIORITY,
  getStockStatus,
} from '@/utils/stockStatus';

type SortKey = 'status' | 'stock-asc' | 'stock-desc' | 'title';

type Notice = { tone: 'success' | 'danger'; text: string };

function statusOf(product: Product): StockStatus {
  return getStockStatus(product.stock?.stock ?? 0, product.stock?.alerts ?? []);
}

function thresholdOf(
  product: Product,
  alertType: (typeof STOCK_ALERT_TYPES)[number],
) {
  return product.stock?.alerts.find((alert) => alert.alertType === alertType)
    ?.threshold;
}

// Điều chỉnh nhanh trong bảng: nhập số rồi bấm + (nhập thêm) hoặc − (xuất bớt).
function QuickAdjust({
  product,
  onNotice,
  onDone,
}: Readonly<{
  product: Product;
  onNotice: (notice: Notice) => void;
  onDone: () => void;
}>) {
  const t = useTranslations('vendor.stocks.quickAdjust');
  const [amount, setAmount] = useState('');
  const [isSaving, setIsSaving] = useState(false);

  async function adjust(sign: 1 | -1) {
    const value = Number(amount);

    if (!Number.isInteger(value) || value <= 0) {
      onNotice({
        tone: 'danger',
        text: t('invalid', { title: product.title }),
      });
      return;
    }

    setIsSaving(true);

    try {
      const response = await productApi.adjustStock(product.id, sign * value);
      setAmount('');
      onNotice({
        tone: 'success',
        text: t(sign > 0 ? 'added' : 'removed', {
          title: product.title,
          value,
          unit: product.unit,
          stock: response.data.stock,
        }),
      });
      onDone();
    } catch (error) {
      onNotice({ tone: 'danger', text: (error as Error).message });
    } finally {
      setIsSaving(false);
    }
  }

  return (
    <div className='flex items-center gap-1.5'>
      <div className='w-28'>
        <Input
          type='number'
          min={1}
          onKeyDown={blockNonNumericKeys}
          size='sm'
          value={amount}
          onChange={(event) => setAmount(event.target.value)}
          placeholder={t('placeholder')}
          aria-label={t('ariaLabel', { title: product.title })}
          data-tour='stock-quick-adjust'
        />
      </div>
      <IconButton
        label={t('add', { title: product.title })}
        variant='muted'
        size='sm'
        disabled={isSaving}
        onClick={() => void adjust(1)}
      >
        <Icon name='plus' className='size-4' />
      </IconButton>
      <IconButton
        label={t('remove', { title: product.title })}
        variant='muted'
        size='sm'
        disabled={isSaving}
        onClick={() => void adjust(-1)}
      >
        <Icon name='minus' className='size-4' />
      </IconButton>
    </div>
  );
}

const StockListPage: NextPageWithLayout = () => {
  const t = useTranslations('vendor.stocks');
  const ts = useTranslations('vendor.stock');
  const { products, isLoading, error, reload } = useVendorStocks();
  const [keyword, setKeyword] = useState('');
  const [statusFilter, setStatusFilter] = useState<StockStatus | 'ALL'>('ALL');
  const [sortKey, setSortKey] = useState<SortKey>('status');
  const [notice, setNotice] = useState<Notice | null>(null);

  const counts = useMemo(() => {
    const result = Object.fromEntries(
      STATUSES.map((status) => [status, 0]),
    ) as Record<StockStatus, number>;
    for (const product of products) result[statusOf(product)] += 1;
    return result;
  }, [products]);

  const visibleProducts = useMemo(() => {
    const normalizedKeyword = keyword.trim().toLowerCase();

    return products
      .filter(
        (product) =>
          statusFilter === 'ALL' || statusOf(product) === statusFilter,
      )
      .filter(
        (product) =>
          !normalizedKeyword ||
          product.title.toLowerCase().includes(normalizedKeyword),
      )
      .sort((a, b) => {
        const stockA = a.stock?.stock ?? 0;
        const stockB = b.stock?.stock ?? 0;

        if (sortKey === 'stock-asc') return stockA - stockB;
        if (sortKey === 'stock-desc') return stockB - stockA;
        if (sortKey === 'title') return a.title.localeCompare(b.title, 'vi');
        return (
          STOCK_STATUS_PRIORITY[statusOf(a)] -
          STOCK_STATUS_PRIORITY[statusOf(b)]
        );
      });
  }, [products, keyword, statusFilter, sortKey]);

  return (
    <DashboardPage title={t('list.title')} description={t('list.description')}>
      {isLoading ? (
        <>
          <div className='grid grid-cols-2 gap-3 sm:gap-4 lg:grid-cols-3'>
            <PanelSkeleton className='h-20' />
            <PanelSkeleton className='h-20' />
            <PanelSkeleton className='h-20' />
          </div>
          <PanelSkeleton className='h-80' />
        </>
      ) : error ? (
        <ErrorState
          title={t('list.loadError')}
          message={error}
          onRetry={reload}
        />
      ) : products.length === 0 ? (
        <EmptyState
          icon='cart'
          title={t('list.empty.title')}
          description={t('list.empty.description')}
          action={
            <ButtonLink href='/vendors/products/new'>
              {t('list.empty.action')}
            </ButtonLink>
          }
        />
      ) : (
        <>
          {/* Tổng quan: bấm vào thẻ để lọc theo trạng thái */}
          <div
            data-tour='stock-stats'
            className='grid grid-cols-2 gap-3 sm:gap-4 lg:grid-cols-3'
          >
            <StatCard
              label={t('list.all')}
              value={products.length}
              icon='cart'
              active={statusFilter === 'ALL'}
              onClick={() => setStatusFilter('ALL')}
            />
            {STATUSES.map((status) => (
              <StatCard
                key={status}
                label={ts(`status.${status}`)}
                value={counts[status]}
                icon={STOCK_STATUS_STYLES[status].icon}
                tone={STOCK_STATUS_STYLES[status].tone}
                active={statusFilter === status}
                onClick={() => setStatusFilter(status)}
              />
            ))}
          </div>

          <div className='flex flex-wrap items-center gap-3'>
            <div className='w-full sm:w-56 lg:w-72'>
              <Input
                type='search'
                value={keyword}
                onChange={(event) => setKeyword(event.target.value)}
                placeholder={t('list.search')}
                aria-label={t('list.search')}
              />
            </div>
            {/* Điện thoại: hai select rộng đều hết hàng; từ sm trở lên khung này biến mất (contents) */}
            <div className='grid w-full gap-3 sm:contents'>
              <Select
                aria-label={t('list.statusFilter')}
                value={statusFilter}
                onChange={(event) =>
                  setStatusFilter(event.target.value as StockStatus | 'ALL')
                }
              >
                <option value='ALL'>{t('list.allStatuses')}</option>
                {STATUSES.map((status) => (
                  <option key={status} value={status}>
                    {ts(`status.${status}`)}
                  </option>
                ))}
              </Select>
              <Select
                aria-label={t('list.sort.label')}
                value={sortKey}
                onChange={(event) => setSortKey(event.target.value as SortKey)}
              >
                <option value='status'>{t('list.sort.status')}</option>
                <option value='stock-asc'>{t('list.sort.stockAsc')}</option>
                <option value='stock-desc'>{t('list.sort.stockDesc')}</option>
                <option value='title'>{t('list.sort.title')}</option>
              </Select>
            </div>
          </div>

          {notice && <Alert tone={notice.tone}>{notice.text}</Alert>}

          {(() => {
            const insufficientCount = products.filter(
              (p) =>
                (p.stock?.reservedPreOrderStock ?? 0) > (p.stock?.stock ?? 0),
            ).length;
            return insufficientCount > 0 ? (
              <Alert tone='warning'>
                {t('list.insufficientPreOrderAlert', {
                  count: insufficientCount,
                })}
              </Alert>
            ) : null;
          })()}

          {visibleProducts.length === 0 ? (
            <p className='text-body-sm text-ink-muted'>{t('list.noMatch')}</p>
          ) : (
            <Table caption={t('list.caption')} stack>
              <thead>
                <tr>
                  <Th>{t('list.product')}</Th>
                  <Th align='right'>{t('list.stock')}</Th>
                  <Th>{t('list.status')}</Th>
                  {STOCK_ALERT_TYPES.map((alertType) => (
                    <Th key={alertType} align='right'>
                      {ts(`alert.${alertType}`)}
                    </Th>
                  ))}
                  <Th>{t('list.quickAdjust')}</Th>
                  <Th>
                    <span className='sr-only'>{t('list.details')}</span>
                  </Th>
                </tr>
              </thead>
              <tbody>
                {visibleProducts.map((product) => (
                  <tr key={product.id} className='hover:bg-surface-soft/60'>
                    <Td>
                      <Link
                        href={`/vendors/stocks/${product.id}`}
                        className='text-ink max-lg:text-body font-medium hover:underline max-lg:font-semibold'
                      >
                        {product.title}
                      </Link>
                    </Td>
                    <Td label={t('list.stock')} align='right'>
                      {(() => {
                        const onHand = product.stock?.stock ?? 0;
                        const reserved =
                          product.stock?.reservedPreOrderStock ?? 0;
                        const available = onHand - reserved;
                        return (
                          <div className='flex flex-wrap items-center justify-end gap-1.5'>
                            <Badge tone='neutral' casing='sentence'>
                              {t('list.totalPill', {
                                value: onHand,
                                unit: product.unit,
                              })}
                            </Badge>
                            {reserved > 0 && (
                              <>
                                <Badge
                                  tone={available < 0 ? 'danger' : 'success'}
                                  casing='sentence'
                                >
                                  {t('list.availablePill', {
                                    value: available,
                                  })}
                                </Badge>
                                <Badge tone='info' casing='sentence'>
                                  {t('list.reservedPill', { value: reserved })}
                                </Badge>
                              </>
                            )}
                            {available < 0 && (
                              <Badge tone='danger'>
                                {t('list.insufficientPreOrderBadge', {
                                  shortage: Math.abs(available),
                                })}
                              </Badge>
                            )}
                          </div>
                        );
                      })()}
                    </Td>
                    <Td label={t('list.status')}>
                      <StockStatusBadge status={statusOf(product)} />
                    </Td>
                    {STOCK_ALERT_TYPES.map((alertType) => (
                      <Td
                        key={alertType}
                        label={ts(`alert.${alertType}`)}
                        align='right'
                        className='text-ink-muted'
                      >
                        {thresholdOf(product, alertType) ?? '—'}
                      </Td>
                    ))}
                    <Td label={t('list.quickAdjust')}>
                      <QuickAdjust
                        product={product}
                        onNotice={setNotice}
                        onDone={reload}
                      />
                    </Td>
                    <Td align='right'>
                      <RowAction href={`/vendors/stocks/${product.id}`}>
                        {t('list.details')}
                      </RowAction>
                    </Td>
                  </tr>
                ))}
              </tbody>
            </Table>
          )}
        </>
      )}
    </DashboardPage>
  );
};

StockListPage.getLayout = function getLayout(page: React.ReactElement) {
  return (
    <VendorScope>
      <VendorLayout>{page}</VendorLayout>
    </VendorScope>
  );
};

export default StockListPage;
