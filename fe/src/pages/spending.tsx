import Link from 'next/link';
import { useState } from 'react';

import AppLayout from '@/components/layout/AppLayout';
import { KIEN_PIGGY, KienPop, ShopEmpty } from '@/components/orders/kienShop';
import BarChart from '@/components/statistics/BarChart';
import BreakdownList from '@/components/statistics/BreakdownList';
import RangeFilter from '@/components/statistics/RangeFilter';
import StatTile from '@/components/statistics/StatTile';
import { useStatisticsRange } from '@/components/statistics/useStatisticsRange';
import Alert from '@/components/ui/Alert';
import Button, { ButtonLink } from '@/components/ui/Button';
import Container from '@/components/ui/Container';
import CoverImage from '@/components/ui/CoverImage';
import { ErrorState } from '@/components/ui/ErrorState';
import Icon from '@/components/ui/Icon';
import PageTitle from '@/components/ui/PageTitle';
import { useApiData } from '@/hooks/useApiData';
import { addToCart } from '@/hooks/useCart';
import useAuth from '@/hooks/user/useAuthContext';
import { cn } from '@/lib/cn';
import { getProductSpendingStatistics, getSpendingStatistics, type ProductSpendingRow } from '@/services/statistics';
import { formatDate, formatMoney } from '@/utils/format';

function Section({ title, description, children }: { title: string; description?: string; children: React.ReactNode }) {
  return (
    <section className='flex flex-col gap-4'>
      <div>
        <h2 className='font-heading text-h4 font-semibold text-primary-deep'>{title}</h2>
        {description && <p className='mt-1 text-body-sm text-ink-muted'>{description}</p>}
      </div>
      {children}
    </section>
  );
}

