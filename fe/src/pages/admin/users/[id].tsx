import { useTranslations } from 'next-intl';
import { useRouter } from 'next/router';
import Link from 'next/link';
import { useState } from 'react';

import ReasonForm from '@/components/dashboard/ReasonForm';
import ReportTable from '@/components/admin/ReportTable';
import TakedownHistory from '@/components/admin/TakedownHistory';
import { UserStatusBadge } from '@/components/admin/StatusBadges';
import AdminLayout from '@/components/layout/AdminLayout';
import Alert from '@/components/ui/Alert';
import Button from '@/components/ui/Button';
import { ErrorState } from '@/components/ui/ErrorState';
import ApiErrorAlert from '@/components/dashboard/ApiErrorAlert';
import Panel, { PanelSkeleton } from '@/components/dashboard/Panel';
import DashboardPage from '@/components/dashboard/DashboardPage';
import { useApiData } from '@/hooks/useApiData';
import { readString } from '@/hooks/useUrlFilters';
import type { NextPageWithLayout } from '@/pages/_app';
import {
  banUser,
  dismissUserReports,
  getAdminUser,
  unbanUser,
  warnUser,
} from '@/services/admin';
import type { AdminWarningReport } from '@/types/admin';
import { useFormat } from '@/utils/format';

// Các báo cáo một lần cảnh cáo đã xử lý: gom theo bài viết, báo cáo về tài khoản để riêng.
function WarningReports({ reports }: { reports: AdminWarningReport[] }) {
  const t = useTranslations('admin.userDetail.warningReports');
  if (reports.length === 0) {
    return <p className='text-body-sm text-ink-muted'>{t('none')}</p>;
  }

  const byPost = new Map<string, { title: string; count: number }>();
  let aboutUser = 0;

  for (const report of reports) {
    if (report.postId) {
      const entry = byPost.get(report.postId) ?? { title: report.postTitle ?? t('postFallback'), count: 0 };
      entry.count += 1;
      byPost.set(report.postId, entry);
    } else {
      aboutUser += 1;
    }
  }

  return (
    <ul className='flex flex-col gap-0.5 text-body-sm text-ink-muted'>
      {[...byPost].map(([postId, { title, count }]) => (
        <li key={postId}>
          {t.rich('aboutPost', {
            count,
            title,
            link: (chunks) => (
              <Link href={`/admin/posts/${postId}`} className='text-ink hover:underline'>
                {chunks}
              </Link>
            ),
          })}
        </li>
      ))}
      {aboutUser > 0 && <li>{t('aboutUser', { count: aboutUser })}</li>}
    </ul>
  );
}

