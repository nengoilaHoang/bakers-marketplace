/**
 * Text and link of each notification type queued by the feature triggers
 * (migration 20261204000000_notifications_for_all_features). The social types keep their
 * "<actor> <phrase>" text in delivery.ts.
 */

export type TemplateContext = {
  /** The user receiving this notification. */
  userId: string;
  actorName: string | null;
  targetId: string;
  payload: Record<string, unknown>;
  /** For a post target: whether the post can still be opened (not removed or deleted). */
  targetVisible: boolean;
};

type Template = {
  text: (context: TemplateContext) => string;
  url: (context: TemplateContext) => string;
};

const MAX_FREE_TEXT = 120;

function str(value: unknown): string {
  return typeof value === 'string' ? value : value == null ? '' : String(value);
}

function num(value: unknown): number {
  const parsed = Number(value);
  return Number.isFinite(parsed) ? parsed : 0;
}

/** Text typed by a person (reasons, titles), kept short for the inbox. */
function quote(value: unknown): string {
  const text = str(value).trim().replace(/\s+/g, ' ');
  return text.length > MAX_FREE_TEXT ? `${text.slice(0, MAX_FREE_TEXT - 1)}…` : text;
}

function withReason(value: unknown, separator = ': '): string {
  const reason = quote(value).replace(/[.!?]+$/, '');
  return reason ? `${separator}${reason}` : '';
}

function money(amount: unknown, currency: unknown): string {
  const code = str(currency).trim() || 'VND';
  const value = num(amount).toLocaleString('vi-VN');
  return code === 'VND' ? `${value}đ` : `${value} ${code}`;
}

function shop(context: TemplateContext): string {
  return quote(context.payload.brandName) || 'Tiệm';
}

function who(context: TemplateContext, fallback: string): string {
  return context.actorName ? quote(context.actorName) : fallback;
}

function reportTarget(context: TemplateContext): string {
  const label = quote(context.payload.targetLabel);
  return context.payload.targetType === 'post'
    ? `bài viết "${label}"`
    : `người dùng ${label || 'đã xoá'}`;
}

const order = ({ targetId }: TemplateContext) => `/orders/${targetId}`;
const preOrder = ({ targetId }: TemplateContext) => `/pre-orders/${targetId}`;
const vendorOrder = ({ targetId }: TemplateContext) => `/vendors/orders/${targetId}`;
const vendorPreOrder = ({ targetId }: TemplateContext) => `/vendors/pre-orders/${targetId}`;

const SHIPMENT_STEPS: Record<string, string> = {
  PICKED_UP: 'đã được lấy hàng',
  IN_TRANSIT: 'đang được vận chuyển',
  OUT_FOR_DELIVERY: 'đang được giao tới bạn',
};

const STOCK_LEVELS: Record<string, (stock: number, threshold: number) => string> = {
  OUT: () => 'đã hết hàng',
  MINIMUM: (stock, threshold) => `còn ${stock}, dưới mức tối thiểu (${threshold})`,
  REORDER: (stock, threshold) => `còn ${stock}, đến mức cần nhập lại (${threshold})`,
  MAXIMUM: (stock, threshold) => `có ${stock}, vượt mức tối đa (${threshold})`,
};

const APPLICATION_ACTIONS: Record<string, string> = {
  SUBMITTED: 'gửi',
  UPDATED: 'vừa sửa',
  CANCELLED: 'đã huỷ',
};

