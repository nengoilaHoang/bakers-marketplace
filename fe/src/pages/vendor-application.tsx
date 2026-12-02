import { useState } from 'react';

import AppLayout from '@/components/layout/AppLayout';
import ApplicationDetails from '@/components/vendor-applications/ApplicationDetails';
import ApplicationForm from '@/components/vendor-applications/ApplicationForm';
import { ApplicationStatusBadge, BUSINESS_TYPE_LABELS } from '@/components/vendor-applications/ApplicationStatus';
import Alert from '@/components/ui/Alert';
import Button, { ButtonLink } from '@/components/ui/Button';
import Container from '@/components/ui/Container';
import { ErrorState } from '@/components/ui/ErrorState';
import Modal from '@/components/ui/Modal';
import PageTitle from '@/components/ui/PageTitle';
import { useApiData } from '@/hooks/useApiData';
import useAuth from '@/hooks/user/useAuthContext';
import { ApiError } from '@/lib/api';
import {
  cancelVendorApplication,
  enterVendorArea,
  getMyVendorApplications,
  type VendorApplicationDetail,
} from '@/services/vendorApplications';
import { formatDateTime } from '@/utils/format';

// Đơn đã khép lại (bị từ chối / tự huỷ): gửi đơn mới được, form điền sẵn theo đơn đó.
const isClosed = (application: VendorApplicationDetail) =>
  application.status === 'DECLINED' || application.status === 'CANCELLED';

type SubmittedProps = Readonly<{
  application: VendorApplicationDetail;
  onEdit: () => void;
  onCancelled: (application: VendorApplicationDetail) => void;
  onStale: () => void;
}>;

// Đơn đã gửi: trạng thái, kết quả duyệt và toàn bộ thông tin đã khai. Còn chờ duyệt thì sửa / huỷ được.
function SubmittedApplication({ application, onEdit, onCancelled, onStale }: SubmittedProps) {
  const [isEntering, setIsEntering] = useState(false);
  const [isCancelOpen, setIsCancelOpen] = useState(false);
  const [isCancelling, setIsCancelling] = useState(false);
  const [actionError, setActionError] = useState<string | null>(null);
  const isPending = application.status === 'PENDING';
  const wasEdited = new Date(application.updatedAt).getTime() - new Date(application.createdAt).getTime() > 1000;

  async function enter() {
    setIsEntering(true);
    setActionError(null);
    try {
      await enterVendorArea();
    } catch {
      setActionError('Không vào được khu cửa hàng. Hãy đăng xuất rồi đăng nhập lại.');
      setIsEntering(false);
    }
  }

  async function cancel() {
    setIsCancelling(true);
    setActionError(null);
    try {
      const { data } = await cancelVendorApplication(application.id);
      setIsCancelOpen(false);
      onCancelled(data);
    } catch (error) {
      setIsCancelOpen(false);
      setActionError(
        error instanceof ApiError && error.code === 'APPLICATION_NOT_PENDING'
          ? 'Đơn đã được quản trị viên xử lý nên không huỷ được nữa.'
          : 'Không huỷ được đơn. Vui lòng thử lại.',
      );
      onStale();
    } finally {
      setIsCancelling(false);
    }
  }

  return (
    <div className='flex flex-col gap-6'>
      {isPending && (
        <Alert
          tone='info'
          title='Đơn đang chờ duyệt'
          action={
            <span className='flex flex-wrap gap-2'>
              <Button size='sm' variant='outline' onClick={onEdit}>
                Sửa đơn
              </Button>
              <Button size='sm' variant='danger' onClick={() => setIsCancelOpen(true)}>
                Huỷ đơn
              </Button>
            </span>
          }
        >
          Quản trị viên sẽ xem thông tin và giấy tờ của bạn. Kết quả hiện ngay tại trang này. Trong lúc chờ, bạn
          sửa hoặc huỷ đơn được.
        </Alert>
      )}
      {application.status === 'APPROVED' && (
        <Alert
          tone='success'
          title='Đơn đã được duyệt!'
          action={
            <Button size='sm' disabled={isEntering} onClick={() => void enter()}>
              {isEntering ? 'Đang chuyển...' : 'Vào khu cửa hàng'}
            </Button>
          }
        >
          Tài khoản của bạn giờ là tài khoản cửa hàng, thương hiệu {application.brandName} đã được tạo.
        </Alert>
      )}
      {actionError && <Alert tone='danger'>{actionError}</Alert>}

      <section className='flex flex-col gap-6 rounded-panel bg-surface px-5 py-6 sm:px-8'>
        <div className='flex flex-wrap items-start justify-between gap-3'>
          <div>
            <h2 className='text-h4 font-semibold text-ink'>{application.brandName}</h2>
            <p className='text-body-sm font-light text-ink-muted'>
              {BUSINESS_TYPE_LABELS[application.businessType]} · Gửi lúc {formatDateTime(application.createdAt)}
              {isPending && wasEdited && ` · Sửa lúc ${formatDateTime(application.updatedAt)}`}
            </p>
          </div>
          <ApplicationStatusBadge status={application.status} />
        </div>
        <ApplicationDetails application={application} />
      </section>

      <Modal open={isCancelOpen} onClose={() => setIsCancelOpen(false)} title='Huỷ đơn đăng ký?'>
        <div className='flex flex-col gap-5'>
          <p className='text-body-sm text-ink-muted'>
            Đơn &quot;{application.brandName}&quot; sẽ không được duyệt nữa. Bạn vẫn gửi được đơn mới (thông tin cũ
            được điền sẵn).
          </p>
          <div className='flex justify-end gap-3'>
            <Button variant='ghost' disabled={isCancelling} onClick={() => setIsCancelOpen(false)}>
              Giữ đơn
            </Button>
            <Button variant='danger' disabled={isCancelling} onClick={() => void cancel()}>
              {isCancelling ? 'Đang huỷ...' : 'Huỷ đơn'}
            </Button>
          </div>
        </div>
      </Modal>
    </div>
  );
}

