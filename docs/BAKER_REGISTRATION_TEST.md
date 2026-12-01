# Test Register As Baker (đăng ký làm Baker)

> Mật khẩu mọi tài khoản: `Bakers@123`.
> Đổi tài khoản: menu tài khoản góc phải → **Đăng xuất** → đăng nhập lại.

## Chuẩn bị

```sh
cd be && npm run db:seed
cd .. && docker compose up -d --build backend frontend
```

| Tài khoản | Là ai |
|---|---|
| `minhanh@example.com` | Khách hàng, dùng để đăng ký Baker |
| `quochuy@example.com` | Khách hàng đang có **đơn đăng ký bán hàng chờ duyệt** |
| `lananh.baker@example.com` | Đã là Baker |
| `vendor.hoasen@example.com` | Vendor |

**Cách hoạt động:**
- Chỉ tài khoản **CUSTOMER** đăng ký được. Đọc thoả thuận, tick đồng ý là thành **BAKER ngay**, không cần admin duyệt.
- Baker vẫn dùng các trang của khách hàng (không có khu riêng), chỉ thêm tính năng **đặt định kỳ**.
- Baker không đăng ký bán hàng (mở tiệm) được, và không đổi lại thành khách hàng.

---

## Kịch bản 1: Khách hàng trở thành Baker (đăng nhập `minhanh`)

1. Thêm một món bất kỳ vào giỏ → **Đặt hàng**.
   ✅ Không có mục **Cách đặt**; đầu trang có dòng *"Muốn đặt hàng giao định kỳ mỗi tháng? Trở thành Baker"*.
2. Menu tài khoản → **Trở thành Baker** (hoặc bấm link ở bước 1).
   ✅ Trang có 3 ô lợi ích, danh sách 5 điều thoả thuận, ô tick và nút **Trở thành Baker** đang mờ.
3. Tick *"Tôi đã đọc và đồng ý các thoả thuận trên"*.
   ✅ Nút **Trở thành Baker** bấm được.
4. Bấm **Trở thành Baker**.
   ✅ Trang tải lại, hiện **Bạn đã là Baker!** kèm nút **Chọn món để đặt định kỳ** và **Đặt định kỳ của tôi**.
5. Menu tài khoản.
   ✅ Có **Đặt định kỳ**; không còn **Trở thành Baker** và **Đăng ký bán hàng**.
6. Giỏ hàng → **Đặt hàng**.
   ✅ Có mục **Cách đặt** (*Mua một lần* / *Đặt định kỳ*). Đặt định kỳ tiếp theo `docs/PREORDER_TEST.md`.

## Kịch bản 2: Đang có đơn đăng ký bán hàng chờ duyệt (đăng nhập `quochuy`)

1. Menu tài khoản → **Trở thành Baker** → tick đồng ý → **Trở thành Baker**.
   ✅ Báo *"Bạn đang có đơn đăng ký bán hàng chờ duyệt. Huỷ đơn đó ở trang Đăng ký bán hàng (hoặc đợi có kết quả) rồi đăng ký Baker."*, tài khoản vẫn là khách hàng.
2. Menu tài khoản → **Đăng ký bán hàng** → **Huỷ đơn** → xác nhận (hoặc admin từ chối đơn *Bếp Nhà Huy*), rồi làm lại bước 1.
   ✅ Thành Baker được.

## Kịch bản 3: Các trường hợp bị chặn

| Thử | Tài khoản | Kết quả đúng |
|---|---|---|
| Mở `/baker-registration` | `lananh.baker` | Hiện **Bạn đã là Baker!**, không có form |
| Mở `/baker-registration` | `vendor.hoasen`, `admin` | *"Chỉ tài khoản khách hàng mới đăng ký Baker được."* |
| Gọi `POST /api/users/me/baker` không gửi `{ "acceptTerms": true }` | khách hàng | 400 |
| Gọi `POST /api/users/me/baker` | Baker / vendor / admin | 403 |
| Mở `/vendor-application` sau khi đã thành Baker | Baker | *"Chỉ tài khoản khách hàng mới đăng ký bán hàng được."* |