export const templates: Record<string, Template> = {
  'order.answered': {
    text: (c) =>
      c.payload.decision === 'APPROVED'
        ? `${shop(c)} đã duyệt ${num(c.payload.count)} món trong đơn ${str(c.payload.orderNumber)}.`
        : `${shop(c)} đã từ chối ${num(c.payload.count)} món trong đơn ${str(c.payload.orderNumber)}${withReason(c.payload.reason)}.`,
    url: order,
  },
  'order.expired': {
    text: (c) =>
      `${shop(c)} không phản hồi kịp ${num(c.payload.count)} món trong đơn ${str(c.payload.orderNumber)}.` +
      (c.payload.orderStatus === 'EXPIRED' ? ' Đơn đã bị huỷ.' : ' Các món còn lại vẫn được giao.'),
    url: order,
  },
  'order.shipment': {
    text: (c) => {
      const step = SHIPMENT_STEPS[str(c.payload.status)] ?? 'có cập nhật giao hàng';
      const location = quote(c.payload.location);
      return `Đơn ${str(c.payload.orderNumber)} ${step}${location ? ` (${location})` : ''}.`;
    },
    url: order,
  },
  'order.completed': {
    text: (c) => `Đơn ${str(c.payload.orderNumber)} đã giao thành công. Bạn đánh giá các món nhé!`,
    url: order,
  },
  'payment.failed': {
    text: (c) =>
      c.payload.actionRequired === true
        ? `Đơn ${str(c.payload.orderNumber)} cần xác thực 3DS để hoàn tất thanh toán ${money(c.payload.amount, c.payload.currency)}.`
        : `Thanh toán ${money(c.payload.amount, c.payload.currency)} cho đơn ${str(c.payload.orderNumber)} không thành công.`,
    url: order,
  },
  'payment.refunded': {
    text: (c) =>
      c.payload.released === true
        ? `Đã huỷ khoản giữ ${money(c.payload.amount, c.payload.currency)} của đơn ${str(c.payload.orderNumber)}, bạn không bị trừ tiền.`
        : `Đã hoàn ${money(c.payload.amount, c.payload.currency)} cho đơn ${str(c.payload.orderNumber)}.`,
    url: order,
  },

  'pre_order.answered': {
    text: (c) =>
      c.payload.decision === 'APPROVED'
        ? `${shop(c)} đã duyệt ${num(c.payload.count)} món trong yêu cầu đặt định kỳ ${str(c.payload.code)}.`
        : `${shop(c)} đã từ chối ${num(c.payload.count)} món trong yêu cầu đặt định kỳ ${str(c.payload.code)}${withReason(c.payload.reason)}.`,
    url: preOrder,
  },
  'pre_order.expired': {
    text: (c) =>
      `${shop(c)} không phản hồi kịp ${num(c.payload.count)} món trong yêu cầu ${str(c.payload.code)}.` +
      (c.payload.requestStatus === 'EXPIRED' ? ' Yêu cầu đã bị huỷ.' : ' Các món còn lại vẫn được giao.'),
    url: preOrder,
  },
  'pre_order.cycle_ordered': {
    text: (c) => {
      const missing = num(c.payload.missing);
      return (
        `Đã tạo đơn ${str(c.payload.orderNumber)} cho kỳ ${num(c.payload.cycleNumber)} của yêu cầu ${str(c.payload.code)}.` +
        (missing > 0 ? ` ${missing} món không đủ hàng ở kỳ này.` : '')
      );
    },
    url: order,
  },

  'vendor_application.reviewed': {
    text: (c) =>
      // Sent to the account created on approval (a declined applicant has none: told by email)
      c.payload.decision === 'APPROVED'
        ? `Chào mừng! Đơn đăng ký bán hàng "${quote(c.payload.brandName)}" đã được duyệt, tiệm của bạn đã sẵn sàng.`
        : `Đơn đăng ký bán hàng "${quote(c.payload.brandName)}" bị từ chối${withReason(c.payload.reason)}.`,
    url: () => '/vendors',
  },

  'moderation.post': {
    text: (c) =>
      c.payload.action === 'RESTORED'
        ? `Bài viết "${quote(c.payload.postTitle)}" của bạn đã được khôi phục.`
        : `Bài viết "${quote(c.payload.postTitle)}" của bạn đã bị gỡ${withReason(c.payload.reason)}.`,
    // A removed post can no longer be opened by its author
    url: (c) => (c.payload.action === 'RESTORED' && c.targetVisible ? `/posts/${c.targetId}` : '/me'),
  },
  'moderation.warning': {
    text: (c) =>
      `Bạn bị cảnh cáo${c.payload.postTitle ? ` vì bài viết "${quote(c.payload.postTitle)}"` : ''}${withReason(c.payload.reason)}.`,
    url: (c) => (c.payload.postTitle && c.targetVisible ? `/posts/${c.targetId}` : '/me'),
  },
  'moderation.unbanned': {
    text: () => 'Tài khoản của bạn đã được mở khoá.',
    url: () => '/me',
  },
  'report.handled': {
    text: (c) =>
      c.payload.decision === 'RESOLVED'
        ? `Báo cáo của bạn về ${reportTarget(c)} đã được xử lý.`
        : `Báo cáo của bạn về ${reportTarget(c)} đã được xem xét, chưa thấy vi phạm.`,
    url: (c) =>
      c.payload.targetType === 'user' ? `/users/${c.targetId}` : c.targetVisible ? `/posts/${c.targetId}` : '/',
  },

  'vendor.order.placed': {
    text: (c) =>
      `Đơn mới ${str(c.payload.orderNumber)}: ${num(c.payload.count)} món của tiệm đang chờ duyệt.`,
    url: vendorOrder,
  },
  'vendor.order.cancelled': {
    text: (c) =>
      `${who(c, 'Khách')} đã huỷ đơn ${str(c.payload.orderNumber)}${withReason(c.payload.reason, ' - ')}.`,
    url: vendorOrder,
  },
  'vendor.order.expired': {
    text: (c) =>
      `Đơn ${str(c.payload.orderNumber)} đã quá hạn duyệt, ${num(c.payload.count)} món của tiệm bị huỷ.`,
    url: vendorOrder,
  },
  'vendor.order.completed': {
    text: (c) =>
      `Đơn ${str(c.payload.orderNumber)} đã giao thành công ${num(c.payload.count)} món của tiệm.`,
    url: vendorOrder,
  },
  'vendor.order.rated': {
    text: (c) =>
      `${who(c, 'Một khách')} đánh giá ${num(c.payload.rating)} sao cho "${quote(c.payload.productTitle)}".`,
    url: () => '/vendors/statistics?tab=ratings',
  },

  'vendor.pre_order.requested': {
    text: (c) =>
      `Yêu cầu đặt định kỳ mới ${str(c.payload.code)}: ${num(c.payload.count)} món của tiệm đang chờ duyệt.`,
    url: vendorPreOrder,
  },
  'vendor.pre_order.cancelled': {
    text: (c) =>
      c.payload.action === 'SKIPPED'
        ? `${who(c, 'Khách')} bỏ qua kỳ ${num(c.payload.cycleNumber)} của yêu cầu ${str(c.payload.code)}.`
        : `${who(c, 'Khách')} đã huỷ yêu cầu đặt định kỳ ${str(c.payload.code)}.`,
    url: vendorPreOrder,
  },
  'vendor.pre_order.expired': {
    text: (c) =>
      `Yêu cầu ${str(c.payload.code)} đã quá hạn duyệt, ${num(c.payload.count)} món của tiệm bị huỷ.`,
    url: vendorPreOrder,
  },
  'vendor.pre_order.cycle_ordered': {
    text: (c) => {
      const count = num(c.payload.count);
      const missing = num(c.payload.missing);
      const head = `Đơn ${str(c.payload.orderNumber)} (kỳ ${num(c.payload.cycleNumber)} của ${str(c.payload.code)})`;
      if (count === 0) return `${head}: tiệm không đủ hàng cho ${missing} món.`;
      return `${head}: ${count} món cần chuẩn bị.${missing > 0 ? ` ${missing} món không đủ hàng.` : ''}`;
    },
    url: vendorOrder,
  },
  'vendor.stock.alert': {
    text: (c) => {
      const describe = STOCK_LEVELS[str(c.payload.level)] ?? STOCK_LEVELS.OUT;
      return `"${quote(c.payload.productTitle)}" ${describe(num(c.payload.stock), num(c.payload.threshold))}.`;
    },
    url: ({ targetId }) => `/vendors/stocks/${targetId}`,
  },

  'admin.report.created': {
    text: (c) => `${who(c, 'Một người dùng')} báo cáo ${reportTarget(c)}${withReason(c.payload.reason)}.`,
    url: (c) =>
      c.payload.targetType === 'user' ? `/admin/users/${c.targetId}` : `/admin/posts/${c.targetId}`,
  },
  'admin.vendor_application': {
    text: (c) =>
      // New sign-ups have no account yet: the payload carries the login email they asked for
      `${c.payload.email ? str(c.payload.email) : who(c, 'Một người dùng')} ${APPLICATION_ACTIONS[str(c.payload.action)] ?? 'gửi'} đơn đăng ký bán hàng "${quote(c.payload.brandName)}".`,
    url: ({ targetId }) => `/admin/vendor-applications/${targetId}`,
  },
};
