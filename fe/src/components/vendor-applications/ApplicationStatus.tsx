import { useTranslations } from 'next-intl';

import Badge from '@/components/ui/Badge';
import type { ApplicationStatus } from '@/types/vendorApplication';
import type { CompanyEntityType } from '@/types/user';

type Tone = 'success' | 'warning' | 'danger' | 'info' | 'neutral';

// Nhãn trạng thái / loại hình nằm ở auth.application (dịch lúc render).
export const APPLICATION_STATUS: Record<ApplicationStatus, { tone: Tone }> = {
  PENDING: { tone: 'warning' },
  APPROVED: { tone: 'success' },
  DECLINED: { tone: 'danger' },
  CANCELLED: { tone: 'neutral' },
};

// Thứ tự loại hình doanh nghiệp trong ô chọn.
export const ENTITY_TYPES: CompanyEntityType[] = [
  'LIMITED_LIABILITY_COMPANY',
  'JOINT_STOCK_COMPANY',
  'PARTNERSHIP_COMPANY',
  'PRIVATE_ENTERPRISE',
  'STATE_OWNED_ENTERPRISE',
  'OTHER',
];

export function ApplicationStatusBadge({ status }: { status: ApplicationStatus }) {
  const t = useTranslations('auth.application.status');
  return <Badge tone={APPLICATION_STATUS[status].tone}>{t(status)}</Badge>;
}