// Register As Vendor: khách hàng gửi đơn mở cửa hàng, theo dõi kết quả duyệt; trong lúc chờ thì sửa / huỷ được,
// bị từ chối hoặc đã huỷ thì gửi đơn mới.
export default function VendorApplicationPage() {
  const { account } = useAuth();
  const { data, isLoading, error, reload, setData } = useApiData(
    (signal) => getMyVendorApplications({ signal }).then((response) => response.data),
    account?.id ?? '',
    Boolean(account && (account.role === 'CUSTOMER' || account.role === 'VENDOR')),
  );
  const [isEditing, setIsEditing] = useState(false);
  const [notice, setNotice] = useState<string | null>(null);

  const [latest, ...older] = data ?? [];
  const canApply = account?.role === 'CUSTOMER' && (!latest || isClosed(latest));
  const pastApplications = latest && isClosed(latest) ? [latest, ...older] : older;

  // Thay đơn vừa sửa / huỷ vào danh sách (vẫn đứng đầu)
  function replaceLatest(updated: VendorApplicationDetail) {
    setData([updated, ...older]);
    window.scrollTo({ top: 0, behavior: 'smooth' });
  }

  return (
    <>
      <PageTitle title='Đăng ký bán hàng' />

      <Container size='content' className='pt-14 pb-20'>
        <h1 className='font-heading text-h1 font-semibold text-ink'>Đăng ký bán hàng</h1>
        <p className='mt-2 text-body-sm font-light text-ink-muted'>
          Mở cửa hàng trên Bakers Marketplace: khai thông tin kinh doanh, gửi giấy tờ, chờ quản trị viên duyệt.
        </p>

        <div className='mt-8'>
          {!account ? (
            <div aria-hidden className='h-64 animate-pulse rounded-panel bg-surface' />
          ) : account.role === 'BAKER' || account.role === 'ADMIN' ? (
            <Alert tone='info'>Chỉ tài khoản khách hàng mới đăng ký bán hàng được.</Alert>
          ) : isLoading ? (
            <div aria-hidden className='h-64 animate-pulse rounded-panel bg-surface' />
          ) : error ? (
            <ErrorState title='Không thể tải đơn đăng ký' message={error} onRetry={reload} />
          ) : account.role === 'VENDOR' && !latest ? (
            <Alert tone='info' action={<ButtonLink href='/vendors' size='sm'>Quản lý cửa hàng</ButtonLink>}>
              Tài khoản này đã là tài khoản cửa hàng.
            </Alert>
          ) : (
            <div className='flex flex-col gap-8'>
              {notice && <Alert tone='success'>{notice}</Alert>}

              {latest && !isClosed(latest) && isEditing && latest.status === 'PENDING' ? (
                <>
                  <Alert tone='info' title={`Sửa đơn "${latest.brandName}"`}>
                    Sửa xong bấm Lưu thay đổi. Giấy tờ không chọn lại thì giữ bản đã gửi (đổi giữa cá nhân và công ty
                    thì phải gửi giấy tờ mới).
                  </Alert>
                  <ApplicationForm
                    key={`edit-${latest.id}`}
                    previous={null}
                    editing={latest}
                    onCancelEdit={() => setIsEditing(false)}
                    onSubmitted={(updated) => {
                      setIsEditing(false);
                      setNotice('Đã lưu thay đổi. Đơn vẫn đang chờ duyệt.');
                      replaceLatest(updated);
                    }}
                  />
                </>
              ) : (
                latest &&
                !isClosed(latest) && (
                  <SubmittedApplication
                    application={latest}
                    onEdit={() => {
                      setNotice(null);
                      setIsEditing(true);
                    }}
                    onCancelled={(cancelled) => {
                      setNotice('Đã huỷ đơn. Bạn có thể gửi đơn mới bên dưới.');
                      replaceLatest(cancelled);
                    }}
                    onStale={reload}
                  />
                )
              )}

              {canApply && (
                <>
                  {latest?.status === 'DECLINED' && (
                    <Alert tone='warning' title={`Đơn "${latest.brandName}" bị từ chối`}>
                      <span className='block'>Lý do: {latest.declineReason}</span>
                      <span className='mt-1 block'>
                        Sửa lại và gửi đơn mới bên dưới: thông tin cũ đã được điền sẵn, giấy tờ cần chọn lại.
                      </span>
                    </Alert>
                  )}
                  {latest?.status === 'CANCELLED' && !notice && (
                    <Alert tone='info'>
                      Bạn đã huỷ đơn &quot;{latest.brandName}&quot;. Gửi đơn mới bên dưới: thông tin cũ đã được điền
                      sẵn, giấy tờ cần chọn lại.
                    </Alert>
                  )}
                  <ApplicationForm
                    // Gửi xong thì form tạo lại theo đơn mới nhất
                    key={latest?.id ?? 'new'}
                    previous={latest ?? null}
                    onSubmitted={(created) => {
                      setNotice(null);
                      setData([created, ...(data ?? [])]);
                      window.scrollTo({ top: 0, behavior: 'smooth' });
                    }}
                  />
                </>
              )}

              {pastApplications.length > 0 && (
                <section className='flex flex-col gap-3'>
                  <h2 className='text-h4 font-semibold text-ink'>Đơn trước đây</h2>
                  <ul className='flex flex-col divide-y divide-line rounded-panel border border-line px-5'>
                    {pastApplications.map((application) => (
                      <li key={application.id} className='flex flex-wrap items-start justify-between gap-3 py-4'>
                        <div className='min-w-0'>
                          <p className='font-medium text-ink'>{application.brandName}</p>
                          <p className='text-body-sm text-ink-muted'>
                            Gửi lúc {formatDateTime(application.createdAt)}
                            {application.status === 'CANCELLED' &&
                              ` · Huỷ lúc ${formatDateTime(application.updatedAt)}`}
                          </p>
                          {application.declineReason && (
                            <p className='mt-1 text-body-sm text-ink-muted'>Lý do từ chối: {application.declineReason}</p>
                          )}
                        </div>
                        <ApplicationStatusBadge status={application.status} />
                      </li>
                    ))}
                  </ul>
                </section>
              )}
            </div>
          )}
        </div>
      </Container>
    </>
  );
}

VendorApplicationPage.getLayout = function getLayout(page: React.ReactElement) {
  return <AppLayout>{page}</AppLayout>;
};
