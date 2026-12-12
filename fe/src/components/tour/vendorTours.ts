import type { IconName } from '@/components/ui/Icon';

// Tour hướng dẫn kiểu "tooltip": làm tối màn hình, khoanh vùng một phần giao diện và giải thích.
// Nội dung lấy theo đúng cách app đang chạy (xem thêm components/vendor/help/vendorFaq.ts).
// Đổi giao diện các trang thì nhớ kiểm tra lại `target` ở đây.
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
  id: string;
  title: string;
  description: string;
  icon: IconName;
  tone: 'info' | 'success' | 'warning' | 'danger' | 'default';
  steps: readonly TourStep[];
}>;

const nav = (href: string) => `aside a[href="${href}"]`;
const PAGE_HEADER = '[data-tour="page-header"]';
const PAGE_ACTIONS = '[data-tour="page-actions"]';

export const VENDOR_TOURS: readonly Tour[] = [
  {
    id: 'lam-quen',
    title: 'Làm quen khu quản lý',
    description: 'Menu, đơn cần duyệt, các ô số liệu, tồn kho cần xử lý và nơi xem thông báo.',
    icon: 'store',
    tone: 'info',
    steps: [
      {
        path: '/vendors',
        title: 'Chào mừng tiệm mới!',
        body: 'Mất khoảng một phút để đi một vòng khu quản lý. Bấm "Tiếp" hoặc phím mũi tên phải để sang bước sau, Esc để thoát.',
      },
      {
        path: '/vendors',
        target: 'aside[aria-label="Điều hướng cửa hàng"]',
        title: 'Menu quản lý',
        body: 'Mọi việc của tiệm nằm ở đây: đơn hàng, đặt định kỳ, thống kê, ví, sản phẩm, tồn kho, bộ sưu tập và trang cửa hàng.',
      },
      {
        path: '/vendors',
        target: '[data-tour="vendor-pending-orders"]',
        title: 'Đơn cần duyệt',
        body: 'Tối đa 5 đơn hàng và đặt định kỳ đang chờ tiệm duyệt, hạn gần nhất lên trước; còn dưới 1 giờ thì hạn hiện màu đỏ. Bấm "Duyệt" để mở đơn.',
      },
      {
        path: '/vendors',
        target: '[data-tour="vendor-stats"]',
        title: 'Số liệu nhanh',
        body: 'Bốn ô đếm: số sản phẩm, hết hàng, sắp hết cần nhập và vượt mức tối đa. Bấm vào ô để mở danh sách tương ứng.',
      },
      {
        path: '/vendors',
        target: '[data-tour="vendor-attention"]',
        title: 'Cần xử lý',
        body: 'Tối đa 5 sản phẩm có tồn kho bất thường: hết hàng, sắp hết hoặc tồn quá nhiều, nặng nhất lên trước. Bấm vào tên để điều chỉnh tồn kho ngay.',
      },
      {
        path: '/vendors',
        target: 'button[aria-label^="Thông báo"]',
        title: 'Thông báo',
        body: 'Đơn mới, đặt định kỳ và cảnh báo kho hiện ở chuông này. Bật hay tắt từng nhóm ở Cài đặt.',
      },
      {
        path: '/vendors',
        target: [nav('/vendors/guide')],
        title: 'Cần giúp thêm?',
        body: 'Quay lại mục Hướng dẫn bất cứ lúc nào để chạy lại các tour và xem video. Câu hỏi cụ thể thì xem ở mục Hỏi đáp ngay bên dưới.',
      },
    ],
  },
  {
    id: 'san-pham',
    title: 'Đăng sản phẩm đầu tiên',
    description: 'Tên, giá bán, giá vốn, đơn vị, tồn kho ban đầu, bộ sưu tập và ảnh của một sản phẩm mới.',
    icon: 'cart',
    tone: 'success',
    steps: [
      {
        path: '/vendors/products',
        target: nav('/vendors/products'),
        title: 'Mục Sản phẩm',
        body: 'Danh sách mọi sản phẩm của tiệm. Từ đây bạn tìm, mở hoặc sửa sản phẩm.',
      },
      {
        path: '/vendors/products',
        target: PAGE_ACTIONS,
        title: 'Tạo sản phẩm',
        body: 'Bấm nút này để thêm một sản phẩm mới. Mình mở sẵn trang tạo sản phẩm ở bước sau.',
      },
      {
        path: '/vendors/products/new',
        target: '#product-title',
        highlight: 'section',
        title: 'Thông tin chung',
        body: 'Chọn thương hiệu, đặt tên sản phẩm. Slug tự điền theo tên và không được trùng; mô tả là tuỳ chọn.',
      },
      {
        path: '/vendors/products/new',
        target: '#product-price',
        highlight: 'section',
        title: 'Giá và đơn vị',
        body: 'Giá bán phải lớn hơn hoặc bằng giá vốn. Đơn vị là cách bạn bán: cái, hộp, kg… Hạn sử dụng là tuỳ chọn.',
      },
      {
        path: '/vendors/products/new',
        target: '#product-initial-stock',
        highlight: 'section',
        title: 'Tồn kho ban đầu',
        body: 'Nhập số lượng đang có để bán ngay khi tạo. Bỏ trống là 0 và khách chưa đặt được; mốc cảnh báo kho cài ở trang Tồn kho sau.',
      },
      {
        path: '/vendors/products/new',
        target: '[data-tour="product-collections"]',
        title: 'Bộ sưu tập',
        body: 'Tick các bộ sưu tập muốn đưa sản phẩm vào, không bắt buộc. Chỉ hiện bộ sưu tập của tiệm bạn; chưa có thì tạo ở mục Bộ sưu tập.',
      },
      {
        path: '/vendors/products/new',
        target: '[data-tour="product-images"]',
        title: 'Ảnh sản phẩm',
        body: 'Thêm vài ảnh thật rõ để khách dễ chọn. Ảnh là tuỳ chọn nhưng sản phẩm có ảnh bán tốt hơn hẳn.',
      },
      {
        path: '/vendors/products/new',
        target: '[data-tour="product-submit"]',
        title: 'Lưu sản phẩm',
        body: 'Bấm "Tạo sản phẩm" để lưu. Muốn nhập thêm, xuất bớt hay đặt mốc cảnh báo thì xem tour tồn kho tiếp theo nhé.',
      },
    ],
  },
  {
    id: 'ton-kho',
    title: 'Nhập và theo dõi tồn kho',
    description: 'Nhập thêm, xuất bớt và lọc sản phẩm sắp hết hàng.',
    icon: 'summary',
    tone: 'warning',
    steps: [
      {
        path: '/vendors/stocks',
        target: nav('/vendors/stocks'),
        title: 'Mục Tồn kho',
        body: 'Số lượng còn lại của từng sản phẩm. Khách đặt hàng thì kho tự trừ; đơn bị từ chối, quá hạn hoặc khách huỷ thì tự cộng lại.',
      },
      {
        path: '/vendors/stocks',
        target: ['[data-tour="stock-stats"]', PAGE_HEADER],
        title: 'Lọc theo trạng thái',
        body: 'Mỗi ô đếm số sản phẩm theo trạng thái kho. Bấm vào một ô để chỉ xem các sản phẩm đó.',
      },
      {
        path: '/vendors/stocks',
        target: ['table input[aria-label^="Số lượng điều chỉnh"]', PAGE_HEADER],
        highlight: 'td',
        title: 'Nhập thêm, xuất bớt',
        body: 'Ở dòng sản phẩm, gõ số lượng vào ô điều chỉnh rồi bấm + để nhập thêm hoặc − để xuất bớt.',
      },
      {
        path: '/vendors/stocks',
        target: ['table a[href^="/vendors/stocks/"]', PAGE_HEADER],
        title: 'Mốc cảnh báo',
        body: 'Bấm vào tên sản phẩm để mở chi tiết: đặt thẳng một con số mới và đặt mốc Tối thiểu, Cần nhập lại, Tối đa. Chạm mốc là bạn nhận thông báo.',
      },
    ],
  },
  {
    id: 'cua-hang',
    title: 'Trang trí cửa hàng',
    description: 'Logo, tên miền, màu sắc, phông chữ và trình chỉnh trang kéo thả.',
    icon: 'smartphone',
    tone: 'danger',
    steps: [
      {
        path: '/storefront/brand',
        target: nav('/vendors/storefronts'),
        title: 'Mục Storefront',
        body: 'Cửa hàng riêng của tiệm. Khi được duyệt, tiệm đã có sẵn một cửa hàng trống gồm trang chủ, trang Sản phẩm và trang chi tiết sản phẩm.',
      },
      {
        path: '/storefront/brand',
        target: '[data-tour="brand-logo"]',
        title: 'Logo',
        body: 'Tải logo của tiệm: PNG, JPG hoặc WebP, tối đa 5 MB.',
      },
      {
        path: '/storefront/brand',
        target: '[data-tour="brand-domain"]',
        title: 'Tên miền',
        body: 'Địa chỉ khách vào cửa hàng của bạn. Chọn tên ngắn, dễ nhớ; đổi tên miền thì các link cũ không vào được nữa. Xong bấm "Lưu thay đổi".',
      },
      {
        path: '/vendors/storefronts',
        target: '#color-palette',
        title: 'Màu sắc',
        body: 'Màu nền, chữ và màu thương hiệu của cửa hàng. Màu Primary dùng cho nút bấm và giá tiền.',
      },
      {
        path: '/vendors/storefronts',
        target: '#typography',
        title: 'Phông chữ',
        body: 'Phông và độ đậm cho tiêu đề và nội dung. Chỉnh xong bấm Save ở cuối cột.',
      },
      {
        path: '/vendors/storefronts',
        target: '[data-tour="storefront-preview"]',
        title: 'Trình chỉnh trang',
        body: 'Bấm vào bản xem trước để mở trình chỉnh trang ở tab mới: kéo thả ảnh bìa, đoạn giới thiệu, lưới sản phẩm… Video ở mục Hướng dẫn quay lại từng bước.',
      },
      {
        path: '/vendors/storefronts',
        target: '[data-tour="header-actions"]',
        title: 'Phiên bản',
        body: 'Phiên bản đang bật là bản khách thấy, sửa là khách thấy ngay khi lưu. Muốn thử mà không ảnh hưởng khách: Copy ra bản mới, sửa xong rồi Active.',
      },
    ],
  },
  {
    id: 'bo-suu-tap',
    title: 'Bộ sưu tập',
    description: 'Gom sản phẩm theo chủ đề để hiện trên trang cửa hàng.',
    icon: 'hand-platter',
    tone: 'default',
    steps: [
      {
        path: '/vendors/collections',
        target: nav('/vendors/collections'),
        title: 'Mục Bộ sưu tập',
        body: 'Bộ sưu tập gom sản phẩm theo chủ đề, ví dụ "Khuôn Trung Thu", để hiện trên trang cửa hàng. Mỗi tiệm có bộ sưu tập riêng, tiệm khác không thấy.',
      },
      {
        path: '/vendors/collections',
        target: PAGE_ACTIONS,
        title: 'Tạo bộ sưu tập',
        body: 'Đặt tên, slug, mô tả và tick "Đang hoạt động" để khách thấy.',
      },
      {
        path: '/vendors/collections',
        target: nav('/vendors/products'),
        title: 'Thêm sản phẩm vào bộ sưu tập',
        body: 'Làm từ phía sản phẩm: tick bộ sưu tập ngay lúc tạo sản phẩm, hoặc mở sản phẩm có sẵn và bấm "Thêm vào bộ sưu tập".',
      },
    ],
  },
  {
    id: 'don-hang',
    title: 'Duyệt đơn hàng',
    description: 'Tìm đơn chờ duyệt, duyệt hoặc từ chối món của tiệm.',
    icon: 'notebook',
    tone: 'info',
    steps: [
      {
        path: '/vendors/orders',
        target: nav('/vendors/orders'),
        title: 'Mục Đơn hàng',
        body: 'Đơn có sản phẩm của tiệm. Một đơn có thể gồm món của nhiều tiệm; mỗi tiệm chỉ duyệt món của mình.',
      },
      {
        path: '/vendors/orders',
        target: 'select[aria-label="Lọc đơn hàng"]',
        title: 'Đơn cần duyệt',
        body: 'Chọn "Cần tiệm duyệt" để chỉ xem đơn mới. Bạn có 12 giờ kể từ lúc khách đặt; quá hạn thì món của tiệm bị bỏ khỏi đơn.',
      },
      {
        path: '/vendors/orders',
        target: ['table tbody tr', PAGE_HEADER],
        title: 'Duyệt hoặc từ chối',
        body: 'Bấm "Duyệt" ở dòng đơn để mở đơn: kiểm tra món, ghi chú và địa chỉ giao. Không giao được thì nhập lý do và từ chối, kho tự cộng lại.',
      },
      {
        path: '/vendors/orders',
        target: PAGE_HEADER,
        title: 'Sau khi duyệt',
        body: 'Hệ thống tự tạo vận đơn Giao Hàng Nhanh. Tiệm chỉ cần chuẩn bị hàng; trạng thái giao do quản trị viên cập nhật.',
      },
    ],
  },
  {
    id: 'dinh-ky',
    title: 'Đặt định kỳ',
    description: 'Duyệt một lần cho cả đợt, hệ thống tự tạo đơn mỗi kỳ.',
    icon: 'repeat',
    tone: 'success',
    steps: [
      {
        path: '/vendors/pre-orders',
        target: nav('/vendors/pre-orders'),
        title: 'Mục Đặt định kỳ',
        body: 'Khách Baker đặt giao lặp lại mỗi tháng 1 hoặc 2 lần, kéo dài 1–12 tháng. Mỗi lần giao là một kỳ.',
      },
      {
        path: '/vendors/pre-orders',
        target: 'select[aria-label="Lọc đặt định kỳ"]',
        title: 'Lọc yêu cầu',
        body: 'Lọc yêu cầu đang chờ tiệm trả lời. Mở yêu cầu và bấm "Duyệt cho cả đợt": chỉ duyệt một lần.',
      },
      {
        path: '/vendors/pre-orders',
        target: PAGE_HEADER,
        title: 'Tới mỗi kỳ',
        body: '0 giờ ngày của kỳ, hệ thống tự tạo đơn đã xác nhận và trừ kho. Kho không được giữ trước, nên nhớ nhập đủ hàng trước ngày giao.',
      },
    ],
  },
  {
    id: 'doanh-thu',
    title: 'Thống kê và ví',
    description: 'Doanh thu, đơn hàng, đánh giá và tiền tiệm nhận được.',
    icon: 'chart',
    tone: 'warning',
    steps: [
      {
        path: '/vendors/statistics',
        target: 'nav[aria-label="Loại thống kê"]',
        title: 'Ba loại thống kê',
        body: 'Doanh thu (kèm sản phẩm bán chạy), Đơn hàng (thời gian duyệt, tỉ lệ duyệt/từ chối) và Đánh giá của khách.',
      },
      {
        path: '/vendors/statistics',
        target: 'select[aria-label="Khoảng thời gian"]',
        title: 'Khoảng thời gian',
        body: 'Chọn 7 ngày, 30 ngày, tháng này, năm nay hoặc tự chọn. Doanh thu chỉ tính đơn đã hoàn thành, theo ngày hoàn thành.',
      },
      {
        path: '/vendors/wallet',
        target: nav('/vendors/wallet'),
        title: 'Ví của tiệm',
        body: 'Khi đơn được xác nhận, phần tiệm nhận (trừ hoa hồng 5%) nằm ở "Đang chờ"; đơn hoàn thành thì chuyển sang "Số dư". Đơn COD cũng được tính.',
      },
      {
        path: '/vendors/wallet',
        target: ['select[aria-label="Lọc lịch sử tiền vào"]', PAGE_HEADER],
        title: 'Lịch sử tiền vào',
        body: 'Mỗi dòng có tiền hàng, hoa hồng và số tiệm nhận. Hiện chưa có chức năng rút tiền; ví dùng để theo dõi.',
      },
    ],
  },
  {
    id: 'thong-bao',
    title: 'Bật thông báo',
    description: 'Để không lỡ đơn mới, đặt định kỳ và cảnh báo kho.',
    icon: 'bell',
    tone: 'danger',
    steps: [
      {
        path: '/settings',
        target: '#notifications',
        title: 'Thông báo cho tiệm',
        body: 'Bật các nhóm "Đơn hàng của tiệm", "Đặt định kỳ của tiệm" và "Kho hàng", rồi bấm "Lưu tùy chọn". Thông báo hiện ở chuông trong app.',
      },
      {
        path: '/settings',
        target: 'section[aria-labelledby="account-title"]',
        title: 'Tài khoản',
        body: 'Đổi tên hiển thị, ảnh đại diện và email ở đây. Đổi mật khẩu thì hệ thống gửi link qua email.',
      },
    ],
  },
];

export function findTour(id: string): Tour | undefined {
  return VENDOR_TOURS.find((tour) => tour.id === id);
}
