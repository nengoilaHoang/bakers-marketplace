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
      APPLICATION_NOT_PENDING: 'Đơn này đã được xử lý.',
      EMAIL_NOT_VERIFIED: 'Người đăng ký chưa xác minh email nên chưa duyệt được.',
      EMAIL_TAKEN: 'Email đăng nhập của đơn đã thuộc về một tài khoản khác. Hãy từ chối đơn kèm lý do.',
      TAX_CODE_TAKEN: 'Mã số thuế đã thuộc về một vendor khác. Hãy từ chối đơn kèm lý do.',
      BRAND_NAME_TAKEN: 'Tên thương hiệu đã có người dùng. Hãy từ chối đơn kèm lý do.',
      BUSINESS_EMAIL_TAKEN: 'Email kinh doanh đã thuộc về một vendor khác. Hãy từ chối đơn kèm lý do.',
      CITIZEN_ID_TAKEN: 'Số CCCD đã thuộc về một vendor khác. Hãy từ chối đơn kèm lý do.',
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
      setNotice(`Đã duyệt. Tài khoản cửa hàng ${updated.email} của thương hiệu ${updated.brandName} đã được tạo và người đăng ký được báo qua email.`);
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

  return (
    <DashboardPage
      title={data.brandName}
      heading={
        <span className='flex flex-wrap items-center gap-3'>
          {data.brandName}
          <ApplicationStatusBadge status={data.status} />
        </span>
      }
      description={`Gửi lúc ${formatDateTime(data.createdAt)} · ${data.email}`}
      breadcrumb={breadcrumb}
    >
      {notice && <Alert tone='success'>{notice}</Alert>}
      {actionError !== null && <ApiErrorAlert error={actionError} />}

      <div className='grid items-start gap-6 lg:grid-cols-3'>
        <Panel title='Nội dung đơn' className='lg:col-span-2'>
          <ApplicationDetails application={data} />
        </Panel>

        <div className='flex flex-col gap-6'>
          {isPending ? (
            <>
              <Panel
                title='Duyệt đơn'
                description='Tạo tài khoản cửa hàng với email đăng nhập của đơn, kèm vendor, thương hiệu và ví. Người đăng ký nhận email báo đã duyệt.'
              >
                <Button block disabled={isApproving} onClick={() => void approve()}>
                  {isApproving ? 'Đang duyệt...' : 'Duyệt đơn'}
                </Button>
              </Panel>
              <ReasonForm
                title='Từ chối'
                description='Người đăng ký nhận email kèm lý do và có thể gửi đơn mới.'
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

          <Panel title='Tài khoản đăng nhập'>
            <div className='flex flex-col gap-1 text-body-sm'>
              <p className='font-medium text-ink'>{data.email}</p>
              <p className='text-ink-muted'>
                {data.signInMethod === 'GOOGLE' ? 'Đăng nhập bằng Google' : 'Đăng nhập bằng email và mật khẩu'}
              </p>
              <p className='text-ink-muted'>
                {data.applicant
                  ? `Tài khoản cửa hàng: ${data.applicant.displayName}`
                  : data.status === 'APPROVED'
                    ? 'Tài khoản cửa hàng đã bị xoá'
                    : 'Chưa có tài khoản: được tạo khi duyệt đơn'}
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
