import Link from 'next/link';
import { useTranslations } from 'next-intl';
import { useRouter } from 'next/router';
import { useEffect, useRef, useState } from 'react';

import AppLayout from '@/components/layout/AppLayout';
import CartFlight, { startCartFlight, type Flight } from '@/components/orders/CartFlight';
import { ShopEmpty } from '@/components/orders/kienShop';
import Badge from '@/components/ui/Badge';
import Breadcrumb from '@/components/ui/Breadcrumb';
import Button, { ButtonLink } from '@/components/ui/Button';
import Container from '@/components/ui/Container';
import CoverImage from '@/components/ui/CoverImage';
import Icon from '@/components/ui/Icon';
import { ErrorState } from '@/components/ui/ErrorState';
import PageTitle from '@/components/ui/PageTitle';
import QuantityStepper from '@/components/ui/QuantityStepper';
import { useApiData } from '@/hooks/useApiData';
import { addToCart, selectOnly, useCart } from '@/hooks/useCart';
import { readString } from '@/hooks/useUrlFilters';
import { ApiError } from '@/lib/api';
import { cn } from '@/lib/cn';
import { getProductBySlug } from '@/services/products';
import { useFormat } from '@/utils/format';
import { productImageUrl, productStock, toCartItem } from '@/utils/shop';

function ProductDetailSkeleton() {
  return (
    <div aria-hidden className='mt-6 grid gap-6 md:grid-cols-2 md:gap-10 lg:gap-14'>
      <div className='aspect-square w-full animate-pulse rounded-card bg-media' />
      <div className='flex flex-col gap-4 rounded-card bg-card px-7 py-7 shadow-rest'>
        <div className='h-4 w-1/3 animate-pulse rounded-full bg-surface-soft' />
        <div className='h-10 w-3/4 animate-pulse rounded-full bg-surface-soft' />
        <div className='h-8 w-1/3 animate-pulse rounded-full bg-surface-soft' />
        <div className='mt-4 h-14 w-full animate-pulse rounded-full bg-surface-soft' />
      </div>
    </div>
  );
}

