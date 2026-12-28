import { useTranslations } from 'next-intl';
import { useRouter } from 'next/router';
import { useEffect, useState } from 'react';

import AppLayout from '@/components/layout/AppLayout';
import { KIEN_BASKET, ShopEmpty } from '@/components/orders/kienShop';
import ShopCard, { ShopCardSkeleton } from '@/components/shop/ShopCard';
import Button from '@/components/ui/Button';
import Container from '@/components/ui/Container';
import { ErrorState } from '@/components/ui/ErrorState';
import PageTitle from '@/components/ui/PageTitle';
import SearchBar from '@/components/ui/SearchBar';
import { useApiData } from '@/hooks/useApiData';
import { getShops } from '@/services/shops';

const GRID_CLASSES = 'grid grid-cols-1 gap-4 sm:grid-cols-2 sm:gap-5 lg:grid-cols-3 lg:gap-6 xl:grid-cols-4';
// Gõ xong một nhịp mới tìm, để không gọi API sau từng chữ.
const SEARCH_DELAY_MS = 300;

// Trang Cửa hàng: danh sách các tiệm trên sàn, tìm theo tên tiệm. Từ khoá nằm trên URL (?q=)
// để tải lại hay gửi link vẫn giữ kết quả. Khi không tìm, mục "Cửa hàng mới mở" (tiệm mở trong
// 45 ngày gần đây, mới nhất trước) đứng trên danh sách đầy đủ.
export default function ShopsPage() {
  const t = useTranslations('shop.shops');
  const router = useRouter();
  const query = router.isReady && typeof router.query.q === 'string' ? router.query.q.trim() : '';
  const [text, setText] = useState<string | null>(null);
  const shownText = text ?? query;

  const { data: shops, error, reload } = useApiData(
    (signal) => getShops(query, signal),
    `shops:${query}`,
    router.isReady,
  );
  const newShops =
    !query && shops
      ? shops
          .filter((shop) => shop.isNew)
          .sort((a, b) => (b.openedAt ?? '').localeCompare(a.openedAt ?? ''))
      : [];

  // Đẩy từ khoá đang gõ lên URL sau một nhịp ngắn; URL đổi thì danh sách tải lại.
  useEffect(() => {
    if (text === null) return;
    const next = text.trim();
    if (next === query) return;
    const timer = window.setTimeout(() => {
      void router.replace(
        { pathname: router.pathname, query: next ? { q: next } : {} },
        undefined,
        { shallow: true, scroll: false },
      );
    }, SEARCH_DELAY_MS);
    return () => window.clearTimeout(timer);
  }, [text, query, router]);

  function search(value: string) {
    setText(value);
    void router.replace(
      { pathname: router.pathname, query: value ? { q: value } : {} },
      undefined,
      { shallow: true, scroll: false },
    );
  }

  return (
    <>
      <PageTitle title={t('title')} description={t('metaDescription')} />

      <Container className='pt-10 pb-20 sm:pt-14'>
        <header className='flex flex-col gap-5 border-b border-line pb-6 sm:pb-8 lg:flex-row lg:items-end lg:justify-between'>
          <div className='flex flex-col gap-2'>
            <h1 className='font-heading text-h1 font-semibold text-primary-deep'>{t('title')}</h1>
            <p className='max-w-2xl text-body text-ink-muted'>{t('intro')}</p>
          </div>
          <SearchBar
            id='shop-search'
            variant='pill'
            placeholder={t('searchPlaceholder')}
            value={shownText}
            onChange={(event) => setText(event.target.value)}
            onSearch={search}
            formClassName='w-full lg:w-80 lg:shrink-0'
          />
        </header>

        <div className='mt-8 sm:mt-10' aria-live='polite'>
          {error ? (
            <ErrorState title={t('loadError')} message={error} onRetry={reload} />
          ) : !shops ? (
            <ul aria-label={t('loading')} className={GRID_CLASSES}>
              {Array.from({ length: 8 }, (_, index) => (
                <li key={index}>
                  <ShopCardSkeleton />
                </li>
              ))}
            </ul>
          ) : shops.length === 0 ? (
            query ? (
              <ShopEmpty
                title={t('noResults.title', { query })}
                description={t('noResults.description')}
                kien={{ holding: KIEN_BASKET, expression: 'surprised' }}
                action={
                  <Button variant='outline' onClick={() => search('')}>
                    {t('noResults.action')}
                  </Button>
                }
              />
            ) : (
              <ShopEmpty
                title={t('empty.title')}
                description={t('empty.description')}
                kien={{ holding: KIEN_BASKET, expression: 'surprised' }}
              />
            )
          ) : (
            <>
              {newShops.length > 0 && (
                <section aria-labelledby='new-shops-heading' className='mb-12 sm:mb-14'>
                  <div className='mb-5 flex flex-col gap-1'>
                    <h2 id='new-shops-heading' className='font-heading text-h3 font-semibold text-primary-deep'>
                      {t('newSection.title')}
                    </h2>
                    <p className='text-body-sm text-ink-muted'>{t('newSection.description')}</p>
                  </div>
                  <ul className={GRID_CLASSES}>
                    {newShops.map((shop) => (
                      <li key={shop.id}>
                        <ShopCard className='h-full' shop={shop} showOpenedAt />
                      </li>
                    ))}
                  </ul>
                </section>
              )}
              {newShops.length > 0 && (
                <h2 className='mb-5 font-heading text-h3 font-semibold text-primary-deep'>{t('allSection')}</h2>
              )}
              {query && (
                <p className='mb-5 text-body-sm text-ink-muted'>
                  {t('resultCount', { count: shops.length, query })}
                </p>
              )}
              <ul className={GRID_CLASSES}>
                {shops.map((shop) => (
                  <li key={shop.id}>
                    <ShopCard className='h-full' shop={shop} />
                  </li>
                ))}
              </ul>
            </>
          )}
        </div>
      </Container>
    </>
  );
}

ShopsPage.getLayout = function getLayout(page: React.ReactElement) {
  return <AppLayout>{page}</AppLayout>;
};
