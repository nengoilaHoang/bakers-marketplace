import { useTranslations } from 'next-intl';
import Link from 'next/link';
import { useRouter } from 'next/router';
import {
  useCallback,
  useEffect,
  useState,
  type FormEvent,
  type ReactNode,
} from 'react';

import VendorLayout from '@/components/layout/VendorLayout';
import VendorScope from '@/components/layout/VendorScope';
import StockStatusBadge from '@/components/stock/StockStatusBadge';
import Alert from '@/components/ui/Alert';
import Button, { ButtonLink } from '@/components/ui/Button';
import { ErrorState } from '@/components/ui/ErrorState';
import Icon from '@/components/ui/Icon';
import IconButton from '@/components/ui/IconButton';
import Input from '@/components/ui/Input';
import Select from '@/components/ui/Select';
import Panel, { PanelSkeleton } from '@/components/dashboard/Panel';
import RemovableTag from '@/components/vendor/RemovableTag';
import DashboardPage from '@/components/dashboard/DashboardPage';
import type { NextPageWithLayout } from '@/pages/_app';
import { collectionApi, type Collection } from '@/services/collections';
import { productApi, type Product } from '@/services/products';
import { useFormat } from '@/utils/format';
import { getStockStatus } from '@/utils/stockStatus';

function InfoRow({ label, children }: { label: string; children: ReactNode }) {
  return (
    // Điện thoại: nhãn và giá trị cùng một dòng (1/3 – 2/3) cho gọn
    <div className='grid grid-cols-3 gap-3 border-b border-line py-3 last:border-b-0 sm:grid-cols-4 sm:gap-4'>
      <dt className='text-body-sm text-ink-muted'>{label}</dt>
      <dd className='col-span-2 text-body-sm wrap-break-word text-ink sm:col-span-3'>{children}</dd>
    </div>
  );
}

