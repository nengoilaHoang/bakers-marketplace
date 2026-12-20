import { useRouter } from 'next/router';
import { useTranslations } from 'next-intl';
import { useEffect, useState } from 'react';

import VendorLayout from '@/components/layout/VendorLayout';
import VendorScope from '@/components/layout/VendorScope';
import ProductTable from '@/components/product/ProductTable';
import Badge from '@/components/ui/Badge';
import { ButtonLink } from '@/components/ui/Button';
import EmptyState from '@/components/ui/EmptyState';
import { ErrorState } from '@/components/ui/ErrorState';
import Icon from '@/components/ui/Icon';
import Panel, { PanelSkeleton } from '@/components/dashboard/Panel';
import DashboardPage from '@/components/dashboard/DashboardPage';
import type { NextPageWithLayout } from '@/pages/_app';
import { collectionApi } from '@/services/collections';
import type { Collection } from '@/types/collection';
import { useFormat } from '@/utils/format';

const CollectionDetailPage: NextPageWithLayout = () => {
  const t = useTranslations('vendor.collections');
  const { formatDate } = useFormat();
  const router = useRouter();
  const id = typeof router.query.id === 'string' ? router.query.id : undefined;

  const [collection, setCollection] = useState<Collection | null>(null);
  const [loadError, setLoadError] = useState<string | null>(null);
  const [attempt, setAttempt] = useState(0);

  useEffect(() => {
    if (!id) return;
    let ignore = false;

    collectionApi
      .getById(id)
      .then(({ data }) => {
        if (ignore) return;
        setCollection(data);
        setLoadError(null);
      })
      .catch((requestError) => {
        if (!ignore) setLoadError((requestError as Error).message);
      });

    return () => {
      ignore = true;
    };
  }, [id, attempt]);

  const breadcrumb = [
    { label: t('breadcrumb'), href: '/vendors/collections' },
    { label: collection?.name ?? t('detailBreadcrumb') },
  ];

  if (loadError) {
    return (
      <DashboardPage title={t('breadcrumb')} breadcrumb={breadcrumb}>
        <ErrorState
          title={t('loadErrorTitle')}
          message={loadError}
          onRetry={() => setAttempt((current) => current + 1)}
        />
      </DashboardPage>
    );
  }

  if (!collection) {
    return (
      <DashboardPage title={t('breadcrumb')} breadcrumb={breadcrumb}>
        <PanelSkeleton className='h-32' />
        <PanelSkeleton className='h-64' />
      </DashboardPage>
    );
  }

  const products = collection.products ?? [];

  return (
    <DashboardPage
      title={collection.name}
      heading={
        <span className='flex flex-wrap items-center gap-3'>
          {collection.name}
          <Badge tone={collection.isActive ? 'success' : 'neutral'}>
            {collection.isActive ? t('active') : t('inactive')}
          </Badge>
        </span>
      }
      description={collection.description || undefined}
      breadcrumb={breadcrumb}
      actions={
        <ButtonLink
          href={`/vendors/collections/${collection.id}/edit`}
          size='sm'
        >
          <Icon name='edit' className='size-4' />
          {t('edit.title')}
        </ButtonLink>
      }
    >
      <Panel>
        {/* Điện thoại: slug một dòng riêng, hai ô còn lại chia đôi */}
        <dl className='grid grid-cols-2 gap-4 text-body-sm sm:grid-cols-3'>
          <div className='col-span-2 sm:col-span-1'>
            <dt className='text-ink-muted'>{t('detail.slug')}</dt>
            <dd className='text-ink'>{collection.slug}</dd>
          </div>
          <div>
            <dt className='text-ink-muted'>{t('detail.productCount')}</dt>
            <dd className='text-ink'>{products.length}</dd>
          </div>
          <div>
            <dt className='text-ink-muted'>{t('detail.createdAt')}</dt>
            <dd className='text-ink'>
              {formatDate(collection.createdAt) ?? '—'}
            </dd>
          </div>
        </dl>
      </Panel>

      <section className='flex flex-col gap-4'>
        <h2 className='text-h4 font-semibold text-ink'>
          {t('detail.products', { count: products.length })}
        </h2>
        {products.length === 0 ? (
          <EmptyState
            icon='cart'
            title={t('detail.empty.title')}
            description={t('detail.empty.description')}
            action={
              <ButtonLink href='/vendors/products' variant='outline'>
                {t('detail.empty.action')}
              </ButtonLink>
            }
          />
        ) : (
          <ProductTable products={products} />
        )}
      </section>
    </DashboardPage>
  );
};

CollectionDetailPage.getLayout = function getLayout(page: React.ReactElement) {
  return (
    <VendorScope>
      <VendorLayout>{page}</VendorLayout>
    </VendorScope>
  );
};

export default CollectionDetailPage;
