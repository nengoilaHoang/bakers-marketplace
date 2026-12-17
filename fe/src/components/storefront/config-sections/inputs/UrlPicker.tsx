import Modal from '@/components/ui/Modal';
import useReleaseSummaryPages from '@/hooks/storefront/useReleaseSummaryPages';
import useVendorStorefrontContext from '@/hooks/storefront/useVendorStorefrontContext';
import useFetchStorefrontProducts from '@/hooks/useFetchStorefrontProduct';
import useVendorCollections from '@/hooks/useVendorCollections';
import { cn } from '@/lib/cn';
import { testVendorDataSource } from '@/services/ai';
import type { Collection } from '@/types/collection';
import type { PageLayoutSummary } from '@/types/page-layout';
import { Product } from '@/types/product';
import { useTranslations } from 'next-intl';
import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import ConfigInput from '../ConfigInput';
import ConfigLabel from '../ConfigLabel';

type UrlTargetType = 'page' | 'collection' | 'product';
type ProductTargetType = 'direct' | 'filters';

type UrlPickerProps = {
  id: string;
  name: string;
  currentValue: string;
  onValueChange: (value: string) => void;
  onOpenStateChange?: (isOpen: boolean) => void;
};

const UrlPicker = ({
  id,
  name,
  currentValue,
  onValueChange,
  onOpenStateChange,
}: UrlPickerProps) => {
  const t = useTranslations('storefront.urlPicker');
  const categoryOptions: Record<string, string> = {
    '': t('allCategories'),
    bread: t('bread'),
    pastry: t('pastry'),
    cake: t('cake'),
  };
  const sortOptions: Record<string, string> = {
    '': t('sortDefault'),
    price_asc: t('priceAsc'),
    price_desc: t('priceDesc'),
    newest: t('newest'),
  };
  const { storefront, currentRelease } = useVendorStorefrontContext();
  const {
    collections,
    isLoading: isLoadingCollections,
    error: collectionsError,
  } = useVendorCollections(true);
  const {
    pages,
    isLoading: isLoadingPages,
    error: pagesError,
  } = useReleaseSummaryPages(currentRelease?.id);

  const [isModalOpen, setIsModalOpen] = useState(false);

  const [productOptions, setProductOptions] = useState<Product[]>([]);
  const [collectionOptions, setCollectionOptions] = useState<Collection[]>([]);
  const [pageOptions, setPageOptions] = useState<PageLayoutSummary[]>([]);

  const [productPage, setProductPage] = useState(1);
  const [productCursor, setProductCursor] = useState('');

  const productsSentinelRef = useRef<HTMLDivElement>(null);

  const [urlType, setUrlType] = useState<UrlTargetType>('page');
  const [selectedPage, setSelectedPage] = useState('/');
  const [selectedCollection, setSelectedCollection] = useState('');

  const [productTargetType, setProductTargetType] =
    useState<ProductTargetType>('direct');
  const [selectedProduct, setSelectedProduct] = useState('');

  const [filterCategory, setFilterCategory] = useState('');
  const [filterMinPrice, setFilterMinPrice] = useState('');
  const [filterMaxPrice, setFilterMaxPrice] = useState('');
  const [filterInStock, setFilterInStock] = useState(false);
  const [filterSort, setFilterSort] = useState('');
  const [isTestingUrl, setIsTestingUrl] = useState(false);
  const [urlTestResult, setUrlTestResult] = useState<{
    ok: boolean;
    label: string;
  } | null>(null);

  const builtUrl = useMemo(() => {
    if (urlType === 'page') return selectedPage;
    if (urlType === 'collection') return selectedCollection;
    if (productTargetType === 'direct') return selectedProduct;

    const params = new URLSearchParams();
    if (filterCategory) params.set('category', filterCategory);
    if (filterMinPrice) params.set('minPrice', filterMinPrice);
    if (filterMaxPrice) params.set('maxPrice', filterMaxPrice);
    if (filterInStock) params.set('inStock', 'true');
    if (filterSort) params.set('sort', filterSort);

    const query = params.toString();
    return query ? `/products?${query}` : '/products';
  }, [
    urlType,
    selectedPage,
    selectedCollection,
    productTargetType,
    selectedProduct,
    filterCategory,
    filterMinPrice,
    filterMaxPrice,
    filterInStock,
    filterSort,
  ]);

  useEffect(() => {
    queueMicrotask(() => setUrlTestResult(null));
  }, [builtUrl]);

  const handleTestUrl = async () => {
    if (!builtUrl || isTestingUrl) return;
    setIsTestingUrl(true);
    setUrlTestResult(null);
    try {
      if (builtUrl.startsWith('/collections/')) {
        const slug = builtUrl.slice('/collections/'.length).split(/[?#]/)[0];
        const res = await testVendorDataSource({
          type: 'collection',
          collectionSlug: slug,
        });
        setUrlTestResult({
          ok: Boolean(res.exists),
          label: res.exists
            ? t('urlMatchesCount', { count: res.matchCount ?? 0 })
            : t('urlNotFound'),
        });
      } else if (
        builtUrl === '/products' ||
        builtUrl.startsWith('/products?')
      ) {
        const qs = builtUrl.includes('?') ? builtUrl.split('?')[1] : '';
        const params = new URLSearchParams(qs);
        const category = params.get('category');
        const minPriceRaw = params.get('minPrice');
        const maxPriceRaw = params.get('maxPrice');
        const sortRaw = params.get('sort');
        const minPrice =
          minPriceRaw !== null && minPriceRaw !== ''
            ? Number(minPriceRaw)
            : undefined;
        const maxPrice =
          maxPriceRaw !== null && maxPriceRaw !== ''
            ? Number(maxPriceRaw)
            : undefined;
        const res = await testVendorDataSource({
          type: 'query',
          ...(category ? { tags: [category] } : {}),
          ...(minPrice !== undefined && !Number.isNaN(minPrice)
            ? { minPrice }
            : {}),
          ...(maxPrice !== undefined && !Number.isNaN(maxPrice)
            ? { maxPrice }
            : {}),
          ...(params.get('inStock') === 'true' ? { inStockOnly: true } : {}),
          ...(sortRaw === 'newest' ||
          sortRaw === 'price_asc' ||
          sortRaw === 'price_desc' ||
          sortRaw === 'popular'
            ? { sort: sortRaw }
            : {}),
        });
        const count = res.matchCount ?? 0;
        setUrlTestResult({
          ok: count > 0,
          label: t('urlMatchesCount', { count }),
        });
      } else if (builtUrl.startsWith('/products/')) {
        const exists = builtUrl in productSelectableOptions;
        setUrlTestResult({
          ok: exists,
          label: exists ? t('urlExists') : t('urlNotFound'),
        });
      } else {
        const exists = builtUrl in pageSelectableOptions;
        setUrlTestResult({
          ok: exists,
          label: exists ? t('urlExists') : t('urlNotFound'),
        });
      }
    } catch {
      setUrlTestResult({ ok: false, label: t('urlTestFailed') });
    } finally {
      setIsTestingUrl(false);
    }
  };

  const openModal = () => {
    setIsModalOpen(true);
    onOpenStateChange?.(true);
  };

  const closeModal = () => {
    setIsModalOpen(false);
    onOpenStateChange?.(false);
  };

  const handleApply = () => {
    onValueChange(builtUrl);
    closeModal();
  };

  const {
    products: fetchedProducts,
    nextCursor,
    hasNextPage,
    fetchedPage: fetchedProductPage,
    isFetching: isFetchingProducts,
    error,
  } = useFetchStorefrontProducts({
    filters: {
      brand: storefront?.brand.domain,
    },
    page: productPage,
    limit: 10,
    cursor: productCursor,
  });

  useEffect(() => {
    if (
      !fetchedProducts.length ||
      isFetchingProducts ||
      fetchedProductPage !== productPage ||
      error
    )
      return;

    queueMicrotask(() => {
      setProductOptions((prev) => {
        const seen = new Set(prev.map((p) => p.id ?? p.slug));
        const next = fetchedProducts.filter((p) => !seen.has(p.id ?? p.slug));
        return next.length ? [...prev, ...next] : prev;
      });
    });
  }, [
    error,
    fetchedProductPage,
    fetchedProducts,
    isFetchingProducts,
    productPage,
  ]);

  const loadProductNextPage = useCallback(() => {
    if (isFetchingProducts || !hasNextPage) return;
    setProductCursor(nextCursor ?? '');
    setProductPage((p) => p + 1);
  }, [hasNextPage, isFetchingProducts, nextCursor]);

  useEffect(() => {
    if (!collections.length || isLoadingCollections || collectionsError) return;

    queueMicrotask(() => {
      setCollectionOptions((prev) => {
        const seen = new Set(prev.map((c) => c.id ?? c.slug));
        const next = collections.filter((c) => !seen.has(c.id ?? c.slug));
        return next.length ? [...prev, ...next] : prev;
      });
    });
  }, [collections, collectionsError, isLoadingCollections]);

  useEffect(() => {
    if (!pages.length || isLoadingPages || pagesError) return;

    queueMicrotask(() => {
      setPageOptions((prev) => {
        const seen = new Set(prev.map((p) => p.id ?? p.slug));
        const next = pages.filter((p) => !seen.has(p.id ?? p.slug));
        return next.length ? [...prev, ...next] : prev;
      });
    });
  }, [isLoadingPages, pages, pagesError]);

  useEffect(() => {
    if (isFetchingProducts || !hasNextPage) return;

    const sentinel = productsSentinelRef.current;
    if (!sentinel) return;

    const observer = new IntersectionObserver(
      (entries) => {
        if (entries[0].isIntersecting) {
          loadProductNextPage();
        }
      },
      { threshold: 0.1 },
    );

    observer.observe(sentinel);
    return () => observer.disconnect();
  }, [hasNextPage, isFetchingProducts, loadProductNextPage]);

  const productSelectableOptions = Object.fromEntries(
    productOptions.map((p) => [`/products/${p.slug}`, p.title]),
  );

  const collectionSelectableOptions = useMemo(
    () =>
      Object.fromEntries(
        collectionOptions.map((c) => [`/collections/${c.slug}`, c.name]),
      ),
    [collectionOptions],
  );

  const pageSelectableOptions = Object.fromEntries(
    // Same addresses as the storefront header: the product list lives at /products whatever
    // its slug, and the product page needs a product (pick it under "product")
    pageOptions
      .filter((p) => p.type !== 'PRODUCT')
      .map((p) => {
        const href =
          p.type === 'HOME'
            ? '/'
            : p.type === 'COLLECTION'
              ? '/products'
              : `/${p.slug.replace(/^\/+/, '')}`;
        return [href, `${p.name} (${href})`];
      }),
  );

  return (
    <>
      <ConfigInput
        id={id}
        name={name}
        inputType='readonly'
        currentValue={currentValue}
        onOpenStateChange={(open) => {
          if (open) openModal();
        }}
      />

      <Modal
        open={isModalOpen}
        onClose={closeModal}
        title={t('title')}
        size='content'
      >
        <div className='flex flex-col gap-4'>
          {/* 1. URL Type */}
          <div className='flex flex-col gap-1.5'>
            <ConfigLabel label={t('urlType')} size='md' />
            <div className='bg-surface-soft grid grid-cols-3 gap-1.5 rounded-lg p-1'>
              {(['page', 'collection', 'product'] as const).map((type) => (
                <button
                  key={type}
                  type='button'
                  onClick={() => setUrlType(type)}
                  className={cn(
                    'rounded-md px-3 py-1.5 text-xs font-medium capitalize transition',
                    urlType === type
                      ? 'bg-surface text-ink shadow-xs'
                      : 'text-ink-muted hover:text-ink',
                  )}
                >
                  {t(`types.${type}`)}
                </button>
              ))}
            </div>
          </div>

          {/* 2. Page Dropdown */}
          {urlType === 'page' && (
            <div className='flex flex-col gap-1.5'>
              <ConfigLabel
                label={t('selectPage')}
                forId={`${id}-page-select`}
                size='md'
              />
              <ConfigInput
                id={`${id}-page-select`}
                name={`${name}.page`}
                inputType='select'
                selectOptions={pageSelectableOptions}
                currentValue={selectedPage}
                onValueChange={(val) => setSelectedPage(String(val))}
              />
            </div>
          )}

          {/* 3. Collection Dropdown */}
          {urlType === 'collection' && (
            <div className='flex flex-col gap-1.5'>
              <ConfigLabel
                label={t('selectCollection')}
                forId={`${id}-collection-select`}
                size='md'
              />
              <ConfigInput
                id={`${id}-collection-select`}
                name={`${name}.collection`}
                inputType='select'
                selectOptions={collectionSelectableOptions}
                currentValue={selectedCollection}
                onValueChange={(val) => setSelectedCollection(String(val))}
              />
            </div>
          )}

          {/* 4. Product Target */}
          {urlType === 'product' && (
            <div className='flex flex-col gap-4'>
              <div className='flex flex-col gap-1.5'>
                <ConfigLabel label={t('productTargetType')} size='md' />
                <div className='bg-surface-soft grid grid-cols-2 gap-1.5 rounded-lg p-1'>
                  {(
                    [
                      { id: 'direct', label: t('direct') },
                      { id: 'filters', label: t('filters') },
                    ] as const
                  ).map((option) => (
                    <button
                      key={option.id}
                      type='button'
                      onClick={() => setProductTargetType(option.id)}
                      className={cn(
                        'rounded-md px-3 py-1.5 text-xs font-medium transition',
                        productTargetType === option.id
                          ? 'bg-surface text-ink shadow-xs'
                          : 'text-ink-muted hover:text-ink',
                      )}
                    >
                      {option.label}
                    </button>
                  ))}
                </div>
              </div>

              {productTargetType === 'direct' ? (
                <div className='flex flex-col gap-1.5'>
                  <ConfigLabel
                    label={t('selectProduct')}
                    forId={`${id}-product-select`}
                    size='md'
                  />
                  <ConfigInput
                    id={`${id}-product-select`}
                    name={`${name}.product`}
                    inputType='select'
                    selectOptions={productSelectableOptions}
                    currentValue={selectedProduct}
                    onValueChange={(val) => setSelectedProduct(String(val))}
                    footer={
                      hasNextPage && (
                        <div
                          ref={productsSentinelRef}
                          className='h-1 w-full'
                          aria-hidden='true'
                        />
                      )
                    }
                  />
                </div>
              ) : (
                <div className='border-line bg-highlight-soft/60 grid grid-cols-2 gap-3 rounded-lg border p-3'>
                  <div className='col-span-2 flex flex-col gap-1'>
                    <ConfigLabel
                      label={t('category')}
                      forId={`${id}-filter-category`}
                      size='md'
                    />
                    <ConfigInput
                      id={`${id}-filter-category`}
                      name={`${name}.filterCategory`}
                      inputType='select'
                      selectOptions={categoryOptions}
                      currentValue={filterCategory}
                      onValueChange={(val) => setFilterCategory(String(val))}
                    />
                  </div>

                  <div className='flex flex-col gap-1'>
                    <ConfigLabel
                      label={t('minPrice')}
                      forId={`${id}-filter-min-price`}
                      size='md'
                    />
                    <ConfigInput
                      id={`${id}-filter-min-price`}
                      name={`${name}.filterMinPrice`}
                      inputType='number'
                      min={0}
                      step={1_000}
                      suffix='VND'
                      currentValue={Number(filterMinPrice) || 0}
                      onValueChange={(val) =>
                        setFilterMinPrice(val > 0 ? String(val) : '')
                      }
                    />
                  </div>

                  <div className='flex flex-col gap-1'>
                    <ConfigLabel
                      label={t('maxPrice')}
                      forId={`${id}-filter-max-price`}
                      size='md'
                    />
                    <ConfigInput
                      id={`${id}-filter-max-price`}
                      name={`${name}.filterMaxPrice`}
                      inputType='number'
                      min={0}
                      step={1_000}
                      currentValue={Number(filterMaxPrice) || 0}
                      suffix='VND'
                      onValueChange={(val) =>
                        setFilterMaxPrice(val > 0 ? String(val) : '')
                      }
                    />
                  </div>

                  <div className='flex flex-col gap-1'>
                    <ConfigLabel
                      label={t('sortBy')}
                      forId={`${id}-filter-sort`}
                      size='md'
                    />
                    <ConfigInput
                      id={`${id}-filter-sort`}
                      name={`${name}.filterSort`}
                      inputType='select'
                      selectOptions={sortOptions}
                      currentValue={filterSort}
                      onValueChange={(val) => setFilterSort(String(val))}
                    />
                  </div>

                  <label className='text-ink-muted flex items-center gap-2 self-end pb-1.5 text-xs'>
                    <input
                      type='checkbox'
                      checked={filterInStock}
                      onChange={(e) => setFilterInStock(e.target.checked)}
                    />
                    {t('inStockOnly')}
                  </label>
                </div>
              )}
            </div>
          )}

          {/* Resulting URL Preview */}
          <div className='border-line bg-highlight-soft flex flex-col gap-1.5 rounded-md border px-3 py-2'>
            <div className='flex items-center justify-between gap-2'>
              <span className='text-ink-muted text-[11px] font-medium'>
                {t('generatedUrl')}
              </span>
              <button
                type='button'
                disabled={!builtUrl || isTestingUrl}
                onClick={() => void handleTestUrl()}
                className='border-line bg-surface text-ink hover:bg-surface-soft rounded border px-2 py-0.5 text-[11px] font-medium transition disabled:pointer-events-none disabled:opacity-50'
              >
                {isTestingUrl ? t('testingUrl') : t('testUrl')}
              </button>
            </div>
            <code className='text-ink text-xs break-all'>{builtUrl}</code>
            {urlTestResult && (
              <span
                className={cn(
                  'text-[11px] font-medium',
                  urlTestResult.ok ? 'text-emerald-700' : 'text-red-600',
                )}
              >
                {urlTestResult.label}
              </span>
            )}
          </div>

          {/* Actions */}
          <div className='flex justify-end gap-2 pt-1'>
            <button
              type='button'
              onClick={closeModal}
              className='border-line bg-surface text-ink-muted hover:bg-highlight-soft rounded-md border px-3 py-1.5 text-xs font-medium transition'
            >
              {t('cancel')}
            </button>
            <button
              type='button'
              onClick={handleApply}
              className='bg-ink hover:bg-ink-muted rounded-md px-3 py-1.5 text-xs font-medium text-white transition'
            >
              {t('apply')}
            </button>
          </div>
        </div>
      </Modal>
    </>
  );
};

export default UrlPicker;
