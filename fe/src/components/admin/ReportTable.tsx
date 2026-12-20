import { useTranslations } from 'next-intl';
import { useState } from 'react';

import Button from '@/components/ui/Button';
import Table, { Td, Th } from '@/components/ui/Table';
import { dismissReport } from '@/services/admin';
import type { AdminReport } from '@/types/admin';
import { useFormat } from '@/utils/format';

import { ReportStatusBadge } from './StatusBadges';

type ReportTableProps = Readonly<{
  reports: AdminReport[];
  onChanged: () => void;
  onError: (error: unknown) => void;
}>;

// Danh sách báo cáo về một bài hoặc một người, bỏ qua được từng báo cáo đang chờ.
export default function ReportTable({ reports, onChanged, onError }: ReportTableProps) {
  const t = useTranslations('admin');
  const { formatDateTime } = useFormat();
  const [busyId, setBusyId] = useState<string | null>(null);

  async function dismiss(id: string) {
    setBusyId(id);

    try {
      await dismissReport(id);
      onChanged();
    } catch (error) {
      onError(error);
    } finally {
      setBusyId(null);
    }
  }

  if (reports.length === 0) {
    return <p className='text-body-sm text-ink-muted'>{t('reportTable.empty')}</p>;
  }

  return (
    <Table caption={t('reportTable.caption')} stack>
      <thead>
        <tr>
          <Th>{t('reportTable.columns.reporter')}</Th>
          <Th>{t('reportTable.columns.reason')}</Th>
          <Th>{t('reportTable.columns.time')}</Th>
          <Th>{t('reportTable.columns.status')}</Th>
          <Th>{t('reportTable.columns.handling')}</Th>
          <Th>
            <span className='sr-only'>{t('reportTable.columns.actions')}</span>
          </Th>
        </tr>
      </thead>
      <tbody>
        {reports.map((report) => (
          <tr key={report.id}>
            <Td className='whitespace-nowrap max-lg:font-medium'>
              {report.reporter?.displayName ?? (
                <span className='text-ink-subtle'>{t('shared.deletedAccount')}</span>
              )}
            </Td>
            <Td className='min-w-48'>{report.reason}</Td>
            <Td label={t('reportTable.columns.time')} className='whitespace-nowrap text-ink-muted'>
              {formatDateTime(report.createdAt)}
            </Td>
            <Td label={t('reportTable.columns.status')}>
              <ReportStatusBadge status={report.status} />
            </Td>
            <Td label={t('reportTable.columns.handling')} className='min-w-40 text-ink-muted'>
              <div>
                {report.handledBy ? (
                  <>
                    {report.handledBy.displayName}, {formatDateTime(report.handledAt)}
                    {report.note && <span className='block text-ink'>{report.note}</span>}
                  </>
                ) : (
                  '—'
                )}
              </div>
            </Td>
            <Td align='right'>
              {report.status === 'PENDING' && (
                <div className='max-lg:flex max-lg:justify-end'>
                  <Button
                    variant='ghost'
                    size='sm'
                    disabled={busyId !== null}
                    onClick={() => void dismiss(report.id)}
                    className='max-lg:h-10'
                  >
                    {t('reportTable.dismiss')}
                  </Button>
                </div>
              )}
            </Td>
          </tr>
        ))}
      </tbody>
    </Table>
  );
}
