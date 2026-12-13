import { useTranslations } from 'next-intl';
import { useMemo, useState } from 'react';

import VendorLayout from '@/components/layout/VendorLayout';
import VendorScope from '@/components/layout/VendorScope';
import ProductTable from '@/components/product/ProductTable';
import Alert from '@/components/ui/Alert';
import { ButtonLink } from '@/components/ui/Button';
import EmptyState from '@/components/ui/EmptyState';
import { ErrorState } from '@/components/ui/ErrorState';
import Icon from '@/components/ui/Icon';
import Input from '@/components/ui/Input';
import { PanelSkeleton } from '@/components/dashboard/Panel';
import DashboardPage from '@/components/dashboard/DashboardPage';
import { useVendorStocks } from '@/hooks/useVendorStocks';
import type { NextPageWithLayout } from '@/pages/_app';
import { ApiError } from '@/lib/api';
import { productApi } from '@/services/products';
import type { Product } from '@/types/product';

const ProductListPage: NextPageWithLayout = () => {
  const t = useTranslations('vendor.products.list');
  // Sản phẩm của vendor đang đăng nhập (kèm tồn kho, tag, bộ sưu tập).
  const { products, isLoading, error, reload } = useVendorStocks();
  const [keyword, setKeyword] = useState('');
  const [deletingId, setDeletingId] = useState<string | null>(null);
  const [notice, setNotice] = useState<{
    tone: 'success' | 'danger';
    text: string;
  } | null>(null);

  const visibleProducts = useMemo(() => {
    const normalized = keyword.trim().toLowerCase();
    if (!normalized) return products;

    return products.filter(
      (product) =>
        product.title.toLowerCase().includes(normalized) ||
        product.slug.toLowerCase().includes(normalized) ||
        product.tags.some((tag) => tag.name.toLowerCase().includes(normalized)),
    );
  }, [products, keyword]);

  async function handleDelete(product: Product) {
    if (!confirm(t('confirmDelete', { title: product.title }))) return;

    setDeletingId(product.id);
    setNotice(null);

    try {
      await productApi.remove(product.id);
      setNotice({ tone: 'success', text: t('deleted', { title: product.title }) });
      reload();
    } catch (deleteError) {
      setNotice({
        tone: 'danger',
        // Món trong đơn tìm ra tiệm qua sản phẩm, nên BE chặn xoá khi sản phẩm còn trong đơn chưa xong.
        text:
          deleteError instanceof ApiError && deleteError.code === 'PRODUCT_IN_ACTIVE_ORDERS'
            ? t('deleteInActiveOrders', { title: product.title })
            : (deleteError as Error).message,
      });
    } finally {
      setDeletingId(null);
    }
  }

  return (
    <DashboardPage
      title={t('title')}
      description={
        isLoading || error
          ? undefined
          : t('description', { count: products.length })
      }
      actions={
        <ButtonLink href='/vendors/products/new' size='sm'>
          <Icon name='plus' className='size-4' />
          {t('create')}
        </ButtonLink>
      }
    >
      {isLoading ? (
        <PanelSkeleton className='h-96' />
      ) : error ? (
        <ErrorState
          title={t('loadError')}
          message={error}
          onRetry={reload}
        />
      ) : products.length === 0 ? (
        <EmptyState
          icon='cart'
          title={t('empty.title')}
          description={t('empty.description')}
          action={
            <ButtonLink href='/vendors/products/new'>{t('create')}</ButtonLink>
          }
        />
      ) : (
        <>
          <div className='w-full sm:w-80'>
            <Input
              type='search'
              value={keyword}
              onChange={(event) => setKeyword(event.target.value)}
              placeholder={t('searchPlaceholder')}
              aria-label={t('searchLabel')}
            />
          </div>

          {notice && <Alert tone={notice.tone}>{notice.text}</Alert>}

          {visibleProducts.length === 0 ? (
            <p className='text-body-sm text-ink-muted'>
              {t('noMatch', { keyword })}
            </p>
          ) : (
            <ProductTable
              products={visibleProducts}
              onDelete={(product) => void handleDelete(product)}
              deletingId={deletingId}
            />
          )}
        </>
      )}
    </DashboardPage>
  );
};

ProductListPage.getLayout = function getLayout(page: React.ReactElement) {
  return (
    <VendorScope>
      <VendorLayout>{page}</VendorLayout>
    </VendorScope>
  );
};

export default ProductListPage;
