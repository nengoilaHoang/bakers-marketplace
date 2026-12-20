import { useTranslations } from 'next-intl';
import { useState, type FormEvent } from 'react';

import VendorLayout from '@/components/layout/VendorLayout';
import VendorScope from '@/components/layout/VendorScope';
import ProductTable from '@/components/product/ProductTable';
import Alert from '@/components/ui/Alert';
import Button from '@/components/ui/Button';
import EmptyState from '@/components/ui/EmptyState';
import Icon from '@/components/ui/Icon';
import Input from '@/components/ui/Input';
import DashboardPage from '@/components/dashboard/DashboardPage';
import useAuth from '@/hooks/user/useAuthContext';
import type { NextPageWithLayout } from '@/pages/_app';
import { productApi } from '@/services/products';
import type { Product } from '@/types/product';

const SearchPage: NextPageWithLayout = () => {
  const t = useTranslations('vendor.products');
  const { account } = useAuth();
  const [keyword, setKeyword] = useState('');
  const [results, setResults] = useState<Product[] | null>(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function handleSearch(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setLoading(true);
    setError(null);

    try {
      const response = await productApi.search(keyword);
      // API tìm trên mọi cửa hàng; khu vendor chỉ hiện sản phẩm của mình.
      setResults(
        response.data.filter((product) => product.vendorId === account?.id),
      );
    } catch (searchError) {
      setError((searchError as Error).message);
      setResults(null);
    } finally {
      setLoading(false);
    }
  }

  return (
    <DashboardPage
      title={t('search.title')}
      breadcrumb={[
        { label: t('breadcrumb'), href: '/vendors/products' },
        { label: t('search.breadcrumb') },
      ]}
    >
      <form
        onSubmit={(event) => void handleSearch(event)}
        className='flex gap-3 sm:flex-wrap'
      >
        {/* Điện thoại: ô tìm và nút cùng một hàng */}
        <div className='min-w-0 flex-1 sm:w-96 sm:flex-none'>
          <Input
            type='search'
            size='sm'
            value={keyword}
            onChange={(event) => setKeyword(event.target.value)}
            placeholder={t('search.placeholder')}
            aria-label={t('search.ariaLabel')}
          />
        </div>
        <Button type='submit' disabled={loading}>
          <Icon name='search' className='size-4' />
          {loading ? t('search.searching') : t('search.submit')}
        </Button>
      </form>

      {error && <Alert tone='danger'>{error}</Alert>}

      {results &&
        (results.length === 0 ? (
          <EmptyState
            icon='search'
            title={t('search.empty.title')}
            description={t('search.empty.description')}
          />
        ) : (
          <>
            <p className='text-body-sm text-ink-muted'>
              {t('search.found', { count: results.length })}
            </p>
            <ProductTable products={results} />
          </>
        ))}
    </DashboardPage>
  );
};

SearchPage.getLayout = function getLayout(page: React.ReactElement) {
  return (
    <VendorScope>
      <VendorLayout>{page}</VendorLayout>
    </VendorScope>
  );
};

export default SearchPage;
