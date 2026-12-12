import VendorGuard from '@/components/layout/VendorGuard';
import VendorLayout from '@/components/layout/VendorLayout';
import Alert from '@/components/ui/Alert';
import Button from '@/components/ui/Button';
import Input from '@/components/ui/Input';
import useAuth from '@/hooks/user/useAuthContext';
import { errorMessage } from '@/lib/api';
import type { NextPageWithLayout } from '@/pages/_app';
import { getMyBrand, updateMyBrand } from '@/services/storefront';
import type { VendorBrandSettings } from '@/types/brand';
import Image from 'next/image';
import { useEffect, useState, type ChangeEvent, type FormEvent } from 'react';

const LOGO_TYPES = ['image/jpeg', 'image/jpg', 'image/png', 'image/webp'];
const MAX_LOGO_BYTES = 5 * 1024 * 1024;

function BrandForm({ initial }: { initial: VendorBrandSettings }) {
  const [brand, setBrand] = useState(initial);
  const [domain, setDomain] = useState(initial.domain ?? '');
  const [logo, setLogo] = useState<File>();
  const [preview, setPreview] = useState('');
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState('');
  const [saved, setSaved] = useState(false);
  const normalizedDomain = domain.trim().toLowerCase();
  const domainChanged = domain.trim() !== (brand.domain ?? '');
  const logoUrl = preview || brand.logoUrl;

  useEffect(
    () => () => {
      if (preview) URL.revokeObjectURL(preview);
    },
    [preview],
  );

  function chooseLogo(event: ChangeEvent<HTMLInputElement>) {
    const file = event.target.files?.[0];
    event.target.value = '';
    if (!file) return;
    setSaved(false);
    if (
      !LOGO_TYPES.includes(file.type) ||
      file.size === 0 ||
      file.size > MAX_LOGO_BYTES
    ) {
      setError('Hãy chọn ảnh PNG, JPG hoặc WebP có dung lượng tối đa 5 MB.');
      return;
    }
    setError('');
    setLogo(file);
    setPreview(URL.createObjectURL(file));
  }

  async function save(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (saving || (!logo && !domainChanged)) return;
    setSaving(true);
    setError('');
    setSaved(false);
    try {
      const updated = await updateMyBrand(
        domainChanged ? normalizedDomain : undefined,
        logo,
      );
      setBrand(updated);
      setDomain(updated.domain ?? '');
      setLogo(undefined);
      setPreview('');
      setSaved(true);
    } catch (err) {
      setError(errorMessage(err));
    } finally {
      setSaving(false);
    }
  }

  return (
    <form
      onSubmit={save}
      className='space-y-6 rounded-box border border-line bg-surface p-5 sm:p-8'
    >
      <fieldset disabled={saving} className='space-y-6'>
        <legend className='mb-5 text-h4 font-semibold'>{brand.name}</legend>
        <div data-tour='brand-logo' className='flex flex-wrap items-center gap-5'>
          <div className='grid size-24 shrink-0 place-items-center overflow-hidden rounded-box border border-line bg-surface-soft'>
            {logoUrl ? (
              <Image
                unoptimized
                width={96}
                height={96}
                src={logoUrl}
                alt={`Logo ${brand.name}`}
                className='size-full object-contain'
              />
            ) : (
              <span className='text-h3 font-semibold text-ink-muted'>
                {brand.name.charAt(0)}
              </span>
            )}
          </div>
          <div className='min-w-0 flex-1 space-y-1'>
            <label htmlFor='brand-logo' className='block font-semibold'>
              Logo thương hiệu
            </label>
            <p id='logo-help' className='text-body-sm text-ink-muted'>
              PNG, JPG hoặc WebP, tối đa 5 MB.
            </p>
            <label className='relative inline-flex cursor-pointer rounded-control border border-line px-3 py-1.5 text-body-sm font-medium focus-within:ring-2 focus-within:ring-accent'>
              {logo ? 'Chọn ảnh khác' : 'Chọn ảnh'}
              <input
                id='brand-logo'
                type='file'
                aria-describedby='logo-help'
                accept={LOGO_TYPES.join(',')}
                onChange={chooseLogo}
                className='absolute inset-0 w-full cursor-pointer opacity-0'
              />
            </label>
          </div>
        </div>
        <div data-tour='brand-domain' className='space-y-2 border-t border-line pt-5'>
          <label htmlFor='brand-domain' className='block font-semibold'>
            Tên miền cửa hàng
          </label>
          <Input
            id='brand-domain'
            name='domain'
            value={domain}
            maxLength={253}
            required={Boolean(brand.domain)}
            autoCapitalize='none'
            spellCheck={false}
            placeholder='tiem-banh.vn'
            aria-describedby='domain-help'
            onChange={(event) => {
              setDomain(event.target.value);
              setSaved(false);
              setError('');
            }}
          />
          <p
            id='domain-help'
            className='break-words text-body-sm text-ink-muted'
          >
            Địa chỉ cửa hàng có dạng{' '}
            <span className='font-medium'>
              /store/{(domainChanged ? normalizedDomain : brand.domain) || 'tiem-banh.vn'}
            </span>
            .
            {brand.domain &&
              domainChanged &&
              ' Khi lưu, các liên kết dùng tên miền cũ sẽ hết hiệu lực.'}
          </p>
        </div>
      </fieldset>
      {error && <Alert tone='danger'>{error}</Alert>}
      {saved && <Alert tone='success'>Đã lưu thay đổi thương hiệu.</Alert>}
      <Button type='submit' disabled={saving || (!logo && !domainChanged)}>
        {saving ? 'Đang lưu…' : 'Lưu thay đổi'}
      </Button>
    </form>
  );
}

function BrandSettings() {
  const [brand, setBrand] = useState<VendorBrandSettings>();
  const [error, setError] = useState('');
  const [attempt, setAttempt] = useState(0);
  useEffect(() => {
    const controller = new AbortController();
    getMyBrand(controller.signal)
      .then((data) => {
        if (!controller.signal.aborted) setBrand(data);
      })
      .catch((err) => {
        if (!controller.signal.aborted) setError(errorMessage(err));
      });
    return () => controller.abort();
  }, [attempt]);

  return (
    <section className='mx-auto max-w-3xl space-y-6 px-4 py-8 sm:px-8'>
      <h1 className='font-heading text-h2 text-ink'>Thương hiệu</h1>
      {error ? (
        <Alert
          tone='danger'
          action={
            <Button
              size='sm'
              variant='outline'
              onClick={() => {
                setError('');
                setAttempt((prev) => prev + 1);
              }}
            >
              Thử lại
            </Button>
          }
        >
          {error}
        </Alert>
      ) : brand ? (
        <BrandForm initial={brand} />
      ) : (
        <p role='status'>Đang tải thương hiệu…</p>
      )}
    </section>
  );
}

const BrandPage: NextPageWithLayout = () => {
  const { account } = useAuth();
  return <BrandSettings key={account?.id} />;
};

BrandPage.getLayout = (page) => (
  <VendorGuard>
    <VendorLayout title='Thương hiệu'>{page}</VendorLayout>
  </VendorGuard>
);

export default BrandPage;
