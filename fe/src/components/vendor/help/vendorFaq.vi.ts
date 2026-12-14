import type { FaqSection } from './faqSearch';

// Hỏi đáp cho người bán. Mỗi câu trả lời viết theo đúng cách app đang chạy (nguồn trong code:
// localWork/VendorFAQ/FACTS.md). Đổi quy tắc ở backend thì nhớ sửa câu trả lời tương ứng ở đây.
// Thứ tự nhóm theo thanh bên khu vendor. Bản tiếng Anh ở vendorFaq.en.ts: sửa ở đây thì sửa cả bên đó
// (cùng id, đường dẫn, link, số bước — test components/vendor/help/__tests__/contentParity.test.ts kiểm).
export const VENDOR_FAQ_VI: readonly FaqSection[] = [
  {
    id: 'bat-dau',
    title: 'Bắt đầu',
    paths: ['/vendors'],
    items: [
      {
        id: 'viec-dau-tien',
        question: 'Mới mở tiệm, tôi nên làm gì trước?',
        answer: 'Làm theo thứ tự này để khách đặt được hàng:',
        steps: [
          'Tạo sản phẩm ở mục Sản phẩm (tên, giá bán, giá vốn, đơn vị, tồn kho ban đầu, ảnh).',
          'Nếu lúc tạo để trống tồn kho ban đầu thì tồn kho là 0 và khách chưa đặt được: nhập số lượng ở mục Tồn kho.',
          'Đặt tên miền và logo ở Storefront → Thương hiệu, rồi chỉnh trang cửa hàng ở Storefront → Tổng quan.',
          'Bật thông báo đơn hàng ở Cài đặt để không lỡ đơn mới.',
        ],
        links: [
          { label: 'Tạo sản phẩm', href: '/vendors/products/new' },
          { label: 'Tồn kho', href: '/vendors/stocks' },
        ],
      },
      {
        id: 'trang-tong-quan',
        question: 'Trang Tổng quan cho tôi biết gì?',
        answer:
          'Khung "Đơn cần duyệt" liệt kê tối đa 5 đơn hàng và đặt định kỳ đang chờ tiệm duyệt, hạn gần nhất lên trước (dưới 1 giờ thì hạn hiện màu đỏ). Bên dưới là bốn ô đếm: số sản phẩm, số sản phẩm hết hàng, sắp hết cần nhập, và vượt mức tối đa. Khung "Cần xử lý" liệt kê tối đa 5 sản phẩm có tồn kho bất thường (hết hàng, sắp hết, tồn quá nhiều), bấm vào để điều chỉnh tồn kho ngay.',
        links: [{ label: 'Mở Tổng quan', href: '/vendors' }],
      },
    ],
  },
  {
    id: 'don-hang',
    title: 'Đơn hàng',
    paths: ['/vendors/orders'],
    items: [
      {
        id: 'duyet-don',
        question: 'Làm sao duyệt một đơn mới?',
        answer:
          'Đơn mới nằm ở bộ lọc "Cần tiệm duyệt". Duyệt là nhận cả các món của tiệm trong đơn, không duyệt lẻ từng món được.',
        steps: [
          'Vào Đơn hàng, bấm "Duyệt" ở dòng đơn cần xử lý.',
          'Kiểm tra món, ghi chú của khách và địa chỉ "Giao tới".',
          'Bấm "Duyệt các món của tiệm".',
        ],
        links: [{ label: 'Đơn cần duyệt', href: '/vendors/orders' }],
      },
      {
        id: 'han-duyet',
        question: 'Tôi có bao lâu để duyệt đơn?',
        answer:
          '12 giờ kể từ lúc khách đặt; cột "Hạn duyệt" và đồng hồ đếm ngược trong đơn cho biết còn bao lâu. Quá hạn mà chưa trả lời thì các món của tiệm bị bỏ khỏi đơn (trạng thái "Quá hạn duyệt") và số lượng được trả lại kho.',
      },
      {
        id: 'tu-choi',
        question: 'Hết hàng hoặc không giao được thì từ chối thế nào?',
        answer:
          'Trong đơn, nhập "Lý do từ chối" (bắt buộc, tối đa 500 ký tự) rồi bấm "Từ chối các món của tiệm". Các món của tiệm bị bỏ khỏi đơn và số lượng tự cộng lại vào kho; món của tiệm khác trong cùng đơn không bị ảnh hưởng.',
      },
      {
        id: 'sua-so-luong-don',
        question: 'Tôi có sửa được số lượng hoặc giá món trong đơn không?',
        answer:
          'Không. Số lượng do khách chọn, giá được chốt lúc khách đặt. Nếu không đáp ứng được, hãy từ chối các món của tiệm kèm lý do để khách đặt lại.',
      },
      {
        id: 'giao-hang',
        question: 'Duyệt xong thì giao hàng thế nào? Đơn khi nào "Hoàn thành"?',
        answer:
          'Duyệt xong hệ thống tự tạo vận đơn (Giao Hàng Nhanh, có mã vận đơn, dự kiến 3 ngày) — xem ở khung "Giao hàng" trong đơn. Các bước lấy hàng, vận chuyển, giao hàng do quản trị viên cập nhật; tiệm không có nút giao hay hoàn thành. Khi vận đơn tới "Đã giao hàng" thì đơn chuyển sang "Hoàn thành".',
      },
      {
        id: 'nhieu-tiem',
        question: 'Vì sao đơn có món của tiệm khác?',
        answer:
          'Một đơn có thể gồm sản phẩm của nhiều tiệm. Mỗi tiệm chỉ duyệt hoặc từ chối món của mình. Đơn chờ tới khi mọi tiệm trả lời: có ít nhất một tiệm duyệt thì đơn thành "Đã xác nhận", tất cả từ chối thì thành "Bị từ chối".',
      },
      {
        id: 'khach-huy',
        question: 'Khách huỷ đơn thì sao?',
        answer:
          'Khách chỉ huỷ được khi đơn còn chờ duyệt. Đơn chuyển sang "Đã huỷ", số lượng tự trả lại kho, tiệm không cần làm gì. Đã duyệt rồi thì khách không huỷ được nữa.',
      },
      {
        id: 'loi-duyet',
        question:
          'Bấm duyệt thì báo "Đơn không còn chờ duyệt" hoặc "Đã quá hạn"?',
        answer:
          'Đơn đã đổi trạng thái trước khi bạn bấm: khách vừa huỷ, đơn đã được chốt, hoặc đã quá 12 giờ. Tải lại trang để xem trạng thái mới; không cần làm gì thêm.',
      },
    ],
  },
  {
    id: 'dat-dinh-ky',
    title: 'Đặt định kỳ',
    paths: ['/vendors/pre-orders'],
    items: [
      {
        id: 'la-gi',
        question: 'Đặt định kỳ là gì?',
        answer:
          'Khách Baker đặt giao lặp lại: "Mỗi tháng 1 lần" hoặc "Mỗi tháng 2 lần" (ngày bắt đầu và 14 ngày sau), kéo dài 1–12 tháng. Mỗi lần giao gọi là một kỳ.',
      },
      {
        id: 'duyet-dinh-ky',
        question: 'Duyệt đặt định kỳ thế nào?',
        answer:
          'Chỉ duyệt một lần cho cả đợt: mở yêu cầu và bấm "Duyệt cho cả đợt". Không đồng ý thì nhập lý do và bấm "Từ chối các món của tiệm" — món của tiệm bị bỏ khỏi mọi kỳ. Hạn trả lời cũng là 12 giờ.',
        links: [{ label: 'Yêu cầu đặt định kỳ', href: '/vendors/pre-orders' }],
      },
      {
        id: 'moi-ky',
        question: 'Tới mỗi kỳ tôi phải làm gì?',
        answer:
          'Không cần duyệt lại. 0 giờ ngày của kỳ, hệ thống tự tạo đơn ở trạng thái đã xác nhận (ghi "Đơn tạo tự động cho kỳ X/Y"), trừ kho và tạo vận đơn. Tiệm chỉ cần chuẩn bị hàng. Giá dùng đúng giá lúc khách đặt.',
      },
      {
        id: 'kho-dinh-ky',
        question: 'Duyệt định kỳ có giữ hàng trong kho không?',
        answer:
          'Không. Kho chỉ bị trừ lúc tạo đơn của từng kỳ. Nếu lúc đó không đủ hàng, món đó bị từ chối trong kỳ ("Không đủ hàng cho kỳ này") và khách không bị tính tiền. Nhớ nhập đủ kho trước ngày kỳ.',
        links: [{ label: 'Tồn kho', href: '/vendors/stocks' }],
      },
      {
        id: 'bo-qua-huy',
        question: 'Khách bỏ qua hoặc huỷ định kỳ thì sao?',
        answer:
          'Khách được bỏ qua một kỳ trước ngày của kỳ đó (trừ kỳ cuối cùng còn lại), hoặc huỷ cả đợt. Huỷ chỉ dừng các kỳ chưa tới; đơn của các kỳ đã tạo vẫn giữ nguyên.',
      },
    ],
  },
  {
    id: 'thong-ke',
    title: 'Thống kê',
    paths: ['/vendors/statistics'],
    items: [
      {
        id: 'doanh-thu-tinh',
        question: 'Doanh thu được tính thế nào?',
        answer:
          'Chỉ tính đơn "Hoàn thành", theo ngày hoàn thành. "Tiệm thực nhận" = doanh thu trừ hoa hồng sàn 5%. Đơn đã xác nhận nhưng chưa giao xong nằm ở ô "Đang giao (chưa tính)" — ô này không phụ thuộc khoảng ngày đang chọn.',
      },
      {
        id: 'khoang-ngay',
        question: 'Xem thống kê theo khoảng thời gian khác thế nào?',
        answer:
          'Chọn "7 ngày qua", "30 ngày qua", "Tháng này", "Năm nay" hoặc "Tự chọn khoảng ngày" (tối đa khoảng 3 năm). Khoảng tới 62 ngày thì biểu đồ theo ngày, dài hơn thì theo tháng.',
      },
      {
        id: 'cac-tab',
        question: 'Ba tab Doanh thu, Đơn hàng, Đánh giá khác nhau thế nào?',
        answer:
          'Doanh thu: tiền và 20 sản phẩm bán chạy nhất. Đơn hàng: số đơn nhận theo ngày đặt, thời gian duyệt trung bình, tỉ lệ duyệt/từ chối/quá hạn và số liệu đặt định kỳ (kỳ sắp tới, kỳ khách bỏ qua, kỳ tiệm thiếu hàng). Đánh giá: điểm trung bình, phân bố sao, lọc theo số sao hoặc sản phẩm.',
        links: [{ label: 'Mở Thống kê', href: '/vendors/statistics' }],
      },
    ],
  },
  {
    id: 'vi',
    title: 'Ví',
    paths: ['/vendors/wallet'],
    items: [
      {
        id: 'so-du',
        question: 'Tiền vào ví khi nào?',
        answer:
          'Tự động theo đơn: khi đơn được xác nhận, phần tiệm nhận (tiền hàng trừ hoa hồng 5%) nằm ở "Đang chờ (đơn đang giao)"; khi đơn "Hoàn thành" thì chuyển sang "Số dư". Đơn bị từ chối, quá hạn hoặc huỷ không tính.',
      },
      {
        id: 'cod',
        question: 'Đơn thanh toán khi nhận hàng (COD) có vào ví không?',
        answer: 'Có, đơn COD được tính giống đơn trả trước.',
      },
      {
        id: 'rut-tien',
        question: 'Tôi rút tiền thế nào?',
        answer:
          'Hiện chưa có chức năng rút tiền; ví chỉ dùng để theo dõi số tiền tiệm nhận được.',
      },
      {
        id: 'lich-su',
        question: 'Xem tiền của từng đơn ở đâu?',
        answer:
          'Bảng "Lịch sử tiền vào" trong Ví: lọc "Đang chờ" hoặc "Đã vào số dư", mỗi dòng có tiền hàng, hoa hồng và tiệm nhận; đơn của đặt định kỳ có nhãn "Định kỳ".',
        links: [{ label: 'Mở Ví', href: '/vendors/wallet' }],
      },
    ],
  },
  {
    id: 'san-pham',
    title: 'Sản phẩm',
    paths: ['/vendors/products'],
    items: [
      {
        id: 'tao-san-pham',
        question: 'Tạo sản phẩm mới thế nào?',
        answer:
          'Bấm "Tạo sản phẩm" rồi điền: Thương hiệu, Tên sản phẩm, Slug (tự điền theo tên, không được trùng), Giá bán, Giá vốn, Đơn vị (ví dụ cái, hộp, kg). Mô tả, hạn sử dụng, tồn kho ban đầu, bộ sưu tập và ảnh (tối đa 10 ảnh mỗi lần lưu) là tuỳ chọn. Tồn kho ban đầu bỏ trống là 0, khách chưa đặt được cho tới khi bạn nhập kho.',
        links: [{ label: 'Tạo sản phẩm', href: '/vendors/products/new' }],
      },
      {
        id: 'gia-ban-gia-von',
        question: 'Vì sao báo "Giá bán không được thấp hơn giá vốn"?',
        answer:
          'Giá bán phải lớn hơn hoặc bằng giá vốn. Sửa lại một trong hai số rồi lưu.',
      },
      {
        id: 'sua-san-pham',
        question: 'Sửa thông tin, thêm tag hoặc ghi chú cho sản phẩm ở đâu?',
        answer:
          'Mở sản phẩm: "Sửa sản phẩm" để đổi thông tin và ảnh; khung "Tag" và "Ghi chú" để thêm tag/ghi chú; "Thêm vào bộ sưu tập" để đưa vào bộ sưu tập. Đổi giá không ảnh hưởng đơn đã đặt.',
      },
      {
        id: 'an-san-pham',
        question: 'Tôi muốn tạm ngừng bán một sản phẩm?',
        answer:
          'Sản phẩm không có nút ẩn. Cách đơn giản là đưa tồn kho về 0 (khách không đặt được nữa), hoặc xoá sản phẩm nếu không bán nữa.',
        links: [{ label: 'Tồn kho', href: '/vendors/stocks' }],
      },
      {
        id: 'xoa-san-pham',
        question: 'Vì sao không xoá được sản phẩm?',
        answer:
          'Sản phẩm còn nằm trong đơn chưa xong (chờ duyệt hoặc đã xác nhận) hoặc trong đặt định kỳ chưa kết thúc thì không xoá được. Chờ các đơn đó xong rồi xoá. Xoá là xoá hẳn, không khôi phục được.',
      },
    ],
  },
  {
    id: 'ton-kho',
    title: 'Tồn kho',
    paths: ['/vendors/stocks'],
    items: [
      {
        id: 'nhap-kho',
        question: 'Làm sao nhập thêm hoặc xuất bớt hàng trong kho?',
        answer: 'Cách nhanh, ngay trong bảng Tồn kho:',
        steps: [
          'Ở dòng sản phẩm, nhập số lượng vào ô điều chỉnh nhanh.',
          'Bấm + để nhập thêm, hoặc − để xuất bớt.',
        ],
        links: [{ label: 'Mở Tồn kho', href: '/vendors/stocks' }],
      },
      {
        id: 'sua-so-luong',
        question: 'Tôi muốn sửa thẳng tồn kho thành một con số?',
        answer:
          'Mở chi tiết tồn kho của sản phẩm (bấm vào tên sản phẩm trong bảng):',
        steps: [
          'Ở khung "Điều chỉnh tồn kho", chọn "Cách điều chỉnh" là "Đặt số mới".',
          'Nhập số lượng mới.',
          'Bấm "Cập nhật".',
        ],
      },
      {
        id: 'kho-am',
        question: 'Vì sao báo "Tồn kho phải là số nguyên không âm"?',
        answer:
          'Số xuất bớt lớn hơn số đang có, hoặc bạn nhập số lẻ/số âm. Tồn kho luôn là số nguyên từ 0 trở lên.',
      },
      {
        id: 'tu-dong',
        question: 'Tồn kho tự thay đổi khi nào?',
        answer:
          'Khách đặt hàng thì trừ ngay. Đơn bị từ chối, quá hạn duyệt hoặc khách huỷ thì cộng lại. Đơn hoàn thành không đổi kho nữa. Đơn của đặt định kỳ trừ kho lúc tạo đơn mỗi kỳ.',
      },
      {
        id: 'moc-canh-bao',
        question: 'Đặt cảnh báo sắp hết hàng thế nào?',
        answer:
          'Trong chi tiết tồn kho, khung "Mốc cảnh báo" có ba mốc tuỳ chọn: "Tối thiểu", "Cần nhập lại", "Tối đa" — phải tăng dần. Bấm "Lưu các mốc". Khi kho chạm mốc hoặc hết hàng, bạn nhận thông báo (chuông) và sản phẩm hiện ở Tổng quan.',
      },
      {
        id: 'lich-su-kho',
        question: 'Có xem được lịch sử nhập xuất kho không?',
        answer:
          'Hiện chưa có; trang chỉ lưu số tồn kho hiện tại của mỗi sản phẩm.',
      },
    ],
  },
  {
    id: 'bo-suu-tap',
    title: 'Bộ sưu tập',
    paths: ['/vendors/collections'],
    items: [
      {
        id: 'tao-bst',
        question: 'Bộ sưu tập dùng để làm gì, tạo thế nào?',
        answer:
          'Bộ sưu tập gom sản phẩm theo chủ đề để hiện trên trang cửa hàng (Storefront). Mỗi tiệm có bộ sưu tập riêng, tiệm khác không thấy và không sửa được; slug chỉ cần không trùng trong tiệm mình. Tạo mới với Tên, Slug, Mô tả và tick "Đang hoạt động (hiển thị cho khách)" để khách thấy.',
        links: [{ label: 'Tạo bộ sưu tập', href: '/vendors/collections/new' }],
      },
      {
        id: 'them-sp-bst',
        question: 'Thêm sản phẩm vào bộ sưu tập ở đâu?',
        answer:
          'Từ phía sản phẩm, không phải từ bộ sưu tập: lúc tạo sản phẩm thì tick các bộ ở khung "Bộ sưu tập"; sản phẩm có sẵn thì mở sản phẩm, chọn bộ rồi bấm "Thêm vào bộ sưu tập".',
        links: [{ label: 'Danh sách sản phẩm', href: '/vendors/products' }],
      },
    ],
  },
  {
    id: 'storefront',
    title: 'Storefront (trang cửa hàng)',
    paths: ['/vendors/storefronts', '/storefront'],
    items: [
      {
        id: 'ten-mien',
        question: 'Đổi logo và tên miền cửa hàng ở đâu?',
        answer:
          'Storefront → Thương hiệu. Logo nhận PNG, JPG hoặc WebP tối đa 5 MB. Cửa hàng nằm ở địa chỉ /store/<tên miền>; đổi tên miền thì các link cũ sẽ không vào được nữa. Bấm "Lưu thay đổi". Tên thương hiệu không đổi được.',
        links: [{ label: 'Thương hiệu', href: '/vendors/storefronts/brand' }],
      },
      {
        id: 'chinh-trang',
        question: 'Chỉnh giao diện trang cửa hàng thế nào?',
        answer:
          'Khi được duyệt, tiệm đã có sẵn một cửa hàng trống gồm trang chủ, trang Sản phẩm và trang chi tiết sản phẩm. Storefront → Tổng quan: chỉnh màu và kiểu chữ ở cột bên phải rồi bấm Save. Bấm vào khung xem trước để mở trình chỉnh trang (kéo thả các khối). Xem video từng bước ở mục Hướng dẫn.',
        links: [
          { label: 'Storefront', href: '/vendors/storefronts' },
          { label: 'Video hướng dẫn', href: '/vendors/guide#tao-cua-hang' },
        ],
      },
      {
        id: 'phien-ban',
        question: 'Phiên bản (release) là gì? Khi nào khách thấy thay đổi?',
        answer:
          'Mỗi phiên bản là một bộ giao diện cửa hàng. Phiên bản đang bật (Activate) là bản khách thấy; sửa phiên bản đang bật thì khách thấy ngay khi lưu. Muốn thử mà không ảnh hưởng khách: Copy ra bản mới, sửa xong rồi Activate. Không xoá được phiên bản đang bật.',
      },
    ],
  },
  {
    id: 'cai-dat',
    title: 'Tài khoản và thông báo',
    paths: [],
    items: [
      {
        id: 'thong-bao',
        question: 'Làm sao nhận thông báo khi có đơn mới hoặc kho sắp hết?',
        answer:
          'Vào Cài đặt → Thông báo, bật các nhóm "Đơn hàng của tiệm", "Đặt định kỳ của tiệm", "Kho hàng" rồi bấm "Lưu tùy chọn". Thông báo hiện ở biểu tượng chuông trong app (chưa gửi qua email).',
        links: [{ label: 'Cài đặt', href: '/settings' }],
      },
      {
        id: 'mat-khau',
        question: 'Đổi email, mật khẩu ở đâu?',
        answer:
          'Cài đặt → Tài khoản. Đổi mật khẩu sẽ gửi link qua email (hiệu lực 15 phút). Tài khoản đăng nhập bằng Google thì không đổi email được.',
      },
    ],
  },
];
