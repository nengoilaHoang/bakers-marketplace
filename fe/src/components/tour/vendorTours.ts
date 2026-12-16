import type { IconName } from '@/components/ui/Icon';
import type { Locale } from '@/i18n/config';

import { VENDOR_TOUR_TEXT_EN } from './vendorTours.en';
import { VENDOR_TOUR_TEXT_VI } from './vendorTours.vi';

// Tour hướng dẫn kiểu "tooltip": làm tối màn hình, khoanh vùng một phần giao diện và giải thích.
// Nội dung lấy theo đúng cách app đang chạy (xem thêm components/vendor/help/vendorFaq.vi.ts).
// File này giữ phần chung mọi ngôn ngữ (trang, phần tử cần khoanh); chữ nằm ở vendorTours.vi.ts / vendorTours.en.ts,
// ghép theo thứ tự bước. Đổi giao diện các trang thì nhớ kiểm tra lại `target` ở đây.
export type TourStep = Readonly<{
  // Trang của bước này; tour tự chuyển trang nếu đang ở trang khác.
  path: string;
  // CSS selector, lấy phần tử đầu tiên đang hiện. Không có (hoặc không tìm thấy) thì thẻ nằm giữa màn hình.
  target?: string | readonly string[];
  // Khoanh cả khối chứa phần tử (element.closest), ví dụ cả khung "Giá và đơn vị" quanh ô giá bán.
  highlight?: string;
  title: string;
  body: string;
}>;

export type Tour = Readonly<{
  id: TourId;
  title: string;
  description: string;
  icon: IconName;
  tone: 'info' | 'success' | 'warning' | 'danger' | 'default';
  steps: readonly TourStep[];
}>;

export type TourId =
  | 'lam-quen'
  | 'san-pham'
  | 'ton-kho'
  | 'cua-hang'
  | 'bo-suu-tap'
  | 'don-hang'
  | 'dinh-ky'
  | 'doanh-thu'
  | 'thong-bao';

// Chữ của một tour trong một ngôn ngữ: số bước phải đúng bằng số bước trong TOUR_LAYOUTS.
export type TourText = Readonly<{
  title: string;
  description: string;
  steps: readonly Readonly<{ title: string; body: string }>[];
}>;

export type TourTexts = Readonly<Record<TourId, TourText>>;

type TourLayout = Readonly<{
  id: TourId;
  icon: IconName;
  tone: Tour['tone'];
  steps: readonly Omit<TourStep, 'title' | 'body'>[];
}>;

const nav = (href: string) => `aside a[href="${href}"]`;
const PAGE_HEADER = '[data-tour="page-header"]';
const PAGE_ACTIONS = '[data-tour="page-actions"]';

// Phần tử gắn data-tour riêng (không phụ thuộc chữ, nên chạy đúng ở cả tiếng Việt lẫn tiếng Anh).
// Mỗi bước vẫn kèm selector dự phòng phía sau trong mảng target.
const SIDEBAR = '[data-tour="dashboard-sidebar"]';
const BELL = '[data-tour="notification-bell"]';
const STOCK_ADJUST = '[data-tour="stock-quick-adjust"]';
const ORDER_FILTER = '[data-tour="order-filter"]';
const PRE_ORDER_FILTER = '[data-tour="pre-order-filter"]';
const STATS_TABS = '[data-tour="stats-tabs"]';
const STATS_RANGE = '[data-tour="stats-range"]';
const WALLET_FILTER = '[data-tour="wallet-filter"]';

