import { useTranslations } from 'next-intl';

import Badge from '@/components/ui/Badge';
import type { PostStatus, ReportStatus } from '@/types/admin';
import type { UserRole, UserStatus } from '@/types/user';

type Tone = 'success' | 'warning' | 'danger' | 'info' | 'neutral';
// Nhãn dịch lúc render: admin.status.<nhóm>.<mã>
type Style = { tone: Tone };

export const USER_STATUS: Record<UserStatus, Style> = {
  ACTIVE: { tone: 'success' },
  BANNED: { tone: 'danger' },
  PENDING_VERIFICATION: { tone: 'neutral' },
};

export const USER_ROLES: UserRole[] = ['CUSTOMER', 'BAKER', 'VENDOR', 'ADMIN'];

export const POST_STATUS: Record<PostStatus, Style> = {
  VISIBLE: { tone: 'success' },
  REMOVED: { tone: 'danger' },
};

export const REPORT_STATUS: Record<ReportStatus, Style> = {
  PENDING: { tone: 'warning' },
  RESOLVED: { tone: 'success' },
  DISMISSED: { tone: 'neutral' },
};

export function UserStatusBadge({ status }: { status: UserStatus }) {
  const t = useTranslations('admin.status');
  return <Badge tone={USER_STATUS[status].tone}>{t(`user.${status}`)}</Badge>;
}

export function PostStatusBadge({ status }: { status: PostStatus }) {
  const t = useTranslations('admin.status');
  return <Badge tone={POST_STATUS[status].tone}>{t(`post.${status}`)}</Badge>;
}

export function ReportStatusBadge({ status }: { status: ReportStatus }) {
  const t = useTranslations('admin.status');
  return <Badge tone={REPORT_STATUS[status].tone}>{t(`report.${status}`)}</Badge>;
}

// Số báo cáo đang chờ: nổi bật khi > 0, mờ khi không có.
export function PendingCount({ count }: { count: number }) {
  const t = useTranslations('admin.status');
  return count > 0 ? (
    <Badge tone='warning'>{t('pendingCount', { count })}</Badge>
  ) : (
    <span className='text-ink-subtle'>—</span>
  );
}
