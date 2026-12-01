import Badge from '@/components/ui/Badge';
import type { ApplicationStatus } from '@/types/vendorApplication';
import type { CompanyEntityType, VendorBusinessType } from '@/types/user';

type Tone = 'success' | 'warning' | 'danger' | 'info' | 'neutral';

export const APPLICATION_STATUS: Record<ApplicationStatus, { label: string; tone: Tone }> = {
  PENDING: { label: 'Chờ duyệt', tone: 'warning' },
  APPROVED: { label: 'Đã duyệt', tone: 'success' },
  DECLINED: { label: 'Bị từ chối', tone: 'danger' },
  CANCELLED: { label: 'Đã huỷ', tone: 'neutral' },
};

export const BUSINESS_TYPE_LABELS: Record<VendorBusinessType, string> = {
  INDIVIDUAL: 'Cá nhân',
  HOUSEHOLD: 'Hộ kinh doanh',
  COMPANY: 'Doanh nghiệp',
};

export const ENTITY_TYPE_LABELS: Record<CompanyEntityType, string> = {
  LIMITED_LIABILITY_COMPANY: 'Công ty TNHH',
  JOINT_STOCK_COMPANY: 'Công ty cổ phần',
  PARTNERSHIP_COMPANY: 'Công ty hợp danh',
  PRIVATE_ENTERPRISE: 'Doanh nghiệp tư nhân',
  STATE_OWNED_ENTERPRISE: 'Doanh nghiệp nhà nước',
  OTHER: 'Khác',
};

export function ApplicationStatusBadge({ status }: { status: ApplicationStatus }) {
  const style = APPLICATION_STATUS[status];
  return <Badge tone={style.tone}>{style.label}</Badge>;
}
