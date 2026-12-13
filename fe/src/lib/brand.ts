import viCommon from '@/i18n/messages/vi/common.json';

// Thông tin thương hiệu dùng chung cho header, footer, logo, tiêu đề trang.
// Tên là tên riêng, không dịch. Khẩu hiệu hiển thị theo ngôn ngữ: dùng t('brand.tagline') của
// namespace common; `tagline` ở đây chỉ là bản tiếng Việt, giữ cho chỗ cũ.
export const BRAND = {
  name: 'Bakers Marketplace',
  wordmark: 'BAKERS MARKETPLACE',
  tagline: viCommon.brand.tagline,
} as const;