export default function ProductDetailPage() {
  const t = useTranslations('shop.productDetail');
  const { formatMoney } = useFormat();
  const router = useRouter();
  const slug = readString(router.query.slug);
  const { data: product, isLoading, error, reload } = useApiData(
    // Không tìm thấy thì trả null thay vì báo lỗi, để hiện trạng thái "không có sản phẩm".
    () =>
      getProductBySlug(slug!)
        .then((response) => response.data)
        .catch((requestError) => {
          if (requestError instanceof ApiError && requestError.status === 404) return null;
          throw requestError;
        }),
    slug ?? '',
    Boolean(slug),
  );
  const { items } = useCart();
  const [quantity, setQuantity] = useState(1);
  const [added, setAdded] = useState(false);
  const addButtonRef = useRef<HTMLButtonElement>(null);
  const [flight, setFlight] = useState<Flight | null>(null);

  // Badge "Đã thêm" nổi trên nút "Thêm vào giỏ" thoáng qua rồi ẩn
  useEffect(() => {
    if (!added) return;
    const timer = window.setTimeout(() => setAdded(false), 1200);
    return () => window.clearTimeout(timer);
  }, [added]);

  const stock = product ? productStock(product) : 0;
  const inCart = product ? (items.find((item) => item.productId === product.id)?.quantity ?? 0) : 0;
  // Không cho bỏ vào giỏ nhiều hơn số còn lại sau khi trừ phần đã có trong giỏ.
  const canAdd = Math.max(stock - inCart, 0);

  function add(goToCart: boolean) {
    if (!product || canAdd === 0) return;

    addToCart(toCartItem(product, Math.min(quantity, canAdd)));
    setQuantity(1);

    if (goToCart) {
      // Mua ngay: giỏ chỉ chọn sẵn món này, các món khác vẫn còn trong giỏ
      selectOnly([product.id]);
      void router.push('/cart');
    } else {
      setAdded(true);
      // Kiến vác món bay vào icon giỏ (lần đầu mỗi phiên), các lần sau chỉ số trên giỏ nảy
      setFlight(startCartFlight(addButtonRef.current, Date.now()));
    }
  }

  return (
    <>
      <PageTitle
        title={product?.title ?? t('title')}
        description={product?.description ?? t('metaDescription')}
      />

      <Container size='content' className='pt-6 pb-20'>
        <Breadcrumb
          className='-ml-2'
          items={[
            { label: t('breadcrumb'), href: '/products' },
            { label: product?.title ?? t('title') },
          ]}
        />

        {!slug || isLoading ? (
          <ProductDetailSkeleton />
        ) : error ? (
          <div className='mt-8'>
            <ErrorState title={t('loadError')} message={error} onRetry={reload} />
          </div>
        ) : !product ? (
          <ShopEmpty
            className='mt-8'
            title={t('notFound.title')}
            description={t('notFound.description')}
            kien={{ pose: 'scratch', prop: 'magnifier', expression: 'surprised' }}
            action={<ButtonLink href='/products'>{t('notFound.action')}</ButtonLink>}
          />
        ) : (
          <div className='mt-6 grid items-start gap-6 md:grid-cols-2 md:gap-x-10 md:gap-y-8 lg:gap-x-14'>
            <div className='overflow-hidden rounded-card bg-card shadow-rest md:col-start-1 md:row-start-1'>
              <CoverImage
                src={productImageUrl(product)}
                alt={t('imageAlt', { title: product.title })}
                sizes='(min-width: 768px) 45vw, 100vw'
                iconSize='lg'
                className={cn('aspect-square w-full', stock <= 0 && 'opacity-80')}
              />
            </div>

            {/* Khối mua: dính bên phải khi cuộn (desktop) */}
            <div className='flex flex-col gap-5 rounded-card bg-card px-5 py-6 shadow-rest sm:px-7 sm:py-7 md:sticky md:top-28 md:col-start-2 md:row-span-2 md:row-start-1'>
              <div className='flex flex-col gap-2.5'>
                {product.brand && (
                  <div className='flex flex-wrap items-center gap-x-3 gap-y-1'>
                    <p className='flex items-center gap-1.5 text-body-sm font-medium text-ink-muted'>
                      <Icon name='store' className='size-4' />
                      {product.brand.name}
                    </p>
                    {product.brand.storefrontDomain && (
                      <Link
                        href={`/store/${encodeURIComponent(product.brand.storefrontDomain)}`}
                        className='inline-flex items-center gap-0.5 rounded-full text-body-sm font-semibold text-rose-700 hover:underline focus-visible:ring-2 focus-visible:ring-accent focus-visible:outline-none'
                      >
                        {t('visitStorefront')}
                        <Icon name='chevron-right' className='size-4' />
                      </Link>
                    )}
                  </div>
                )}
                <h1 className='font-heading text-h2 font-semibold text-primary-deep'>{product.title}</h1>
                <p className='flex flex-wrap items-baseline gap-x-1.5'>
                  <span className='text-h3 font-bold text-primary-strong'>
                    {formatMoney(product.unitPrice, product.currency)}
                  </span>
                  <span className='text-body text-ink-muted'>/ {product.unit}</span>
                </p>
                <span>
                  {stock > 0 ? (
                    <Badge casing='sentence' tone='success'>{t('inStock', { stock, unit: product.unit })}</Badge>
                  ) : (
                    <Badge casing='sentence' tone='neutral'>{t('soldOut')}</Badge>
                  )}
                </span>
              </div>

              {stock > 0 && (
                <div className='flex flex-col gap-3 border-t border-line pt-5'>
                  <div className='grid grid-cols-1 items-center gap-3 lg:grid-cols-2'>
                    <QuantityStepper
                      className='justify-self-start lg:col-span-2'
                      label={product.title}
                      value={Math.min(quantity, Math.max(canAdd, 1))}
                      max={Math.max(canAdd, 1)}
                      disabled={canAdd === 0}
                      onChange={(value) => {
                        setQuantity(value);
                        setAdded(false);
                      }}
                    />
                    {/* Badge đặt tuyệt đối trên góc nút nên không đẩy phần tử nào */}
                    <span className='relative flex'>
                      <Button
                        ref={addButtonRef}
                        size='lg'
                        variant='outline'
                        block
                        disabled={canAdd === 0}
                        onClick={() => add(false)}
                      >
                        <Icon name='cart' className='size-5' />
                        {t('addToCart')}
                      </Button>
                      {added && (
                        <span aria-hidden className='pointer-events-none absolute -top-3 right-3 rounded-full shadow-soft'>
                          <Badge casing='sentence' tone='success'>
                            <Icon name='check' className='mr-1 size-3' />
                            {t('added')}
                          </Badge>
                        </span>
                      )}
                    </span>
                    <span role='status' className='sr-only'>
                      {added ? t('addedStatus') : ''}
                    </span>
                    <Button
                      size='lg'
                      block
                      disabled={canAdd === 0}
                      onClick={() => add(true)}
                    >
                      {t('buyNow')}
                    </Button>
                  </div>
                  {inCart > 0 && (
                    <p className='text-body-sm text-ink-muted'>
                      {canAdd === 0
                        ? t('allInCart', { count: inCart, unit: product.unit })
                        : t('inCart', { count: inCart, unit: product.unit })}
                    </p>
                  )}
                </div>
              )}
            </div>

            {(product.description || product.notes.length > 0 || product.tags.length > 0) && (
              <div className='flex flex-col gap-5 md:col-start-1'>
                {product.description && (
                  <p className='text-body whitespace-pre-line text-ink'>
                    {product.description}
                  </p>
                )}

                {product.notes.length > 0 && (
                  <div className='rounded-card bg-highlight-soft px-6 py-5'>
                    <h2 className='flex items-center gap-2 text-body-sm font-semibold text-primary-deep'>
                      <Icon name='info' className='size-4' />
                      {t('notes')}
                    </h2>
                    <ul className='mt-2 flex list-disc flex-col gap-1 pl-5 text-body-sm text-ink'>
                      {product.notes.map((note) => (
                        <li key={note.id}>{note.content}</li>
                      ))}
                    </ul>
                  </div>
                )}

                {product.tags.length > 0 && (
                  <ul className='flex flex-wrap gap-2' aria-label={t('tags')}>
                    {product.tags.map((tag) => (
                      <li key={tag.id}>
                        <Badge casing='sentence' tone='light' className='border border-line'>#{tag.name}</Badge>
                      </li>
                    ))}
                  </ul>
                )}
              </div>
            )}
          </div>
        )}
      </Container>
      <CartFlight flight={flight} onDone={() => setFlight(null)} />
    </>
  );
}

ProductDetailPage.getLayout = function getLayout(page: React.ReactElement) {
  return <AppLayout>{page}</AppLayout>;
};