const ProductDetailPage: NextPageWithLayout = () => {
  const t = useTranslations('vendor.products');
  const tc = useTranslations('common');
  const { formatDate, formatMoney } = useFormat();
  const router = useRouter();
  const id = typeof router.query.id === 'string' ? router.query.id : undefined;
  // Từ trang tạo sản phẩm: số bộ sưu tập chưa gắn được.
  const collectionsFailed = Number(router.query.collectionsFailed) || 0;

  const [product, setProduct] = useState<Product | null>(null);
  const [collections, setCollections] = useState<Collection[]>([]);
  const [loadError, setLoadError] = useState<string | null>(null);
  const [actionError, setActionError] = useState<string | null>(null);
  const [isBusy, setIsBusy] = useState(false);

  const [tagName, setTagName] = useState('');
  const [noteContent, setNoteContent] = useState('');
  const [collectionId, setCollectionId] = useState('');

  const load = useCallback(async () => {
    if (!id) return;

    try {
      const [productResponse, collectionsResponse] = await Promise.all([
        productApi.getById(id),
        collectionApi.getAll(),
      ]);
      setProduct(productResponse.data);
      setCollections(collectionsResponse.data);
      setLoadError(null);
    } catch (error) {
      setLoadError((error as Error).message);
    }
  }, [id]);

  useEffect(() => {
    const timer = window.setTimeout(() => void load(), 0);
    return () => window.clearTimeout(timer);
  }, [load]);

  // Chạy một thao tác (thêm/xoá tag, ghi chú, bộ sưu tập) rồi tải lại sản phẩm.
  async function run(action: () => Promise<unknown>) {
    setIsBusy(true);
    setActionError(null);

    try {
      await action();
      await load();
    } catch (error) {
      setActionError((error as Error).message);
    } finally {
      setIsBusy(false);
    }
  }

  const breadcrumb = [
    { label: t('breadcrumb'), href: '/vendors/products' },
    { label: product?.title ?? t('detailBreadcrumb') },
  ];

  if (loadError) {
    return (
      <DashboardPage title={t('breadcrumb')} breadcrumb={breadcrumb}>
        <ErrorState
          title={t('list.loadError')}
          message={loadError}
          onRetry={() => void load()}
        />
      </DashboardPage>
    );
  }

  if (!product) {
    return (
      <DashboardPage title={t('breadcrumb')} breadcrumb={breadcrumb}>
        <div className='grid gap-6 lg:grid-cols-[minmax(0,1fr)_22rem]'>
          <PanelSkeleton className='h-96' />
          <PanelSkeleton className='h-64' />
        </div>
      </DashboardPage>
    );
  }

  const stock = product.stock?.stock ?? 0;
  const status = getStockStatus(stock, product.stock?.alerts ?? []);
  const assignedIds = new Set(
    product.collections.map((collection) => collection.id),
  );
  const availableCollections = collections.filter(
    (collection) => !assignedIds.has(collection.id),
  );

  function handleAddTag(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!product || !tagName.trim()) return;
    void run(async () => {
      await productApi.addTag(product.id, tagName.trim());
      setTagName('');
    });
  }

  function handleAddNote(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!product || !noteContent.trim()) return;
    void run(async () => {
      await productApi.addNote(product.id, noteContent.trim());
      setNoteContent('');
    });
  }

  function handleAssignCollection(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!product || !collectionId) return;
    void run(async () => {
      await productApi.assignToCollection(product.id, collectionId);
      setCollectionId('');
    });
  }

  return (
    <DashboardPage
      title={product.title}
      breadcrumb={breadcrumb}
      description={product.description || undefined}
      actions={
        <ButtonLink href={`/vendors/products/${product.id}/edit`} size='sm'>
          <Icon name='edit' className='size-4' />
          {t('edit.title')}
        </ButtonLink>
      }
    >
      {actionError && <Alert tone='danger'>{actionError}</Alert>}
      {collectionsFailed > 0 && (
        <Alert tone='warning'>
          {t('detail.collectionsFailed', { count: collectionsFailed })}
        </Alert>
      )}

      <div className='grid items-start gap-6 lg:grid-cols-[minmax(0,1fr)_22rem]'>
        {/* Cột chính */}
        <div className='flex flex-col gap-6'>
          <Panel title={t('detail.info')}>
            <dl>
              <InfoRow label={t('detail.price')}>
                {formatMoney(product.unitPrice, product.currency)}
              </InfoRow>
              <InfoRow label={t('detail.cost')}>
                {formatMoney(product.unitCost, product.currency)}
              </InfoRow>
              <InfoRow label={t('detail.unit')}>{product.unit}</InfoRow>
              <InfoRow label={t('detail.slug')}>{product.slug}</InfoRow>
              <InfoRow label={t('detail.expiration')}>
                {formatDate(product.expirationDate) ?? '—'}
              </InfoRow>
              <InfoRow label={t('detail.createdAt')}>
                {formatDate(product.createdAt) ?? '—'}
              </InfoRow>
              <InfoRow label={t('detail.id')}>
                <code className='text-caption break-all text-ink-muted'>
                  {product.id}
                </code>
              </InfoRow>
            </dl>
          </Panel>

          <Panel title={t('detail.notes.title', { count: product.notes.length })}>
            {product.notes.length === 0 ? (
              <p className='text-body-sm text-ink-muted'>
                {t('detail.notes.empty')}
              </p>
            ) : (
              <ul className='flex flex-col'>
                {product.notes.map((note) => (
                  <li
                    key={note.id}
                    className='flex items-start justify-between gap-3 border-b border-line py-3 first:pt-0 last:border-b-0'
                  >
                    <p className='text-body-sm whitespace-pre-line text-ink'>
                      {note.content}
                    </p>
                    <IconButton
                      label={t('detail.notes.remove')}
                      variant='ghost'
                      size='sm'
                      disabled={isBusy}
                      onClick={() =>
                        void run(() =>
                          productApi.removeNote(product.id, note.id),
                        )
                      }
                    >
                      <Icon name='trash' className='size-4 text-danger' />
                    </IconButton>
                  </li>
                ))}
              </ul>
            )}
            <form
              onSubmit={handleAddNote}
              className='mt-4 flex flex-wrap gap-2'
            >
              <div className='min-w-60 flex-1'>
                <Input
                  size='sm'
                  value={noteContent}
                  onChange={(event) => setNoteContent(event.target.value)}
                  placeholder={t('detail.notes.placeholder')}
                  aria-label={t('detail.notes.ariaLabel')}
                />
              </div>
              <Button
                type='submit'
                variant='outline'
                disabled={isBusy || !noteContent.trim()}
              >
                {t('detail.notes.add')}
              </Button>
            </form>
          </Panel>

          <Panel title={t('detail.images.title', { count: product.media.length })}>
            {product.media.length === 0 ? (
              <p className='text-body-sm text-ink-muted'>{t('detail.images.empty')}</p>
            ) : (
              <div className='grid grid-cols-2 gap-3 sm:grid-cols-4'>
                {product.media.map((media) => (
                  <div
                    key={media.id}
                    className='aspect-square overflow-hidden rounded-media border border-line bg-surface'
                  >
                    <img
                      src={media.url}
                      alt={media.displayName || product.title}
                      className='size-full object-cover'
                    />
                  </div>
                ))}
              </div>
            )}
          </Panel>
        </div>

        {/* Cột phụ */}
        <div className='flex flex-col gap-6'>
          <Panel title={t('detail.stock.title')}>
            <div className='flex flex-wrap items-center gap-3'>
              <p>
                <span className='text-h3 font-semibold text-ink'>{stock}</span>{' '}
                <span className='text-body-sm text-ink-muted'>
                  {product.unit}
                </span>
              </p>
              <StockStatusBadge status={status} />
            </div>
            <ButtonLink
              href={`/vendors/stocks/${product.id}`}
              variant='outline'
              size='sm'
              className='mt-4'
            >
              {t('detail.stock.manage')}
              <Icon name='chevron-right' className='size-4' />
            </ButtonLink>
          </Panel>

          <Panel title={t('detail.tags.title', { count: product.tags.length })}>
            {product.tags.length === 0 ? (
              <p className='text-body-sm text-ink-muted'>{t('detail.tags.empty')}</p>
            ) : (
              <div className='flex flex-wrap gap-2'>
                {product.tags.map((tag) => (
                  <RemovableTag
                    key={tag.id}
                    removeLabel={t('detail.tags.remove', { name: tag.name })}
                    disabled={isBusy}
                    onRemove={() =>
                      void run(() => productApi.removeTag(product.id, tag.name))
                    }
                  >
                    {tag.name}
                  </RemovableTag>
                ))}
              </div>
            )}
            <form onSubmit={handleAddTag} className='mt-4 flex gap-2'>
              <div className='min-w-0 flex-1'>
                <Input
                  size='sm'
                  value={tagName}
                  onChange={(event) => setTagName(event.target.value)}
                  placeholder={t('detail.tags.placeholder')}
                  aria-label={t('detail.tags.ariaLabel')}
                />
              </div>
              <Button
                type='submit'
                variant='outline'
                disabled={isBusy || !tagName.trim()}
              >
                {tc('actions.add')}
              </Button>
            </form>
          </Panel>

          <Panel title={t('detail.collections.title', { count: product.collections.length })}>
            {product.collections.length === 0 ? (
              <p className='text-body-sm text-ink-muted'>
                {t('detail.collections.empty')}
              </p>
            ) : (
              <div className='flex flex-wrap gap-2'>
                {product.collections.map((collection) => (
                  <RemovableTag
                    key={collection.id}
                    removeLabel={t('detail.collections.remove', { name: collection.name })}
                    disabled={isBusy}
                    onRemove={() =>
                      void run(() =>
                        productApi.removeFromCollection(
                          product.id,
                          collection.id,
                        ),
                      )
                    }
                  >
                    {collection.name}
                  </RemovableTag>
                ))}
              </div>
            )}
            {collections.length === 0 && (
              <p className='mt-3 text-body-sm text-ink-muted'>
                {t('detail.collections.noneInShop')}{' '}
                <Link href='/vendors/collections/new' className='font-medium text-ink hover:underline'>
                  {t('detail.collections.create')}
                </Link>
              </p>
            )}
            {availableCollections.length > 0 && (
              <form
                onSubmit={handleAssignCollection}
                className='mt-4 flex flex-col gap-2'
              >
                <Select
                  aria-label={t('detail.collections.choose')}
                  value={collectionId}
                  onChange={(event) => setCollectionId(event.target.value)}
                  wrapperClassName='w-full'
                >
                  <option value=''>{t('detail.collections.choose')}</option>
                  {availableCollections.map((collection) => (
                    <option key={collection.id} value={collection.id}>
                      {collection.name}
                    </option>
                  ))}
                </Select>
                <Button
                  type='submit'
                  variant='outline'
                  disabled={isBusy || !collectionId}
                >
                  {t('detail.collections.add')}
                </Button>
              </form>
            )}
          </Panel>
        </div>
      </div>
    </DashboardPage>
  );
};

ProductDetailPage.getLayout = function getLayout(page: React.ReactElement) {
  return (
    <VendorScope>
      <VendorLayout>{page}</VendorLayout>
    </VendorScope>
  );
};

export default ProductDetailPage;
