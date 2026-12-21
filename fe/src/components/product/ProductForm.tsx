import { useTranslations } from 'next-intl';
import Link from 'next/link';
import {
  useEffect,
  useRef,
  useState,
  type ChangeEvent,
  type FormEvent,
} from 'react';

import ApiErrorAlert from '@/components/dashboard/ApiErrorAlert';
import Panel from '@/components/dashboard/Panel';
import Button, { ButtonLink } from '@/components/ui/Button';
import Checkbox from '@/components/ui/Checkbox';
import Field from '@/components/ui/Field';
import Icon from '@/components/ui/Icon';
import Input, { MoneyInput, Textarea } from '@/components/ui/Input';
import Select from '@/components/ui/Select';
import type { Collection } from '@/types/collection';
import type { Image } from '@/types/files';
import { blockNonNumericKeys } from '@/utils/numericInput';
import { toSlug } from '@/utils/slug';

export type ProductFormValues = {
  brandId: string;
  title: string;
  slug: string;
  description: string;
  unitPrice: string;
  unitCost: string;
  unit: string;
  expirationDate: string;
  // Chỉ dùng khi tạo mới (showInitialStock); bỏ trống là 0.
  initialStock: string;
  // Chỉ dùng khi tạo mới (có prop collections): bộ sưu tập gắn ngay sau khi tạo.
  collectionIds: string[];
  retainImageIds: string[];
  imageFiles: File[];
};

export const EMPTY_PRODUCT_FORM: ProductFormValues = {
  brandId: '',
  title: '',
  slug: '',
  description: '',
  unitPrice: '',
  unitCost: '',
  unit: '',
  expirationDate: '',
  initialStock: '',
  collectionIds: [],
  retainImageIds: [],
  imageFiles: [],
};

type ProductFormProps = Readonly<{
  initialValues: ProductFormValues;
  existingImages?: Image[];
  // Danh sách thương hiệu để chọn khi tạo mới; bỏ trống (null) thì ẩn ô thương hiệu (trang sửa).
  brands: { id: string; name: string }[] | null;
  submitLabel: string;
  cancelHref: string;
  saving: boolean;
  error: unknown;
  // Khi tạo mới, slug tự sinh theo tên cho tới khi người dùng tự sửa slug.
  autoSlug?: boolean;
  // Khi tạo mới: hiện ô tồn kho ban đầu. Trang sửa không hiện (tồn kho đổi ở trang Tồn kho).
  showInitialStock?: boolean;
  // Khi tạo mới: bộ sưu tập của tiệm để chọn (null = đang tải; không truyền = không hiện khung).
  collections?: readonly Pick<Collection, 'id' | 'name' | 'isActive'>[] | null;
  onSubmit: (values: ProductFormValues) => void;
}>;

