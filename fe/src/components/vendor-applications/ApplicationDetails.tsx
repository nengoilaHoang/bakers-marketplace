import { useTranslations } from 'next-intl';

import CoverImage from '@/components/ui/CoverImage';
import Icon from '@/components/ui/Icon';
import type { ApplicationFile, VendorApplicationDetail } from '@/types/vendorApplication';

type Row = { label: string; value: React.ReactNode };

function InfoList({ title, rows }: { title: string; rows: Row[] }) {
  return (
    <section className='flex flex-col gap-3'>
      <h3 className='text-meta font-semibold text-ink uppercase'>{title}</h3>
      <dl className='grid gap-x-6 gap-y-3 text-body-sm sm:grid-cols-2'>
        {rows.map((row) => (
          <div key={row.label} className='min-w-0'>
            <dt className='text-ink-muted'>{row.label}</dt>
            <dd className='font-medium break-words text-ink'>{row.value}</dd>
          </div>
        ))}
      </dl>
    </section>
  );
}

// Ảnh CCCD: bấm để mở ảnh gốc ở tab mới.
function ImageDoc({ label, file }: { label: string; file: ApplicationFile }) {
  return (
    <a
      href={file.url}
      target='_blank'
      rel='noreferrer'
      className='group flex flex-col gap-2 rounded-box outline-none focus-visible:ring-2 focus-visible:ring-accent'
    >
      <CoverImage src={file.url} alt={label} sizes='(min-width: 640px) 50vw, 100vw' className='aspect-video w-full rounded-media' />
      <span className='text-body-sm text-ink group-hover:underline'>{label}</span>
    </a>
  );
}

// Giấy phép kinh doanh (PDF): mở ở tab mới.
function PdfDoc({ label, file }: { label: string; file: ApplicationFile }) {
  const t = useTranslations('auth.application.details');
  return (
    <a
      href={file.url}
      target='_blank'
      rel='noreferrer'
      className='flex items-center gap-3 rounded-box border border-line bg-page px-4 py-3 outline-none hover:border-accent focus-visible:ring-2 focus-visible:ring-accent'
    >
      <Icon name='file' className='size-6 shrink-0 text-ink-muted' />
      <span className='flex min-w-0 flex-col'>
        <span className='font-medium text-ink'>{label}</span>
        <span className='truncate text-caption text-ink-muted'>{file.originalName ?? t('pdfFile')}</span>
      </span>
      <Icon name='arrow-right' className='ml-auto size-4 shrink-0 text-ink-muted' />
    </a>
  );
}

// Toàn bộ nội dung một đơn đăng ký bán hàng: thông tin kinh doanh, liên hệ, giấy tờ (dùng cho người nộp và admin).
export default function ApplicationDetails({ application }: { application: VendorApplicationDetail }) {
  const t = useTranslations('auth.application');
  const { individual, company, contactInfo } = application;

  return (
    <div className='flex flex-col gap-8'>
      <InfoList
        title={t('details.business')}
        rows={[
          { label: t('details.businessType'), value: t(`businessType.${application.businessType}`) },
          { label: t('details.brandName'), value: application.brandName },
          { label: t('details.taxCode'), value: application.taxCode },
          ...(individual ? [{ label: t('details.citizenId'), value: individual.citizenId }] : []),
          ...(company
            ? [
                { label: t('details.legalName'), value: company.legalBusinessName },
                { label: t('details.entityType'), value: t(`entityType.${company.entityType}`) },
                { label: t('details.year'), value: company.yearOfEstablishment },
                {
                  label: t('details.website'),
                  value: company.businessWebsiteUrl ? (
                    <a href={company.businessWebsiteUrl} target='_blank' rel='noreferrer' className='hover:underline'>
                      {company.businessWebsiteUrl}
                    </a>
                  ) : (
                    '—'
                  ),
                },
              ]
            : []),
        ]}
      />
      {company && (
        <section className='flex flex-col gap-2'>
          <h3 className='text-meta font-semibold text-ink uppercase'>{t('details.description')}</h3>
          <p className='text-body-sm whitespace-pre-line text-ink'>{company.businessDescription}</p>
        </section>
      )}
      <InfoList
        title={t('details.contact')}
        rows={[
          { label: t('details.representativeName'), value: contactInfo.representativeName },
          { label: t('details.representativeRole'), value: contactInfo.representativeRole },
          { label: t('details.businessEmail'), value: contactInfo.businessEmail },
          { label: t('details.businessPhone'), value: contactInfo.businessPhone },
          { label: t('details.businessAddress'), value: contactInfo.businessAddress },
        ]}
      />
      <section className='flex flex-col gap-3'>
        <h3 className='text-meta font-semibold text-ink uppercase'>{t('details.documents')}</h3>
        {individual && (
          <div className='grid gap-4 sm:grid-cols-2'>
            <ImageDoc label={t('details.idFront')} file={individual.identityCardFrontDoc} />
            <ImageDoc label={t('details.idBack')} file={individual.identityCardBackDoc} />
          </div>
        )}
        {company && <PdfDoc label={t('details.businessLicense')} file={company.businessLicenseDoc} />}
      </section>
    </div>
  );
}
