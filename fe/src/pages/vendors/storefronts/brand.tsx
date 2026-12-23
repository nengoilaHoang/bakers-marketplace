import VendorLayout from '@/components/layout/VendorLayout';
import VendorScope from '@/components/layout/VendorScope';
import Alert from '@/components/ui/Alert';
import Button from '@/components/ui/Button';
import Input from '@/components/ui/Input';
import useAuth from '@/hooks/user/useAuthContext';
import { errorMessage } from '@/lib/api';
import type { NextPageWithLayout } from '@/pages/_app';
import { getMyBrand, updateMyBrand } from '@/services/storefront';
import type { VendorBrandSettings } from '@/types/brand';
import { useTranslations } from 'next-intl';
import Image from 'next/image';
import { useEffect, useState, type ChangeEvent, type FormEvent } from 'react';

const LOGO_TYPES = ['image/jpeg', 'image/jpg', 'image/png', 'image/webp'];
const MAX_LOGO_BYTES = 5 * 1024 * 1024;

function BrandForm({ initial }: Readonly<{ initial: VendorBrandSettings }>) {
  const t = useTranslations('vendor.brand');
  const tc = useTranslations('common');
  const [brand, setBrand] = useState(initial);
  const [name, setName] = useState(initial.name);
  const [domain, setDomain] = useState(initial.domain ?? '');
  const [logo, setLogo] = useState<File>();
  const [preview, setPreview] = useState('');
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState('');
  const [saved, setSaved] = useState(false);
  const normalizedDomain = domain.trim().toLowerCase();
  const domainChanged = domain.trim() !== (brand.domain ?? '');
  const trimmedName = name.trim();
  const nameChanged = trimmedName !== brand.name;
  const hasChanges = Boolean(logo) || domainChanged || nameChanged;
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
      setError(t('logoInvalid'));
      return;
    }
    setError('');
    setLogo(file);
    setPreview(URL.createObjectURL(file));
  }

  async function save(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (saving || !hasChanges) return;
    setSaving(true);
    setError('');
    setSaved(false);
    try {
      const updated = await updateMyBrand(
        {
          name: nameChanged ? trimmedName : undefined,
          domain: domainChanged ? normalizedDomain : undefined,
        },
        logo,
      );
      setBrand(updated);
      setName(updated.name);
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
        <div
          data-tour='brand-logo'
          className='flex flex-wrap items-center gap-5'
        >
          <div className='grid size-24 shrink-0 place-items-center overflow-hidden rounded-box border border-line bg-surface-soft'>
            {logoUrl ? (
              <Image
                unoptimized
                width={96}
                height={96}
                src={logoUrl}
                alt={t('logoAlt', { name: brand.name })}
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
              {t('logo')}
            </label>
            <p id='logo-help' className='text-body-sm text-ink-muted'>
              {t('logoHelp')}
            </p>
            <label className='relative inline-flex cursor-pointer rounded-control border border-line px-3 py-1.5 text-body-sm font-medium focus-within:ring-2 focus-within:ring-accent'>
              {logo ? t('chooseAnother') : t('choose')}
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
        <div className='space-y-2 border-t border-line pt-5'>
          <label htmlFor='brand-name' className='block font-semibold'>
            {t('name')}
          </label>
          <Input
            id='brand-name'
            name='name'
            value={name}
            required
            minLength={3}
            maxLength={100}
            aria-describedby='name-help'
            onChange={(event) => {
              setName(event.target.value);
              setSaved(false);
              setError('');
            }}
          />
          <p id='name-help' className='text-body-sm text-ink-muted'>
            {t('nameHelp')}
          </p>
        </div>
        <div
          data-tour='brand-domain'
          className='space-y-2 border-t border-line pt-5'
        >
          <label htmlFor='brand-domain' className='block font-semibold'>
            {t('domain')}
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
            className='wrap-break-word text-body-sm text-ink-muted'
          >
            {t.rich('domainHelp', {
              path: `/store/${(domainChanged ? normalizedDomain : brand.domain) || 'tiem-banh.vn'}`,
              strong: (chunks) => <span className='font-medium'>{chunks}</span>,
            })}
            {brand.domain && domainChanged && ` ${t('domainChangeWarning')}`}
          </p>
        </div>
      </fieldset>
      {error && <Alert tone='danger'>{error}</Alert>}
      {saved && <Alert tone='success'>{t('saved')}</Alert>}
      <Button type='submit' disabled={saving || !hasChanges}>
        {saving ? tc('states.saving') : tc('actions.saveChanges')}
      </Button>
    </form>
  );
}

function BrandSettings() {
  const t = useTranslations('vendor.brand');
  const tc = useTranslations('common');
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
    return () => controller.abort('cleanup');
  }, [attempt]);

  return (
    <section className='mx-auto max-w-3xl space-y-6 px-4 py-8 sm:px-8'>
      <h1 className='font-heading text-h2 text-ink'>{t('title')}</h1>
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
              {tc('actions.retry')}
            </Button>
          }
        >
          {error}
        </Alert>
      ) : brand ? (
        <BrandForm initial={brand} />
      ) : (
        <output>{t('loading')}</output>
      )}
    </section>
  );
}

const BrandPage: NextPageWithLayout = () => {
  const { account } = useAuth();
  return <BrandSettings key={account?.id} />;
};

// getLayout không gọi hook được: tiêu đề dịch trong component riêng
function BrandLayout({ children }: Readonly<{ children: React.ReactNode }>) {
  const t = useTranslations('vendor.brand');
  return <VendorLayout title={t('title')}>{children}</VendorLayout>;
}

BrandPage.getLayout = (page) => (
  <VendorScope>
    <BrandLayout>{page}</BrandLayout>
  </VendorScope>
);

export default BrandPage;
