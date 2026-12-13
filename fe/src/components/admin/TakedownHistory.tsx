import { useTranslations } from 'next-intl';

import type { AdminTakedown } from '@/types/admin';
import { useFormat } from '@/utils/format';

type TakedownHistoryProps = Readonly<{
  items: AdminTakedown[];
  // Tên hành động, ví dụ 'Gỡ' / 'Khôi phục' cho bài viết, 'Khoá' / 'Mở khoá' cho tài khoản.
  issuedLabel: string;
  revokedLabel: string;
  emptyText: string;
}>;

// Lịch sử gỡ bài / khoá tài khoản: mỗi lần một dòng, kèm ai làm và ai gỡ bỏ.
export default function TakedownHistory({
  items,
  issuedLabel,
  revokedLabel,
  emptyText,
}: TakedownHistoryProps) {
  const t = useTranslations('admin');
  const { formatDateTime } = useFormat();
  if (items.length === 0) {
    return <p className='text-body-sm text-ink-muted'>{emptyText}</p>;
  }

  return (
    <ul className='flex flex-col divide-y divide-line'>
      {items.map((takedown) => (
        <li key={takedown.id} className='py-3'>
          <p className='text-body text-ink'>{takedown.reason}</p>
          <p className='text-body-sm text-ink-muted'>
            {t('takedown.entry', {
              action: issuedLabel,
              name: takedown.issuedBy?.displayName ?? t('shared.adminFallback'),
              time: formatDateTime(takedown.issuedAt) ?? '',
            })}
          </p>
          <p className='text-body-sm text-ink-muted'>
            {takedown.revokedAt
              ? t('takedown.entry', {
                  action: revokedLabel,
                  name: takedown.revokedBy?.displayName ?? t('shared.adminFallback'),
                  time: formatDateTime(takedown.revokedAt) ?? '',
                })
              : t('takedown.active')}
          </p>
        </li>
      ))}
    </ul>
  );
}
