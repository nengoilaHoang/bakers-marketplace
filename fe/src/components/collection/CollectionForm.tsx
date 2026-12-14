import { useTranslations } from 'next-intl';
import { useState, type FormEvent } from 'react';

import Button, { ButtonLink } from '@/components/ui/Button';
import Checkbox from '@/components/ui/Checkbox';
import Field from '@/components/ui/Field';
import Input, { Textarea } from '@/components/ui/Input';
import ApiErrorAlert from '@/components/dashboard/ApiErrorAlert';
import Panel from '@/components/dashboard/Panel';
import type { CollectionInput } from '@/types/collection';
import { toSlug } from '@/utils/slug';

export type CollectionFormValues = {
  name: string;
  slug: string;
  description: string;
  isActive: boolean;
};

export const EMPTY_COLLECTION_FORM: CollectionFormValues = {
  name: '',
  slug: '',
  description: '',
  isActive: true,
};

export function toCollectionInput(values: CollectionFormValues): CollectionInput {
  return {
    name: values.name,
    slug: values.slug,
    description: values.description || null,
    isActive: values.isActive,
  };
}

type CollectionFormProps = Readonly<{
  initialValues: CollectionFormValues;
  submitLabel: string;
  cancelHref: string;
  saving: boolean;
  error: unknown;
  // Khi tạo mới, slug tự điền theo tên cho tới khi người dùng tự sửa slug (trang sửa thì không, để link cũ còn đúng).
  autoSlug?: boolean;
  onSubmit: (values: CollectionFormValues) => void;
}>;

// Form tạo / sửa bộ sưu tập sản phẩm.
export default function CollectionForm({
  initialValues,
  submitLabel,
  cancelHref,
  saving,
  error,
  autoSlug = false,
  onSubmit,
}: CollectionFormProps) {
  const t = useTranslations('vendor.collections.form');
  const tc = useTranslations('common');
  const [values, setValues] = useState(initialValues);
  const [slugEdited, setSlugEdited] = useState(!autoSlug);

  function update<K extends keyof CollectionFormValues>(key: K, value: CollectionFormValues[K]) {
    setValues((current) => ({ ...current, [key]: value }));
  }

  function updateName(name: string) {
    setValues((current) => ({ ...current, name, ...(slugEdited ? {} : { slug: toSlug(name) }) }));
  }

  function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    onSubmit(values);
  }

  return (
    <form onSubmit={handleSubmit} className='flex flex-col gap-6'>
      <Panel title={t('title')}>
        <div className='flex flex-col gap-5'>
          <Field label={t('name')} htmlFor='collection-name' required>
            <Input
              id='collection-name'
              required
              value={values.name}
              onChange={(event) => updateName(event.target.value)}
              placeholder={t('namePlaceholder')}
            />
          </Field>
          <Field
            label={t('slug')}
            htmlFor='collection-slug'
            required
            hint={t('slugHint')}
          >
            <Input
              id='collection-slug'
              required
              value={values.slug}
              onChange={(event) => {
                setSlugEdited(true);
                update('slug', event.target.value);
              }}
              placeholder={t('slugPlaceholder')}
            />
          </Field>
          <Field label={t('description')} htmlFor='collection-description'>
            <Textarea
              id='collection-description'
              rows={3}
              value={values.description}
              onChange={(event) => update('description', event.target.value)}
            />
          </Field>
          <Checkbox
            label={t('active')}
            checked={values.isActive}
            onChange={(event) => update('isActive', event.target.checked)}
          />
        </div>
      </Panel>

      {error != null && <ApiErrorAlert error={error} />}

      <div className='flex flex-wrap gap-3'>
        <Button type='submit' disabled={saving}>
          {saving ? tc('states.saving') : submitLabel}
        </Button>
        <ButtonLink href={cancelHref} variant='outline'>
          {tc('actions.cancel')}
        </ButtonLink>
      </div>
    </form>
  );
}
