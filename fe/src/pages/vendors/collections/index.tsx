import { useTranslations } from 'next-intl';
import Link from 'next/link';
import { useEffect, useState } from 'react';

import VendorLayout from '@/components/layout/VendorLayout';
import VendorScope from '@/components/layout/VendorScope';
import Alert from '@/components/ui/Alert';
import Badge from '@/components/ui/Badge';
import Button, { ButtonLink } from '@/components/ui/Button';
import Checkbox from '@/components/ui/Checkbox';
import EmptyState from '@/components/ui/EmptyState';
import { ErrorState } from '@/components/ui/ErrorState';
import Icon from '@/components/ui/Icon';
import IconButton, { IconLink } from '@/components/ui/IconButton';
import Table, { Td, Th } from '@/components/ui/Table';
import { PanelSkeleton } from '@/components/dashboard/Panel';
import DashboardPage from '@/components/dashboard/DashboardPage';
import type { NextPageWithLayout } from '@/pages/_app';
import { collectionApi } from '@/services/collections';
import type { Collection } from '@/types/collection';

const CollectionListPage: NextPageWithLayout = () => {
  const t = useTranslations('vendor.collections');
  const tc = useTranslations('common.actions');
  const [collections, setCollections] = useState<Collection[]>([]);
  const [onlyActive, setOnlyActive] = useState(false);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [attempt, setAttempt] = useState(0);
  const [notice, setNotice] = useState<{
    tone: 'success' | 'danger';
    text: string;
  } | null>(null);

  useEffect(() => {
    let ignore = false;

    async function load() {
      setLoading(true);

      try {
        const response = await collectionApi.getAll(onlyActive);
        if (!ignore) {
          setCollections(response.data);
          setError(null);
        }
      } catch (requestError) {
        if (!ignore) setError((requestError as Error).message);
      } finally {
        if (!ignore) setLoading(false);
      }
    }

    const timer = window.setTimeout(() => void load(), 0);

    return () => {
      ignore = true;
      window.clearTimeout(timer);
    };
  }, [onlyActive, attempt]);

  async function handleDelete(collection: Collection) {
    if (!confirm(t('list.confirmDelete', { name: collection.name }))) return;

    try {
      await collectionApi.remove(collection.id);
      setCollections((current) =>
        current.filter((item) => item.id !== collection.id),
      );
      setNotice({ tone: 'success', text: t('list.deleted', { name: collection.name }) });
    } catch (deleteError) {
      setNotice({ tone: 'danger', text: (deleteError as Error).message });
    }
  }

  return (
    <DashboardPage
      title={t('breadcrumb')}
      description={t('list.description')}
      actions={
        <ButtonLink href='/vendors/collections/new' size='sm'>
          <Icon name='plus' className='size-4' />
          {t('new.title')}
        </ButtonLink>
      }
    >
      <Checkbox
        label={t('list.onlyActive')}
        checked={onlyActive}
        onChange={(event) => setOnlyActive(event.target.checked)}
      />

      {notice && <Alert tone={notice.tone}>{notice.text}</Alert>}

      {loading ? (
        <PanelSkeleton className='h-64' />
      ) : error ? (
        <ErrorState
          title={t('loadErrorTitle')}
          message={error}
          onRetry={() => setAttempt((current) => current + 1)}
        />
      ) : collections.length === 0 ? (
        <EmptyState
          icon='hand-platter'
          title={
            onlyActive
              ? t('list.emptyActive')
              : t('list.empty')
          }
          description={t('list.emptyDescription')}
          action={
            <ButtonLink href='/vendors/collections/new'>
              {t('new.title')}
            </ButtonLink>
          }
        />
      ) : (
        <Table caption={t('list.caption')} stack>
          <thead>
            <tr>
              <Th>{t('list.name')}</Th>
              <Th>{t('list.descriptionColumn')}</Th>
              <Th>{t('list.status')}</Th>
              <Th>
                <span className='sr-only'>{t('list.actions')}</span>
              </Th>
            </tr>
          </thead>
          <tbody>
            {collections.map((collection) => (
              <tr key={collection.id} className='hover:bg-surface-soft/60'>
                <Td>
                  <Link
                    href={`/vendors/collections/${collection.id}`}
                    className='font-medium text-ink hover:underline max-lg:text-body max-lg:font-semibold'
                  >
                    {collection.name}
                  </Link>
                  <p className='text-caption text-ink-muted'>
                    {collection.slug}
                  </p>
                </Td>
                <Td className='text-ink-muted'>
                  {collection.description || '—'}
                </Td>
                <Td label={t('list.status')}>
                  <Badge tone={collection.isActive ? 'success' : 'neutral'}>
                    {collection.isActive ? t('active') : t('inactive')}
                  </Badge>
                </Td>
                <Td align='right'>
                  <div className='flex justify-end gap-1 max-lg:hidden'>
                    <IconLink
                      href={`/vendors/collections/${collection.id}/edit`}
                      label={t('list.edit', { name: collection.name })}
                      variant='ghost'
                      size='sm'
                    >
                      <Icon name='edit' className='size-4' />
                    </IconLink>
                    <IconButton
                      label={t('list.delete', { name: collection.name })}
                      variant='ghost'
                      size='sm'
                      onClick={() => void handleDelete(collection)}
                    >
                      <Icon name='trash' className='size-4 text-danger' />
                    </IconButton>
                  </div>
                  {/* Điện thoại (hàng thành thẻ): hai nút có chữ, chia đôi bề ngang cho dễ bấm */}
                  <div className='grid grid-cols-2 gap-2 pt-1 lg:hidden'>
                    <ButtonLink
                      href={`/vendors/collections/${collection.id}/edit`}
                      variant='outline'
                      aria-label={t('list.edit', { name: collection.name })}
                    >
                      <Icon name='edit' className='size-4' />
                      {tc('edit')}
                    </ButtonLink>
                    <Button
                      variant='danger'
                      aria-label={t('list.delete', { name: collection.name })}
                      onClick={() => void handleDelete(collection)}
                    >
                      <Icon name='trash' className='size-4' />
                      {tc('delete')}
                    </Button>
                  </div>
                </Td>
              </tr>
            ))}
          </tbody>
        </Table>
      )}
    </DashboardPage>
  );
};

CollectionListPage.getLayout = function getLayout(page: React.ReactElement) {
  return (
    <VendorScope>
      <VendorLayout>{page}</VendorLayout>
    </VendorScope>
  );
};

export default CollectionListPage;
