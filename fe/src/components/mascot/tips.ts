import type { MascotPrefs } from './prefs';

// Mẹo Kiến nói theo trang. Chỉ nhắc tới thứ đang có trên trang đó; ≤ 12 từ, không emoji.
// Key có "/" ở cuối khớp mọi trang con; key khác chỉ khớp đúng đường dẫn. '*' dùng khi hết mẹo riêng.
export const TIPS: Record<string, string[]> = {
  '/': [
    'Bấm "Tạo" để chia sẻ thành quả của bạn nha.',
    'Bấm "Lưu" để đọc lại bài hay trong trang cá nhân.',
    'Bấm vào tag để xem các bài cùng chủ đề.',
  ],
  '/recipes': [
    'Có sẵn nguyên liệu? Tìm công thức theo nguyên liệu nha.',
    'Bấm biểu tượng lưu để cất công thức vào sổ tay.',
    'Bấm vào món để xem nguyên liệu và cách làm.',
  ],
  '/recipes/': [
    'Bấm "Từng bước" để Kiến đi cùng bạn nha.',
    'Đánh dấu nguyên liệu đã có cho khỏi quên nè.',
    'Thiếu đồ? Kéo xuống cuối để mua nguyên liệu và dụng cụ.',
    'Làm xong nhớ để lại đánh giá cho người viết nha.',
  ],
  '/recipes/search': [
    'Chọn dụng cụ và nguyên liệu bạn đang có nha.',
    'Thiếu một chút vẫn được, Kiến tìm món gần đúng giúp bạn.',
    'Gõ tên món nếu bạn đã biết mình muốn làm gì.',
  ],
  '/recipes/new': [],
  '/recipes/[id]/edit': [],
  '/products': [
    'Bấm vào sản phẩm để xem chi tiết và tiệm bán.',
    'Kéo xuống cuối để tải thêm sản phẩm nha.',
    'Mua nhiều tiệm cùng lúc vẫn chung một giỏ nè.',
  ],
  '/products/': [
    'Bấm "Xem cửa hàng" để ghé tiệm riêng của họ.',
    'Xem đánh giá của người mua trước khi chọn nha.',
    'Chỉnh số lượng rồi thêm vào giỏ là xong.',
  ],
  '/cart': [
    'Kiểm tra số lượng từng món trước khi đặt nha.',
    'Giỏ hàng được giữ lại trên máy này cho bạn.',
    'Món có nhãn "Hết hàng" thì tạm chưa mua được.',
  ],
  '/orders': [
    'Bấm vào đơn để xem tiệm đã xác nhận chưa.',
    'Đơn hoàn thành rồi thì đánh giá món giúp tiệm nha.',
    '"Chờ xác nhận" nghĩa là tiệm chưa duyệt đơn đó.',
  ],
  '/pre-orders': ['Bấm vào yêu cầu để xem lịch các kỳ giao nha.'],
  '/pre-orders/': ['Bận kỳ nào thì bỏ qua kỳ đó, kỳ sau vẫn giao.'],
  '/spending': ['Bấm "Mua lại" là món quen vào giỏ ngay nè.'],
  '/posts/new': [],
  '/posts/[id]/edit': [],
  '/posts/': ['Bấm "Lưu" để đọc lại trong Trang của tôi nè.'],
  '/notifications': ['Tắt bớt loại thông báo trong Cài đặt nha.'],
  '*': [
    'Rây bột trước khi trộn để bánh không vón nè.',
    'Trứng để nhiệt độ phòng sẽ đánh bông tốt hơn.',
    'Làm nóng lò trước khoảng 10 phút nha bạn.',
    'Bơ mềm vừa, ấn tay thấy lõm là trộn được rồi.',
    'Cân nguyên liệu bằng cân sẽ chuẩn hơn đo bằng cốc.',
  ],
};

function routeKey(pathname: string): string | null {
  let best: string | null = null;
  for (const key of Object.keys(TIPS)) {
    if (key === '*') continue;
    const match = key.endsWith('/') && key !== '/' ? pathname.startsWith(key) : pathname === key;
    if (match && (best === null || key.length > best.length)) best = key;
  }
  return best;
}

const MAX_PER_DAY = 3;

// Chọn một mẹo cho trang: ưu tiên mẹo của trang, hết thì mẹo chung; không lặp mẹo đã xem;
// tối đa 3 mẹo mỗi ngày. Trả về prefs mới để lưu lại.
export function pickTip(pathname: string, prefs: MascotPrefs, today: string): { tip: string | null; next: MascotPrefs } {
  const sameDay = prefs.tipsDay === today;
  const shownToday = sameDay ? prefs.tipsToday : 0;
  if (shownToday >= MAX_PER_DAY) return { tip: null, next: prefs };

  const key = routeKey(pathname);
  const pool = [...(key ? TIPS[key] : []), ...TIPS['*']];
  const tip = pool.find((t) => !prefs.tipsSeen.includes(t)) ?? null;
  if (!tip) return { tip: null, next: prefs };

  return {
    tip,
    next: { ...prefs, tipsSeen: [...prefs.tipsSeen, tip], tipsDay: today, tipsToday: shownToday + 1 },
  };
}
