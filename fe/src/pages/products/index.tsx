import { useState } from 'react';

import AppLayout from '@/components/layout/AppLayout';
import { KIEN_BASKET, ShopEmpty } from '@/components/orders/kienShop';
import Button from '@/components/ui/Button';
import Container from '@/components/ui/Container';
import { ErrorState } from '@/components/ui/ErrorState';
import PageTitle from '@/components/ui/PageTitle';
import ProductCard, { ProductCardSkeleton } from '@/components/ui/ProductCard';
import { useApiData } from '@/hooks/useApiData';
import { errorMessage } from '@/lib/api';
import { getProducts, type PaginatedProducts, type Product } from '@/services/products';
import { productImageUrl } from '@/utils/shop';

const GRID_CLASSES = 'grid grid-cols-2 gap-3 sm:grid-cols-3 sm:gap-5 lg:grid-cols-4 lg:gap-6';
const PAGE_SIZE = 20;

/** Pages loaded with "Tải thêm", tied to the first page they continue (a reload starts over). */
type MorePages = { base: PaginatedProducts; items: Product[]; nextCursor: string | null };

export default function ProductsPage() {
  const { data: firstPage, error, reload } = useApiData(
    (signal) =>
      getProducts(undefined, undefined, PAGE_SIZE, 1, undefined, signal).then(
        (response) => response.data,
      ),
    'products',
  );
  const [more, setMore] = useState<MorePages | null>(null);
  const [isLoadingMore, setIsLoadingMore] = useState(false);
  const [moreError, setMoreError] = useState<string | null>(null);

  const extra = more && more.base === firstPage ? more : null;
  const products = firstPage ? [...firstPage.items, ...(extra?.items ?? [])] : null;
  const nextCursor = extra ? extra.nextCursor : (firstPage?.nextCursor ?? null);

  async function loadMore() {
    if (!firstPage || !nextCursor || isLoadingMore) return;
    setIsLoadingMore(true);
    setMoreError(null);
    try {
      const { data } = await getProducts(undefined, undefined, PAGE_SIZE, 1, nextCursor);
      setMore({
        base: firstPage,
        items: [...(extra?.items ?? []), ...data.items],
        nextCursor: data.nextCursor,
      });
    } catch (requestError) {
      setMoreError(errorMessage(requestError, 'Không thể tải thêm sản phẩm. Vui lòng thử lại.'));
    } finally {
      setIsLoadingMore(false);
    }
  }

  return (
    <>
      <PageTitle
        title='Cửa hàng'
        description='Bánh ngọt và đồ nướng từ các tiệm bánh trên Bakers Marketplace.'
      />

      <Container className='pt-10 pb-20 sm:pt-14'>
        <header className='flex flex-col gap-2 border-b border-line pb-6 sm:pb-8'>
          <h1 className='font-heading text-h1 font-semibold text-primary-deep'>Cửa hàng</h1>
          <p className='max-w-2xl text-body text-ink-muted'>
            Bánh ngọt và đồ nướng từ các tiệm bánh. Bỏ vào giỏ món của nhiều tiệm và đặt một lần.
          </p>
        </header>

        <div className='mt-8 sm:mt-10'>
          {error ? (
            <ErrorState title='Không thể tải sản phẩm' message={error} onRetry={reload} />
          ) : !products ? (
            <ul aria-label='Đang tải sản phẩm' className={GRID_CLASSES}>
              {Array.from({ length: 8 }, (_, index) => (
                <li key={index}>
                  <ProductCardSkeleton />
                </li>
              ))}
            </ul>
          ) : products.length === 0 ? (
            <ShopEmpty
              title='Chưa có sản phẩm nào'
              description='Các tiệm bánh chưa đăng bán sản phẩm. Quay lại sau nhé!'
              kien={{ holding: KIEN_BASKET, expression: 'surprised' }}
            />
          ) : (
            <ul className={GRID_CLASSES}>
              {products.map((product) => (
                <li key={product.id}>
                  <ProductCard
                    className='h-full'
                    product={{
                      title: product.title,
                      href: `/products/${product.slug}`,
                      imageUrl: productImageUrl(product),
                      unitPrice: product.unitPrice,
                      currency: product.currency,
                      unit: product.unit,
                      stock: product.stock?.stock ?? null,
                      description: product.description,
                      brandName: product.brand?.name,
                    }}
                  />
                </li>
              ))}
            </ul>
          )}

          {products && products.length > 0 && (
            <div className='mt-12 flex flex-col items-center gap-4 text-center' aria-live='polite'>
              {moreError && (
                <ErrorState
                  title='Không thể tải thêm sản phẩm'
                  message={moreError}
                  onRetry={() => void loadMore()}
                  compact
                />
              )}
              {nextCursor ? (
                <Button variant='outline' disabled={isLoadingMore} onClick={() => void loadMore()}>
                  {isLoadingMore ? 'Đang tải…' : 'Tải thêm sản phẩm'}
                </Button>
              ) : (
                <p className='text-body-sm text-ink-muted'>
                  Bạn đã xem hết {products.length} sản phẩm.
                </p>
              )}
            </div>
          )}
        </div>
      </Container>
    </>
  );
}

ProductsPage.getLayout = function getLayout(page: React.ReactElement) {
  return <AppLayout>{page}</AppLayout>;
};