const AdminUserDetailPage: NextPageWithLayout = () => {
  const t = useTranslations('admin');
  const { formatDate, formatDateTime } = useFormat();
  const router = useRouter();
  const id = readString(router.query.id);
  const { data, isLoading, error, reload } = useApiData(
    (signal) => getAdminUser(id!, { signal }).then((response) => response.data),
    id ?? '',
    Boolean(id),
  );
  const [notice, setNotice] = useState<string | null>(null);
  const [actionError, setActionError] = useState<unknown>(null);
  const [isUnbanning, setIsUnbanning] = useState(false);

  function done(message: string) {
    setActionError(null);
    setNotice(message);
    reload();
  }

  const breadcrumb = [
    { label: t('userDetail.title'), href: '/admin/users' },
    { label: data?.displayName ?? t('shared.details') },
  ];

  if (isLoading || !id) {
    return (
      <DashboardPage title={t('userDetail.title')} breadcrumb={breadcrumb}>
        <PanelSkeleton className='h-96' />
      </DashboardPage>
    );
  }

  if (error || !data) {
    return (
      <DashboardPage title={t('userDetail.title')} breadcrumb={breadcrumb}>
        <ErrorState
          title={t('userDetail.loadError')}
          message={error ?? t('shared.genericError')}
          onRetry={reload}
        />
      </DashboardPage>
    );
  }

  const pendingCount = data.reports.filter((report) => report.status === 'PENDING').length;
  const activeBan = data.bans.find((ban) => ban.revokedAt === null);
  const isAdmin = data.role === 'ADMIN';

  async function unban() {
    setIsUnbanning(true);

    try {
      await unbanUser(data!.id);
      done(t('userDetail.unbanned', { name: data!.displayName }));
    } catch (unbanError) {
      setActionError(unbanError);
    } finally {
      setIsUnbanning(false);
    }
  }

  return (
    <DashboardPage
      title={data.displayName}
      heading={
        <span className='flex flex-wrap items-center gap-3'>
          {data.displayName}
          <UserStatusBadge status={data.status} />
        </span>
      }
      description={t('userDetail.description', {
        email: data.email,
        role: t(`status.role.${data.role}`),
        date: formatDate(data.createdAt) ?? '',
      })}
      breadcrumb={breadcrumb}
    >
      {notice && <Alert tone='success'>{notice}</Alert>}
      {actionError !== null && <ApiErrorAlert error={actionError} />}

      {data.status === 'BANNED' && (
        <Alert
          tone='danger'
          title={t('userDetail.bannedAlert.title')}
          action={
            <Button variant='outline' size='sm' disabled={isUnbanning} onClick={() => void unban()}>
              {t('userDetail.bannedAlert.unban')}
            </Button>
          }
        >
          {activeBan
            ? t('userDetail.bannedAlert.detail', {
                name: activeBan.issuedBy?.displayName ?? t('shared.adminFallback'),
                time: formatDateTime(activeBan.issuedAt) ?? '',
                reason: activeBan.reason,
              })
            : t('userDetail.bannedAlert.noActiveBan')}
        </Alert>
      )}

      <div className='grid grid-cols-1 items-start gap-6 lg:grid-cols-3'>
        <div className='flex flex-col gap-6 lg:col-span-2'>
          <Panel
            title={t('userDetail.reportsTitle', { count: data.reports.length })}
            description={
              pendingCount > 0 ? t('shared.pendingReports', { count: pendingCount }) : undefined
            }
          >
            <ReportTable
              reports={data.reports}
              onChanged={() => done(t('shared.reportDismissed'))}
              onError={setActionError}
            />
          </Panel>

          <Panel title={t('userDetail.warningsTitle', { count: data.warnings.length })}>
            {data.warnings.length === 0 ? (
              <p className='text-body-sm text-ink-muted'>{t('userDetail.noWarnings')}</p>
            ) : (
              <ul className='flex flex-col divide-y divide-line'>
                {data.warnings.map((warning) => (
                  <li key={warning.id} className='py-3'>
                    <p className='text-body text-ink'>{warning.reason}</p>
                    <p className='text-body-sm text-ink-muted'>
                      {warning.issuedBy?.displayName ?? t('shared.adminFallback')} ·{' '}
                      {formatDateTime(warning.createdAt)}
                    </p>
                    <div className='mt-1'>
                      <WarningReports reports={warning.reports} />
                    </div>
                  </li>
                ))}
              </ul>
            )}
          </Panel>

          <Panel title={t('userDetail.bansTitle', { count: data.bans.length })}>
            <TakedownHistory
              items={data.bans}
              issuedLabel={t('userDetail.banHistory.issued')}
              revokedLabel={t('userDetail.banHistory.revoked')}
              emptyText={t('userDetail.banHistory.empty')}
            />
          </Panel>
        </div>

        <div className='flex flex-col gap-6'>
          {isAdmin ? (
            <Alert tone='info'>{t('userDetail.adminProtected')}</Alert>
          ) : (
            <>
              <ReasonForm
                title={t('userDetail.warnForm.title')}
                description={t('userDetail.warnForm.description')}
                label={t('shared.warnForm.reasonLabel')}
                submitLabel={t('shared.warnForm.submit')}
                variant='outline'
                onSubmit={async (reason) => {
                  await warnUser(data.id, reason);
                  done(t('shared.warned', { name: data.displayName }));
                }}
              />

              {data.status !== 'BANNED' && (
                <ReasonForm
                  title={t('userDetail.banForm.title')}
                  description={t('userDetail.banForm.description')}
                  label={t('userDetail.banForm.reasonLabel')}
                  submitLabel={t('userDetail.banForm.submit')}
                  variant='danger'
                  onSubmit={async (reason) => {
                    await banUser(data.id, reason);
                    done(t('userDetail.banned', { name: data.displayName }));
                  }}
                />
              )}

              {pendingCount > 0 && (
                <ReasonForm
                  title={t('shared.dismissReports.title')}
                  description={t('userDetail.dismissDescription')}
                  label={t('shared.dismissReports.noteLabel')}
                  required={false}
                  submitLabel={t('shared.dismissReports.submit', { count: pendingCount })}
                  variant='ghost'
                  onSubmit={async (note) => {
                    await dismissUserReports(data.id, note || undefined);
                    done(t('shared.pendingDismissed'));
                  }}
                />
              )}
            </>
          )}
        </div>
      </div>
    </DashboardPage>
  );
};

AdminUserDetailPage.getLayout = function getLayout(page: React.ReactElement) {
  return <AdminLayout>{page}</AdminLayout>;
};

export default AdminUserDetailPage;