export const TOUR_LAYOUTS: readonly TourLayout[] = [
  {
    id: 'lam-quen',
    icon: 'store',
    tone: 'info',
    steps: [
      { path: '/vendors' },
      { path: '/vendors', target: [SIDEBAR, 'aside'] },
      { path: '/vendors', target: '[data-tour="vendor-pending-orders"]' },
      { path: '/vendors', target: '[data-tour="vendor-stats"]' },
      { path: '/vendors', target: '[data-tour="vendor-attention"]' },
      {
        path: '/vendors',
        target: [BELL, 'header [role="group"] + div > button'],
      },
      { path: '/vendors', target: [nav('/vendors/guide')] },
    ],
  },
  {
    id: 'san-pham',
    icon: 'cart',
    tone: 'success',
    steps: [
      { path: '/vendors/products', target: nav('/vendors/products') },
      { path: '/vendors/products', target: PAGE_ACTIONS },
      {
        path: '/vendors/products/new',
        target: '#product-title',
        highlight: 'section',
      },
      {
        path: '/vendors/products/new',
        target: '#product-price',
        highlight: 'section',
      },
      {
        path: '/vendors/products/new',
        target: '#product-initial-stock',
        highlight: 'section',
      },
      {
        path: '/vendors/products/new',
        target: '[data-tour="product-collections"]',
      },
      { path: '/vendors/products/new', target: '[data-tour="product-images"]' },
      { path: '/vendors/products/new', target: '[data-tour="product-submit"]' },
    ],
  },
  {
    id: 'ton-kho',
    icon: 'summary',
    tone: 'warning',
    steps: [
      { path: '/vendors/stocks', target: nav('/vendors/stocks') },
      {
        path: '/vendors/stocks',
        target: ['[data-tour="stock-stats"]', PAGE_HEADER],
      },
      {
        path: '/vendors/stocks',
        target: [STOCK_ADJUST, 'table input[type="number"]', PAGE_HEADER],
        highlight: 'td',
      },
      {
        path: '/vendors/stocks',
        target: ['table a[href^="/vendors/stocks/"]', PAGE_HEADER],
      },
    ],
  },
  {
    id: 'cua-hang',
    icon: 'smartphone',
    tone: 'danger',
    steps: [
      {
        path: '/vendors/storefronts/brand',
        target: nav('/vendors/storefronts'),
      },
      {
        path: '/vendors/storefronts/brand',
        target: '[data-tour="brand-logo"]',
      },
      {
        path: '/vendors/storefronts/brand',
        target: '[data-tour="brand-domain"]',
      },
      { path: '/vendors/storefronts', target: '#color-palette' },
      { path: '/vendors/storefronts', target: '#typography' },
      {
        path: '/vendors/storefronts',
        target: '[data-tour="storefront-preview"]',
      },
      { path: '/vendors/storefronts', target: '[data-tour="header-actions"]' },
    ],
  },
  {
    id: 'bo-suu-tap',
    icon: 'hand-platter',
    tone: 'default',
    steps: [
      { path: '/vendors/collections', target: nav('/vendors/collections') },
      { path: '/vendors/collections', target: PAGE_ACTIONS },
      { path: '/vendors/collections', target: nav('/vendors/products') },
    ],
  },
  {
    id: 'don-hang',
    icon: 'notebook',
    tone: 'info',
    steps: [
      { path: '/vendors/orders', target: nav('/vendors/orders') },
      { path: '/vendors/orders', target: [ORDER_FILTER, 'select'] },
      { path: '/vendors/orders', target: ['table tbody tr', PAGE_HEADER] },
      { path: '/vendors/orders', target: PAGE_HEADER },
    ],
  },
  {
    id: 'dinh-ky',
    icon: 'repeat',
    tone: 'success',
    steps: [
      { path: '/vendors/pre-orders', target: nav('/vendors/pre-orders') },
      { path: '/vendors/pre-orders', target: [PRE_ORDER_FILTER, 'select'] },
      { path: '/vendors/pre-orders', target: PAGE_HEADER },
    ],
  },
  {
    id: 'doanh-thu',
    icon: 'chart',
    tone: 'warning',
    steps: [
      {
        path: '/vendors/statistics',
        target: [STATS_TABS, 'nav:has(a[href*="tab="])'],
      },
      { path: '/vendors/statistics', target: [STATS_RANGE, 'select'] },
      { path: '/vendors/wallet', target: nav('/vendors/wallet') },
      {
        path: '/vendors/wallet',
        target: [WALLET_FILTER, 'select', PAGE_HEADER],
      },
    ],
  },
  {
    id: 'thong-bao',
    icon: 'bell',
    tone: 'danger',
    steps: [
      { path: '/settings', target: '#notifications' },
      { path: '/settings', target: 'section[aria-labelledby="account-title"]' },
    ],
  },
];

function buildTours(texts: TourTexts): readonly Tour[] {
  return TOUR_LAYOUTS.map((layout) => {
    const text = texts[layout.id];
    return {
      ...layout,
      title: text.title,
      description: text.description,
      steps: layout.steps.map((step, index) => ({
        ...step,
        ...text.steps[index],
      })),
    };
  });
}

const TOURS_BY_LOCALE: Record<Locale, readonly Tour[]> = {
  vi: buildTours(VENDOR_TOUR_TEXT_VI),
  en: buildTours(VENDOR_TOUR_TEXT_EN),
};

export function vendorToursFor(locale: Locale): readonly Tour[] {
  return TOURS_BY_LOCALE[locale];
}

// Bản gốc tiếng Việt (id và số bước giống nhau ở mọi ngôn ngữ).
export const VENDOR_TOURS: readonly Tour[] = TOURS_BY_LOCALE.vi;

export function findTour(id: string, locale: Locale = 'vi'): Tour | undefined {
  return TOURS_BY_LOCALE[locale].find((tour) => tour.id === id);
}
