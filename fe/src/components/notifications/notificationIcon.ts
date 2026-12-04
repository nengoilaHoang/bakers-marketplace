import type { IconName } from '@/components/ui/Icon';

// Icon theo loại thông báo (khoá trong bảng notification_types), để danh sách dễ quét bằng mắt.
const EXACT: Record<string, IconName> = {
  'order.shipment': 'truck',
  'order.completed': 'package-check',
  'vendor.order.completed': 'package-check',
  'vendor.order.rated': 'star',
  'vendor.stock.alert': 'triangle-alert',
  'admin.report.created': 'flag',
  'report.handled': 'flag',
  'post.liked': 'heart',
  'post.comment.created': 'message',
  'recipe.comment.created': 'message',
  'recipe.rated': 'star',
  'user.followed': 'users',
  'following.post.published': 'notebook',
  'following.recipe.published': 'chef-hat',
};

const PREFIXES: [string, IconName][] = [
  ['payment.', 'wallet'],
  ['pre_order.', 'repeat'],
  ['vendor.pre_order.', 'repeat'],
  ['order.', 'package'],
  ['vendor.order.', 'package'],
  ['vendor_application.', 'store'],
  ['admin.vendor_application', 'store'],
  ['moderation.', 'shield'],
];

export function notificationIcon(type: string): IconName {
  return EXACT[type] ?? PREFIXES.find(([prefix]) => type.startsWith(prefix))?.[1] ?? 'bell';
}
