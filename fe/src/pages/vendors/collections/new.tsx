import { useRouter } from 'next/router';
import { useState } from 'react';
import { useTranslations } from 'next-intl';

import CollectionForm, {
  EMPTY_COLLECTION_FORM,
  toCollectionInput,
  type CollectionFormValues,
} from '@/components/collection/CollectionForm';
import VendorLayout from '@/components/layout/VendorLayout';
import VendorScope from '@/components/layout/VendorScope';
import DashboardPage from '@/components/dashboard/DashboardPage';
import type { NextPageWithLayout } from '@/pages/_app';
import { collectionApi } from '@/services/collections';

const NewCollectionPage: NextPageWithLayout = () => {
  const t = useTranslations('vendor.collections');
  const router = useRouter();
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<unknown>(null);

  async function handleSubmit(values: CollectionFormValues) {
    setSaving(true);
    setError(null);

    try {
      const response = await collectionApi.create(toCollectionInput(values));
      await router.push(`/vendors/collections/${response.data.id}`);
    } catch (createError) {
      setError(createError);
      setSaving(false);
    }
  }

  return (
    <DashboardPage
      title={t('new.title')}
      breadcrumb={[
        { label: t('breadcrumb'), href: '/vendors/collections' },
        { label: t('new.breadcrumb') },
      ]}
      size='narrow'
    >
      <CollectionForm
        autoSlug
        initialValues={EMPTY_COLLECTION_FORM}
        submitLabel={t('new.title')}
        cancelHref='/vendors/collections'
        saving={saving}
        error={error}
        onSubmit={(values) => void handleSubmit(values)}
      />
    </DashboardPage>
  );
};

NewCollectionPage.getLayout = function getLayout(page: React.ReactElement) {
  return (
    <VendorScope>
      <VendorLayout>{page}</VendorLayout>
    </VendorScope>
  );
};

export default NewCollectionPage;