// View Spending Statistics + View Product Spending Statistics (khách hàng và Baker).
export default function SpendingPage() {
  const { account } = useAuth();
  const rangeState = useStatisticsRange();
  const { range, key, isReady } = rangeState;
  const spending = useApiData((signal) => getSpendingStatistics(range, { signal }), key, isReady);
  const products = useApiData((signal) => getProductSpendingStatistics(range, { signal }), key, isReady);
  const [addedTitle, setAddedTitle] = useState<string | null>(null);
  const isBaker = account?.role === 'BAKER';

  function buyAgain(product: ProductSpendingRow) {
    if (!product.productId || !product.productSlug || !product.current) return;
    addToCart({
      productId: product.productId,
      slug: product.productSlug,
      title: product.productTitle,
      unitPrice: product.current.unitPrice,
      currency: product.current.currency,
      unit: product.current.unit,
      imageUrl: product.imageUrl,
      brandId: product.current.brandId,
      brandName: product.brandName,
      stock: product.current.stock,
      quantity: 1,
    });
    setAddedTitle(product.productTitle);
  }

  const data = spending.data;
  const money = (value: number) => formatMoney(value, data?.currency ?? 'VND');

  return (
    <>
      <PageTitle title='Thống kê chi tiêu' />

      <Container size='content' className='pt-10 pb-20 sm:pt-14'>
        <header className='flex items-end justify-between gap-4'>
          <div>
            <h1 className='font-heading text-h1 font-semibold text-primary-deep'>Thống kê chi tiêu</h1>
            <p className='mt-2 text-body-sm text-ink-muted'>Bạn đã chi bao nhiêu, cho tiệm nào, món nào.</p>
          </div>
          <KienPop size={120} holding={KIEN_PIGGY} expression='happy' lookAt={{ x: 0.6, y: 0.3 }} className='-mb-3 hidden w-24 sm:block' />
        </header>

        <div className='mt-6 rounded-card bg-card px-5 py-4 shadow-rest sm:px-6'>
          <RangeFilter
            state={rangeState}
            hint='Chỉ tính đơn đã giao xong (Hoàn thành), theo ngày nhận hàng; gồm cả phí giao hàng.'
          />
        </div>

        <div className='mt-8 flex flex-col gap-10'>
          {spending.isLoading ? (
            <div aria-hidden className='h-64 animate-pulse rounded-card bg-card shadow-rest' />
          ) : spending.error || !data ? (
            <ErrorState title='Không thể tải thống kê' message={spending.error ?? 'Đã có lỗi xảy ra.'} onRetry={spending.reload} />
          ) : (
            <>
              <div className='grid gap-4 sm:grid-cols-2 lg:grid-cols-4'>
                {/* Không phải Baker: 4 ô một hàng ở màn rộng (khỏi để trống nửa hàng thứ hai) */}
                <StatTile
                  label='Tổng đã chi'
                  value={money(data.totalAmount)}
                  emphasis
                  className={cn('sm:col-span-2', !isBaker && 'lg:col-span-1')}
                />
                <StatTile label='Số đơn' value={data.orderCount} />
                <StatTile label='Trung bình mỗi đơn' value={money(data.averageOrderAmount)} />
                <StatTile
                  label='Đang giao (chưa tính)'
                  value={money(data.inDelivery.totalAmount)}
                  note={`${data.inDelivery.orderCount} đơn đang trên đường`}
                  className={cn('sm:col-span-2', !isBaker && 'lg:col-span-1')}
                />
                {isBaker && (
                  <StatTile
                    label='Trong đó: đặt định kỳ'
                    value={money(data.preOrderAmount)}
                    note='Đơn hệ thống tự tạo mỗi kỳ'
                    className='sm:col-span-2'
                  />
                )}
              </div>

              {data.orderCount === 0 ? (
                <ShopEmpty
                  kien={{ holding: KIEN_PIGGY, expression: 'surprised' }}
                  title='Chưa có đơn hoàn thành trong khoảng này'
                  description='Thử chọn khoảng thời gian dài hơn.'
                  action={<ButtonLink href='/orders'>Xem đơn của tôi</ButtonLink>}
                />
              ) : (
                <>
                  <Section title='Chi tiêu theo thời gian' description='Rê chuột lên từng cột để xem số tiền và số đơn.'>
                    {/* bars-grow: cột mọc từ đáy lên lúc hiện (bọc ngoài, BarChart của vendor giữ nguyên) */}
                    <div className='bars-grow rounded-card bg-card px-5 py-5 shadow-rest sm:px-6'>
                      <BarChart points={data.chart} bucket={data.range.bucket} label='Tiền đã chi' formatValue={money} />
                    </div>
                  </Section>

                  <Section title='Chi theo tiệm' description='Tiền hàng của từng tiệm (không gồm phí giao).'>
                    <div className='rounded-card bg-card px-5 py-5 shadow-rest sm:px-6'>
                      <BreakdownList
                        items={data.byShop.map((shop) => ({
                          key: shop.brandId ?? shop.brandName,
                          label: `${shop.brandName} · ${shop.orderCount} đơn`,
                          value: shop.amount,
                          display: money(shop.amount),
                        }))}
                      />
                    </div>
                  </Section>
                </>
              )}
            </>
          )}

          <Section title='Sản phẩm mua nhiều' description='Theo số tiền, tối đa 20 sản phẩm.'>
            {addedTitle && (
              <Alert
                tone='success'
                action={
                  <ButtonLink href='/cart' variant='outline' size='sm'>
                    Xem giỏ hàng
                  </ButtonLink>
                }
              >
                Đã thêm {addedTitle} vào giỏ theo giá hiện tại.
              </Alert>
            )}
            {products.isLoading ? (
              <div aria-hidden className='h-40 animate-pulse rounded-card bg-card shadow-rest' />
            ) : products.error || !products.data ? (
              <ErrorState title='Không thể tải sản phẩm' message={products.error ?? 'Đã có lỗi xảy ra.'} onRetry={products.reload} />
            ) : products.data.products.length === 0 ? (
              <p className='rounded-card bg-card px-5 py-4 text-body-sm text-ink-muted shadow-rest'>Chưa mua sản phẩm nào trong khoảng này.</p>
            ) : (
              <ul className='flex flex-col divide-y divide-line rounded-card bg-card px-5 shadow-rest sm:px-6'>
                {products.data.products.map((product) => (
                  <li key={product.productId ?? product.productTitle} className='flex flex-wrap items-center gap-4 py-4'>
                    <CoverImage src={product.imageUrl} alt='' sizes='56px' iconSize='none' className='size-14 shrink-0 rounded-box' />
                    <div className='flex min-w-0 flex-1 flex-col gap-0.5'>
                      {product.productSlug ? (
                        <Link href={`/products/${product.productSlug}`} className='font-medium text-ink hover:underline'>
                          {product.productTitle}
                        </Link>
                      ) : (
                        <span className='font-medium text-ink'>
                          {product.productTitle} <span className='text-caption text-ink-muted'>(đã ngừng bán)</span>
                        </span>
                      )}
                      <span className='text-body-sm text-ink-muted'>
                        {product.brandName ? `${product.brandName} · ` : ''}
                        {product.quantity} {product.unit} · mua gần nhất {formatDate(product.lastBoughtAt)}
                      </span>
                    </div>
                    <span className='font-bold text-primary-strong tabular-nums'>{money(product.amount)}</span>
                    {product.current && product.current.stock > 0 && (
                      <Button variant='outline' size='sm' onClick={() => buyAgain(product)}>
                        <Icon name='refresh' className='size-4' />
                        Mua lại
                      </Button>
                    )}
                  </li>
                ))}
              </ul>
            )}
          </Section>
        </div>
      </Container>
    </>
  );
}

SpendingPage.getLayout = function getLayout(page: React.ReactElement) {
  return <AppLayout>{page}</AppLayout>;
};
