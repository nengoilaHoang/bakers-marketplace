import { useTranslations } from 'next-intl';
import { useRouter } from 'next/router';
import { useState } from 'react';

import ApiErrorAlert from '@/components/dashboard/ApiErrorAlert';
import DashboardPage from '@/components/dashboard/DashboardPage';
import Panel, { PanelSkeleton } from '@/components/dashboard/Panel';
import ReasonForm from '@/components/dashboard/ReasonForm';
import AdminLayout from '@/components/layout/AdminLayout';
import ApplicationDetails from '@/components/vendor-applications/ApplicationDetails';
import { ApplicationStatusBadge } from '@/components/vendor-applications/ApplicationStatus';
import Alert from '@/components/ui/Alert';
import Button from '@/components/ui/Button';
import { ErrorState } from '@/components/ui/ErrorState';
import { useApiData } from '@/hooks/useApiData';
import { readString } from '@/hooks/useUrlFilters';
import { ApiError } from '@/lib/api';
import type { NextPageWithLayout } from '@/pages/_app';
import {
  approveVendorApplication,
  declineVendorApplication,
  getAdminVendorApplication,
} from '@/services/vendorApplications';
import { useFormat } from '@/utils/format';

type T = ReturnType<typeof useTranslations<'admin.applicationDetail'>>;

// Mã lỗi BE có câu riêng (admin.applicationDetail.errors.<mã>)
const REVIEW_ERROR_CODES = [
  'APPLICATION_NOT_PENDING',
  'EMAIL_NOT_VERIFIED',
  'EMAIL_TAKEN',
  'TAX_CODE_TAKEN',
  'BRAND_NAME_TAKEN',
  'BUSINESS_EMAIL_TAKEN',
  'CITIZEN_ID_TAKEN',
  'BUSINESS_PHONE_TAKEN',
] as const;

// Mã lỗi BE → câu admin đọc được.
function getReviewError(error: unknown, t: T): unknown {
  if (error instanceof ApiError) {
    const code = REVIEW_ERROR_CODES.find((item) => item === error.code);
    if (code) return new Error(t(`errors.${code}`));
  }
  return error;
}

