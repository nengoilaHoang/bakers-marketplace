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
import { formatDateTime } from '@/utils/format';

// Mã lỗi BE → câu admin đọc được.
function getReviewError(error: unknown): unknown {
  if (error instanceof ApiError) {
    const messages: Record<string, string> = {
      APPLICATION_NOT_PENDING: 'Đơn này đã được xử lý hoặc người nộp vừa huỷ.',
      APPLICANT_NOT_CUSTOMER: 'Tài khoản người nộp không còn là khách hàng nên không duyệt được.',
      TAX_CODE_TAKEN: 'Mã số thuế đã thuộc về một vendor khác. Hãy từ chối đơn kèm lý do.',
      BRAND_NAME_TAKEN: 'Tên thương hiệu đã có người dùng. Hãy từ chối đơn kèm lý do.',
      BUSINESS_EMAIL_TAKEN: 'Email kinh doanh đã thuộc về một vendor khác. Hãy từ chối đơn kèm lý do.',
      BUSINESS_PHONE_TAKEN: 'Số điện thoại kinh doanh đã thuộc về một vendor khác. Hãy từ chối đơn kèm lý do.',
    };
    if (error.code && messages[error.code]) return new Error(messages[error.code]);
  }
  return error;
}

// Chi tiết một đơn đăng ký bán hàng: thông tin, giấy tờ, duyệt hoặc từ chối.
const AdminVendorApplicationDetailPage: NextPageWithLayout = () => {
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
    { label: 'Đơn mở tiệm', href: '/admin/vendor-applications' },
    { label: data?.brandName ?? 'Chi tiết' },
  ];

  async function approve() {
    if (!data) return;
    setIsApproving(true);
    setActionError(null);

    try {
      const { data: updated } = await approveVendorApplication(data.id);
      setData(updated);
      setNotice(`Đã duyệt. ${updated.applicant?.displayName ?? 'Người nộp'} giờ là vendor của thương hiệu ${updated.brandName}.`);
    } catch (requestError) {
      setActionError(getReviewError(requestError));
      reload();
    } finally {
      setIsApproving(false);
    }
  }

  if (!id || isLoading) {
    return (
      <DashboardPage title='Đơn mở tiệm' breadcrumb={breadcrumb}>
        <PanelSkeleton className='h-80' />
      </DashboardPage>
    );
  }

  if (error || !data) {
    return (
      <DashboardPage title='Đơn mở tiệm' breadcrumb={breadcrumb}>
        <ErrorState title='Không thể tải đơn đăng ký' message={error ?? 'Đã có lỗi xảy ra.'} onRetry={reload} />
      </DashboardPage>
    );
  }

  const isPending = data.status === 'PENDING';
  const wasEdited = new Date(data.updatedAt).getTime() - new Date(data.createdAt).getTime() > 1000;

  return (
    <DashboardPage
      title={data.brandName}
      heading={
        <span className='flex flex-wrap items-center gap-3'>
          {data.brandName}
          <ApplicationStatusBadge status={data.status} />
        </span>
      }
      description={`Gửi lúc ${formatDateTime(data.createdAt)} · ${data.applicant?.displayName ?? 'Tài khoản đã xoá'}`}
      breadcrumb={breadcrumb}
    >
      {notice && <Alert tone='success'>{notice}</Alert>}
      {actionError !== null && <ApiErrorAlert error={actionError} />}
      {isPending && wasEdited && (
        <Alert tone='info'>Người nộp đã sửa đơn lúc {formatDateTime(data.updatedAt)}. Nội dung dưới đây là bản mới nhất.</Alert>
      )}

      <div className='grid items-start gap-6 lg:grid-cols-3'>
        <Panel title='Nội dung đơn' className='lg:col-span-2'>
          <ApplicationDetails application={data} />
        </Panel>

        <div className='flex flex-col gap-6'>
          {isPending ? (
            <>
              <Panel
                title='Duyệt đơn'
                description='Tạo vendor, thương hiệu và ví cho tài khoản này; tài khoản chuyển thành vendor.'
              >
                <Button block disabled={isApproving} onClick={() => void approve()}>
                  {isApproving ? 'Đang duyệt...' : 'Duyệt đơn'}
                </Button>
              </Panel>
              <ReasonForm
                title='Từ chối'
                description='Người nộp thấy lý do và có thể gửi đơn mới.'
                label='Lý do từ chối'
                placeholder='Ví dụ: Ảnh CCCD bị mờ, không đọc được số'
                submitLabel='Từ chối đơn'
                variant='danger'
                onSubmit={async (reason) => {
                  try {
                    const { data: updated } = await declineVendorApplication(data.id, reason);
                    setData(updated);
                    setActionError(null);
                    setNotice('Đã từ chối đơn.');
                  } catch (requestError) {
                    reload();
                    throw getReviewError(requestError);
                  }
                }}
              />
            </>
          ) : data.status === 'CANCELLED' ? (
            <Panel title='Người nộp đã huỷ đơn'>
              <p className='text-body-sm text-ink-muted'>
                Huỷ lúc <span className='font-medium text-ink'>{formatDateTime(data.updatedAt)}</span>. Đơn không còn
                duyệt hay từ chối được.
              </p>
            </Panel>
          ) : (
            <Panel title='Kết quả duyệt'>
              <dl className='flex flex-col gap-3 text-body-sm'>
                <div>
                  <dt className='text-ink-muted'>Trạng thái</dt>
                  <dd className='mt-1'>
                    <ApplicationStatusBadge status={data.status} />
                  </dd>
                </div>
                <div>
                  <dt className='text-ink-muted'>Người duyệt</dt>
                  <dd className='font-medium text-ink'>{data.reviewedBy?.displayName ?? '—'}</dd>
                </div>
                <div>
                  <dt className='text-ink-muted'>Lúc</dt>
                  <dd className='font-medium text-ink'>{formatDateTime(data.reviewedAt) ?? '—'}</dd>
                </div>
                {data.declineReason && (
                  <div>
                    <dt className='text-ink-muted'>Lý do từ chối</dt>
                    <dd className='text-ink'>{data.declineReason}</dd>
                  </div>
                )}
              </dl>
            </Panel>
          )}

          <Panel title='Người nộp'>
            <div className='flex flex-col gap-1 text-body-sm'>
              <p className='font-medium text-ink'>{data.applicant?.displayName ?? 'Tài khoản đã xoá'}</p>
              {data.applicant && <p className='text-ink-muted'>{data.applicant.email}</p>}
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
