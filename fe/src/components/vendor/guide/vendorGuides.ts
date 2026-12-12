// Video hướng dẫn cho người bán (trang /vendors/guide). File video nằm trong public/videos.
// Video tạo cửa hàng quay bằng localWork/demo-video (reset.sh + record.cjs); quay lại thì nhớ
// sửa thời lượng và mốc thời gian các bước bên dưới.
export type GuideChapter = Readonly<{
  // Giây bắt đầu trong video (lúc chú thích "Bước n" đầu tiên hiện ra).
  at: number;
  title: string;
}>;

export type VendorGuide = Readonly<{
  id: string;
  title: string;
  description: string;
  duration: string;
  src: string;
  poster: string;
  chapters: readonly GuideChapter[];
}>;

export const GUIDE_PATH = '/vendors/guide';

export const VENDOR_GUIDES: readonly VendorGuide[] = [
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

export function formatTime(seconds: number): string {
  const m = Math.floor(seconds / 60);
  const s = Math.floor(seconds % 60);
  return `${m}:${String(s).padStart(2, '0')}`;
}
