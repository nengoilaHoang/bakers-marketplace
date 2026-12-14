import type { VendorGuide } from './vendorGuides';

// Video hướng dẫn, bản tiếng Việt (bản gốc). Bản tiếng Anh ở vendorGuides.en.ts: cùng id, video và mốc thời gian
// (test components/vendor/help/__tests__/contentParity.test.ts kiểm).
export const VENDOR_GUIDES_VI: readonly VendorGuide[] = [
  {
    id: 'tao-cua-hang',
    title: 'Tạo cửa hàng',
    description:
      'Tiệm mới được duyệt đã có sẵn một cửa hàng trống. Video đi từ đầu đến cuối: đặt logo và tên miền, chọn màu và phông chữ, kéo thả ảnh bìa, lời giới thiệu, danh sách sản phẩm, rồi mở cửa hàng xem như khách.',
    duration: '3 phút',
    src: '/videos/storefront-tutorial.mp4',
    poster: '/videos/storefront-tutorial-poster.jpg',
    chapters: [
      { at: 6.7, title: 'Logo và tên miền' },
      { at: 24.7, title: 'Màu sắc và phông chữ' },
      { at: 46.7, title: 'Mở trình chỉnh trang, thêm ảnh bìa' },
      { at: 64.7, title: 'Đổi ảnh, chữ và nút bấm trên ảnh bìa' },
      { at: 99.7, title: 'Thêm đoạn giới thiệu' },
      { at: 119.7, title: 'Thêm danh sách sản phẩm' },
      { at: 142.7, title: 'Xem trên điện thoại và lưu' },
      { at: 165.2, title: 'Xem cửa hàng như khách' },
    ],
  },
];
