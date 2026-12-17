import { useRouter } from 'next/router';
import { useTranslations } from 'next-intl';
import { useEffect, useState } from 'react';

import VendorLayout from '@/components/layout/VendorLayout';
import VendorScope from '@/components/layout/VendorScope';
import ProductForm, {
  EMPTY_PRODUCT_FORM,
  type ProductFormValues,
} from '@/components/product/ProductForm';
import { ErrorState } from '@/components/ui/ErrorState';
import { PanelSkeleton } from '@/components/dashboard/Panel';
import DashboardPage from '@/components/dashboard/DashboardPage';
import type { NextPageWithLayout } from '@/pages/_app';
import { productApi } from '@/services/products';
import type { Image } from '@/types/files';

const EditProductPage: NextPageWithLayout = () => {
  const t = useTranslations('vendor.products');
  const tc = useTranslations('common');
  const router = useRouter();
  const id = typeof router.query.id === 'string' ? router.query.id : undefined;

  const [initialValues, setInitialValues] = useState<ProductFormValues | null>(
    null,
  );
  const [existingImages, setExistingImages] = useState<Image[]>([]);
  const [title, setTitle] = useState('');
  const [loadError, setLoadError] = useState<string | null>(null);
  const [attempt, setAttempt] = useState(0);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<unknown>(null);

  useEffect(() => {
    if (!id) return;
    let ignore = false;

    productApi
      .getById(id)
      .then(({ data: product }) => {
        if (ignore) return;
        setTitle(product.title);
        setExistingImages(product.media ?? []);
        setInitialValues({
          ...EMPTY_PRODUCT_FORM,
          title: product.title,
          slug: product.slug,
          description: product.description ?? '',
          unitPrice: String(product.unitPrice),
          unitCost: String(product.unitCost),
          unit: product.unit,
          expirationDate: product.expirationDate?.slice(0, 10) ?? '',
          retainImageIds: (product.media ?? []).map((item) => item.id),
        });
        setLoadError(null);
      })
      .catch((requestError) => {
        if (!ignore) setLoadError((requestError as Error).message);
      });

    return () => {
      ignore = true;
    };
  }, [id, attempt]);

  async function handleSubmit(values: ProductFormValues) {
    if (!id) return;

    setSaving(true);
    setError(null);

    try {
      await productApi.update(id, {
        title: values.title,
        description: values.description || null,
        slug: values.slug,
        unitPrice: Number(values.unitPrice),
        unitCost: Number(values.unitCost),
        unit: values.unit,
        expirationDate: values.expirationDate || null,
        retainImageIds: values.retainImageIds,
        ...(values.imageFiles.length > 0 ? { imageFiles: values.imageFiles } : {}),
      });

      await router.push(`/vendors/products/${id}`);
    } catch (updateError) {
      setError(updateError);
      setSaving(false);
    }
  }

  return (
    <DashboardPage
      title={t('edit.title')}
      breadcrumb={[
        { label: t('breadcrumb'), href: '/vendors/products' },
        {
          label: title || t('detailBreadcrumb'),
          href: id ? `/vendors/products/${id}` : undefined,
        },
        { label: tc('actions.edit') },
      ]}
      size='narrow'
    >
      {loadError ? (
        <ErrorState
          title={t('list.loadError')}
          message={loadError}
          onRetry={() => setAttempt((current) => current + 1)}
        />
      ) : !initialValues ? (
        <PanelSkeleton className='h-96' />
      ) : (
        <ProductForm
          initialValues={initialValues}
          existingImages={existingImages}
          brands={null}
          submitLabel={tc('actions.saveChanges')}
          cancelHref={`/vendors/products/${id}`}
          saving={saving}
          error={error}
          onSubmit={(values) => void handleSubmit(values)}
        />
      )}
    </DashboardPage>
  );
};

EditProductPage.getLayout = function getLayout(page: React.ReactElement) {
  return (
    <VendorScope>
      <VendorLayout>{page}</VendorLayout>
    </VendorScope>
  );
};

export default EditProductPage;