// Chi tiết một đơn đăng ký bán hàng: thông tin, giấy tờ, duyệt hoặc từ chối.
const AdminVendorApplicationDetailPage: NextPageWithLayout = () => {
  const t = useTranslations('admin.applicationDetail');
  const tShared = useTranslations('admin.shared');
  const { formatDateTime } = useFormat();
  const router = useRouter();
  const id = readString(router.query.id);
  const { data, isLoading, error, reload, setData } = useApiData(
    (signal) => getAdminVendorApplication(id!, { signal }).then((response) => response.data),
    id ?? '',
    Boolean(id),
  );
  const [notice, setNotice] = useState<string | null>(null);
  const [actionError, setActionError] = useState<unknown>(null);
  const [isApproving, setIsApproving] = useState(false);

  const breadcrumb = [
    { label: t('title'), href: '/admin/vendor-applications' },
    { label: data?.brandName ?? tShared('details') },
  ];

  async function approve() {
    if (!data) return;
    setIsApproving(true);
    setActionError(null);

    try {
      const { data: updated } = await approveVendorApplication(data.id);
      setData(updated);
      setNotice(t('approved', { email: updated.email, brand: updated.brandName }));
    } catch (requestError) {
      setActionError(getReviewError(requestError, t));
      reload();
    } finally {
      setIsApproving(false);
    }
  }

  if (!id || isLoading) {
    return (
      <DashboardPage title={t('title')} breadcrumb={breadcrumb}>
        <PanelSkeleton className='h-80' />
      </DashboardPage>
    );
  }

  if (error || !data) {
    return (
      <DashboardPage title={t('title')} breadcrumb={breadcrumb}>
        <ErrorState title={t('loadError')} message={error ?? tShared('genericError')} onRetry={reload} />
      </DashboardPage>
    );
  }

  const isPending = data.status === 'PENDING';

  return (
    <DashboardPage
      title={data.brandName}
      heading={
        <span className='flex flex-wrap items-center gap-3'>
          {data.brandName}
          <ApplicationStatusBadge status={data.status} />
        </span>
      }
      description={t('description', { time: formatDateTime(data.createdAt) ?? '', email: data.email })}
      breadcrumb={breadcrumb}
    >
      {notice && <Alert tone='success'>{notice}</Alert>}
      {actionError !== null && <ApiErrorAlert error={actionError} />}

      <div className='grid grid-cols-1 items-start gap-6 lg:grid-cols-3'>
        <Panel title={t('contentTitle')} className='lg:col-span-2'>
          <ApplicationDetails application={data} />
        </Panel>

        <div className='flex flex-col gap-6'>
          {isPending ? (
            <>
              <Panel
                title={t('approve.title')}
                description={t('approve.description')}
              >
                <Button block disabled={isApproving} onClick={() => void approve()}>
                  {isApproving ? t('approve.submitting') : t('approve.submit')}
                </Button>
              </Panel>
              <ReasonForm
                title={t('decline.title')}
                description={t('decline.description')}
                label={t('decline.reasonLabel')}
                placeholder={t('decline.placeholder')}
                submitLabel={t('decline.submit')}
                variant='danger'
                onSubmit={async (reason) => {
                  try {
                    const { data: updated } = await declineVendorApplication(data.id, reason);
                    setData(updated);
                    setActionError(null);
                    setNotice(t('declined'));
                  } catch (requestError) {
                    reload();
                    throw getReviewError(requestError, t);
                  }
                }}
              />
            </>
          ) : data.status === 'CANCELLED' ? (
            <Panel title={t('cancelled.title')}>
              <p className='text-body-sm text-ink-muted'>
                {t.rich('cancelled.body', {
                  time: formatDateTime(data.updatedAt) ?? '',
                  strong: (chunks) => <span className='font-medium text-ink'>{chunks}</span>,
                })}
              </p>
            </Panel>
          ) : (
            <Panel title={t('result.title')}>
              <dl className='flex flex-col gap-3 text-body-sm'>
                <div>
                  <dt className='text-ink-muted'>{t('result.status')}</dt>
                  <dd className='mt-1'>
                    <ApplicationStatusBadge status={data.status} />
                  </dd>
                </div>
                <div>
                  <dt className='text-ink-muted'>{t('result.reviewer')}</dt>
                  <dd className='font-medium text-ink'>{data.reviewedBy?.displayName ?? '—'}</dd>
                </div>
                <div>
                  <dt className='text-ink-muted'>{t('result.at')}</dt>
                  <dd className='font-medium text-ink'>{formatDateTime(data.reviewedAt) ?? '—'}</dd>
                </div>
                {data.declineReason && (
                  <div>
                    <dt className='text-ink-muted'>{t('result.declineReason')}</dt>
                    <dd className='text-ink'>{data.declineReason}</dd>
                  </div>
                )}
              </dl>
            </Panel>
          )}

          <Panel title={t('account.title')}>
            <div className='flex flex-col gap-1 text-body-sm'>
              <p className='font-medium text-ink'>{data.email}</p>
              <p className='text-ink-muted'>
                {data.signInMethod === 'GOOGLE' ? t('account.google') : t('account.password')}
              </p>
              <p className='text-ink-muted'>
                {data.applicant
                  ? t('account.storeAccount', { name: data.applicant.displayName })
                  : data.status === 'APPROVED'
                    ? t('account.storeAccountDeleted')
                    : t('account.noAccountYet')}
              </p>
            </div>
          </Panel>
        </div>
      </div>
    </DashboardPage>
  );
};

AdminVendorApplicationDetailPage.getLayout = function getLayout(page: React.ReactElement) {
  return <AdminLayout>{page}</AdminLayout>;
};

export default AdminVendorApplicationDetailPage;