// Form tạo / sửa sản phẩm của vendor.
export default function ProductForm({
  initialValues,
  existingImages = [],
  brands,
  submitLabel,
  cancelHref,
  saving,
  error,
  autoSlug = false,
  showInitialStock = false,
  collections,
  onSubmit,
}: ProductFormProps) {
  const t = useTranslations('vendor.productForm');
  const tc = useTranslations('common');
  const [values, setValues] = useState(initialValues);
  const [slugEdited, setSlugEdited] = useState(!autoSlug);
  const fileInputRef = useRef<HTMLInputElement | null>(null);
  const [newPreviews, setNewPreviews] = useState<string[]>([]);

  useEffect(() => {
    const urls = values.imageFiles.map((file) => URL.createObjectURL(file));
    setNewPreviews(urls);
    return () => {
      urls.forEach((url) => URL.revokeObjectURL(url));
    };
  }, [values.imageFiles]);

  type StringFieldKey = Exclude<
    keyof ProductFormValues,
    'retainImageIds' | 'imageFiles' | 'collectionIds'
  >;

  function toggleCollection(collectionId: string, checked: boolean) {
    setValues((current) => ({
      ...current,
      collectionIds: checked
        ? [...current.collectionIds, collectionId]
        : current.collectionIds.filter((id) => id !== collectionId),
    }));
  }

  function update(key: StringFieldKey, value: string) {
    setValues((current) => {
      const next = { ...current, [key]: value };
      if (key === 'title' && !slugEdited) next.slug = toSlug(value);
      return next;
    });
  }

  function handleAddImages(event: ChangeEvent<HTMLInputElement>) {
    const files = Array.from(event.target.files ?? []).filter((file) =>
      file.type.startsWith('image/'),
    );
    event.target.value = '';
    if (files.length === 0) return;
    setValues((current) => ({
      ...current,
      imageFiles: [...current.imageFiles, ...files],
    }));
  }

  function removeExistingImage(imageId: string) {
    setValues((current) => ({
      ...current,
      retainImageIds: current.retainImageIds.filter((id) => id !== imageId),
    }));
  }

  function removeNewImage(index: number) {
    setValues((current) => ({
      ...current,
      imageFiles: current.imageFiles.filter((_, idx) => idx !== index),
    }));
  }

  const keptExistingImages = existingImages.filter((img) =>
    values.retainImageIds.includes(img.id),
  );

  function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    onSubmit(values);
  }

  return (
    <form onSubmit={handleSubmit} className='flex flex-col gap-6'>
      <Panel title={t('general.title')}>
        <div className='flex flex-col gap-5'>
          {brands && (
            <Field label={t('general.brand')} htmlFor='product-brand' required>
              {brands.length > 0 ? (
                <Select
                  id='product-brand'
                  required
                  value={values.brandId}
                  onChange={(event) => update('brandId', event.target.value)}
                  wrapperClassName='w-full sm:w-80'
                >
                  <option value=''>{t('general.brandPlaceholder')}</option>
                  {brands.map((brand) => (
                    <option key={brand.id} value={brand.id}>
                      {brand.name}
                    </option>
                  ))}
                </Select>
              ) : (
                <Input
                  id='product-brand'
                  required
                  value={values.brandId}
                  onChange={(event) => update('brandId', event.target.value)}
                  placeholder={t('general.brandIdPlaceholder')}
                />
              )}
            </Field>
          )}

          <Field label={t('general.name')} htmlFor='product-title' required>
            <Input
              id='product-title'
              required
              value={values.title}
              onChange={(event) => update('title', event.target.value)}
              placeholder={t('general.namePlaceholder')}
            />
          </Field>

          <Field
            label={t('general.slug')}
            htmlFor='product-slug'
            required
            hint={t('general.slugHint')}
          >
            <Input
              id='product-slug'
              required
              value={values.slug}
              onChange={(event) => {
                setSlugEdited(true);
                update('slug', event.target.value);
              }}
              placeholder={t('general.slugPlaceholder')}
            />
          </Field>

          <Field label={t('general.description')} htmlFor='product-description'>
            <Textarea
              id='product-description'
              rows={4}
              value={values.description}
              onChange={(event) => update('description', event.target.value)}
              placeholder={t('general.descriptionPlaceholder')}
            />
          </Field>
        </div>
      </Panel>

      <Panel title={t('pricing.title')}>
        <div className='grid gap-x-6 gap-y-5 sm:grid-cols-2'>
          <Field
            label={t('pricing.price')}
            htmlFor='product-price'
            required
            hint={t('pricing.priceHint')}
            hintPlacement='below'
          >
            <MoneyInput
              id='product-price'
              required
              placeholder='0'
              value={values.unitPrice}
              onValueChange={(digits) => update('unitPrice', digits)}
            />
          </Field>
          <Field
            label={t('pricing.cost')}
            htmlFor='product-cost'
            required
            hint={t('pricing.costHint')}
            hintPlacement='below'
          >
            <MoneyInput
              id='product-cost'
              required
              placeholder='0'
              value={values.unitCost}
              onValueChange={(digits) => update('unitCost', digits)}
            />
          </Field>
          <Field
            label={t('pricing.unit')}
            htmlFor='product-unit'
            required
            hint={t('pricing.unitHint')}
            hintPlacement='below'
          >
            <Input
              id='product-unit'
              required
              placeholder={t('pricing.unitPlaceholder')}
              value={values.unit}
              onChange={(event) => update('unit', event.target.value)}
            />
          </Field>
          <Field
            label={t('pricing.expiration')}
            htmlFor='product-expiration'
            hint={t('pricing.expirationHint')}
            hintPlacement='below'
          >
            <Input
              id='product-expiration'
              type='date'
              value={values.expirationDate}
              onChange={(event) => update('expirationDate', event.target.value)}
            />
          </Field>
        </div>
      </Panel>

      {showInitialStock && (
        <Panel title={t('stock.title')}>
          <Field
            label={t('stock.initial')}
            htmlFor='product-initial-stock'
            hint={t('stock.initialHint')}
          >
            <Input
              id='product-initial-stock'
              type='number'
              min={0}
              step={1}
              inputMode='numeric'
              onKeyDown={blockNonNumericKeys}
              value={values.initialStock}
              onChange={(event) => update('initialStock', event.target.value)}
              placeholder='0'
              className='sm:w-48'
            />
          </Field>
        </Panel>
      )}

      {collections !== undefined && (
        <Panel
          tourId='product-collections'
          title={t('collections.title')}
          description={t('collections.description')}
        >
          {collections === null ? (
            <p className='text-body-sm text-ink-muted'>{t('collections.loading')}</p>
          ) : collections.length === 0 ? (
            <p className='text-body-sm text-ink-muted'>
              {t.rich('collections.empty', {
                link: (chunks) => (
                  <Link href='/vendors/collections/new' className='font-medium text-ink hover:underline'>
                    {chunks}
                  </Link>
                ),
              })}
            </p>
          ) : (
            <div className='grid gap-3 sm:grid-cols-2'>
              {collections.map((collection) => (
                <Checkbox
                  key={collection.id}
                  checked={values.collectionIds.includes(collection.id)}
                  onChange={(event) => toggleCollection(collection.id, event.target.checked)}
                  label={
                    <span>
                      {collection.name}
                      {!collection.isActive && (
                        <span className='ml-2 text-caption text-ink-muted'>{t('collections.hidden')}</span>
                      )}
                    </span>
                  }
                />
              ))}
            </div>
          )}
        </Panel>
      )}

      <Panel tourId='product-images' title={t('images.title')}>
        <div className='flex flex-col gap-4'>
          <input
            ref={fileInputRef}
            type='file'
            accept='image/*'
            multiple
            disabled={saving}
            onChange={handleAddImages}
            className='sr-only'
          />
          {(keptExistingImages.length > 0 || newPreviews.length > 0) && (
            <div className='grid grid-cols-2 gap-3 sm:grid-cols-4'>
              {keptExistingImages.map((image) => (
                <div
                  key={image.id}
                  className='group relative aspect-square overflow-hidden rounded-lg border border-line bg-surface'
                >
                  <img
                    src={image.url}
                    alt={image.displayName || values.title || t('images.alt')}
                    className='size-full object-cover'
                  />
                  <button
                    type='button'
                    aria-label={t('images.remove')}
                    disabled={saving}
                    onClick={() => removeExistingImage(image.id)}
                    className='absolute top-1.5 right-1.5 grid size-7 place-items-center rounded-full bg-ink/75 text-page transition hover:bg-ink'
                  >
                    <Icon name='close' className='size-4' />
                  </button>
                </div>
              ))}
              {newPreviews.map((url, index) => (
                <div
                  key={url}
                  className='group relative aspect-square overflow-hidden rounded-lg border border-line bg-surface'
                >
                  <img
                    src={url}
                    alt={values.imageFiles[index]?.name || t('images.newAlt')}
                    className='size-full object-cover'
                  />
                  <button
                    type='button'
                    aria-label={t('images.remove')}
                    disabled={saving}
                    onClick={() => removeNewImage(index)}
                    className='absolute top-1.5 right-1.5 grid size-7 place-items-center rounded-full bg-ink/75 text-page transition hover:bg-ink'
                  >
                    <Icon name='close' className='size-4' />
                  </button>
                </div>
              ))}
            </div>
          )}
          <div>
            <Button
              type='button'
              variant='outline'
              size='sm'
              disabled={saving}
              onClick={() => fileInputRef.current?.click()}
            >
              {t('images.add')}
            </Button>
          </div>
        </div>
      </Panel>

      {error != null && <ApiErrorAlert error={error} />}

      <div data-tour='product-submit' className='flex flex-wrap gap-3'>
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
