# Test module Đặt định kỳ (PreOrder)

> Mật khẩu mọi tài khoản: `Bakers@123`.
> Làm lần lượt từ kịch bản 1 tới 8. Đổi tài khoản: menu tài khoản góc phải → **Đăng xuất** → đăng nhập lại.

## Chuẩn bị

```sh
cd be && npm run db:seed        # xoá dữ liệu cũ, nạp dữ liệu mẫu
cd .. && docker compose up -d --build backend frontend
```

- DB chưa có bảng mới nhất (lỗi thiếu bảng khi seed) thì dựng lại: `cd be && npm run db:rollback -- --all && npm run db:migrate && npm run db:seed`. Rollback lỗi thì xoá DB `bakers_marketplace`, tạo lại rồi migrate + seed.
- Thanh toán dùng Stripe ở chế độ test: `be/.env` cần `STRIPE_SECRET_KEY`, `fe/.env` cần `NEXT_PUBLIC_STRIPE_PUBLISHABLE_KEY` (như phần thanh toán đơn thường).

Mở http://localhost:3000. Muốn làm lại từ đầu thì chạy lại `npm run db:seed`.

| Tài khoản | Là ai |
|---|---|
| `lananh.baker@example.com` | **Baker** Võ Lan Anh, tài khoản duy nhất đặt định kỳ được. Có sẵn 2 yêu cầu mẫu |
| `vendor.mattroi@example.com` | Tiệm **Sunrise Patisserie** (Bột mì số 8, Bột mì đa dụng, Đường cát…) |
| `vendor.hoasen@example.com` | Tiệm **Hoa Sen Bakery** (Đậu xanh, Bột bánh dẻo…) |
| `thaovy@example.com` | Khách thường, **không** đặt định kỳ được |
| `admin@example.com` | Admin (giao hàng) |

| Sản phẩm | Tiệm | Giá | Tồn kho |
|---|---|---|---|
| Bột Mì Số 8 Làm Bánh Bông Lan (Gói 1kg) | Sunrise | 38.000đ / gói 1kg | 180 |
| Đường Cát Trắng Tinh Luyện (Gói 1kg) | Sunrise | 28.000đ / gói 1kg | 300 |
| Đậu Xanh Cà Vỏ Hạt Đều (Túi 1kg) | Hoa Sen | 58.000đ / túi 1kg | 220 |
| Bột Bánh Dẻo Nếp Rang Chín (Gói 500g) | Hoa Sen | 45.000đ / gói 500g | 140 |

**Thẻ test Stripe:** số `4242 4242 4242 4242`, hạn bất kỳ trong tương lai (ví dụ `12/30`), CVC bất kỳ (ví dụ `123`).

**Cách hoạt động:**
- Baker gửi yêu cầu, chọn tần suất (mỗi tháng 1 hoặc 2 lần), số tháng, ngày giao kỳ đầu và **một thẻ đã lưu** để trả tiền mỗi kỳ.
- Mỗi tiệm duyệt phần của mình **một lần** cho cả đợt, hạn duyệt **1 tiếng** (chạy thật sẽ là 24 giờ).
- Tới mỗi kỳ (00:00 ngày giao, giờ VN), hệ thống tự tạo một đơn **Đã xác nhận** kèm vận đơn, trừ kho, rồi **trừ tiền vào thẻ đã chọn**. Tiệm không cần duyệt lại.
- Mỗi món trong đơn của kỳ có hoa hồng sàn **5%** như đơn thường. Đơn có hàng thì cộng phí giao **30.000đ**.
- Hệ thống kiểm tra mỗi **10 giây**, nên sau mỗi thao tác đợi khoảng 10 giây rồi tải lại trang.

---

## Kịch bản 1: Đặt định kỳ 2 tiệm → 1 duyệt, 1 từ chối → kỳ 1 tự tạo đơn và trừ tiền

**Bước 1. Baker gửi yêu cầu** (đăng nhập `lananh.baker`)

1. **Cửa hàng** → **Bột Mì Số 8 Làm Bánh Bông Lan (Gói 1kg)** → số lượng **2** → **Thêm vào giỏ**.
2. **Cửa hàng** → **Đậu Xanh Cà Vỏ Hạt Đều (Túi 1kg)** → số lượng **1** → **Thêm vào giỏ**.
3. Giỏ hàng → **Đặt hàng**.
   ✅ Có mục **Cách đặt** với 2 lựa chọn: *Mua một lần* / *Đặt định kỳ*.
4. Chọn **Đặt định kỳ**, rồi điền:
   - Tần suất **Mỗi tháng 2 lần**
   - Trong **1 tháng**
   - Ngày giao kỳ đầu là **hôm nay**
5. Điền địa chỉ như khi đặt đơn thường.
   ✅ Bên phải ghi **Mỗi kỳ (2 món)**, tạm tính **134.000đ** + phí giao **30.000đ**, **Số kỳ: 2**, **Dự kiến cả đợt 328.000đ**.
6. **Chọn phương thức thanh toán**.
   ✅ Có hộp xanh *"Đặt định kỳ trừ tiền tự động mỗi kỳ, nên cần chọn một thẻ quốc tế đã lưu…"*.
7. Bấm **Gửi đặt định kỳ** khi chưa chọn thẻ (hoặc chọn **Thẻ ATM / Ngân hàng nội địa (VNPAY)** hay **Mã QR (VNPAY-QR)**).
   ✅ Báo *"Đặt định kỳ cần một thẻ đã lưu để trừ tiền mỗi kỳ…"*, chưa gửi.
8. **Chọn phương thức thanh toán** → **Thẻ quốc tế** → **+ Thêm thẻ quốc tế mới** → nhập thẻ test → **Lưu thẻ** (đã có thẻ thì chọn luôn) → **Gửi đặt định kỳ**.
   ✅ Sang trang yêu cầu `DK-...`:
   - Trạng thái **Chờ tiệm duyệt**, có đồng hồ đếm ngược 1 tiếng.
   - **Lịch giao** có 2 kỳ: hôm nay và 14 ngày sau.
   - Cả 2 món ghi **Chờ tiệm duyệt**. Ô bên phải ghi *Thanh toán: Trừ vào thẻ đã lưu mỗi kỳ*.
   - Giỏ hàng không còn 2 món vừa đặt.

**Bước 2. Sunrise duyệt** (đăng nhập `vendor.mattroi`)

1. Menu trái **Đặt định kỳ** → lọc **Cần tiệm duyệt** → mở yêu cầu của *Võ Lan Anh*.
   ✅ Chỉ thấy món Bột mì số 8, có đồng hồ hạn duyệt và lịch 2 kỳ.
2. Bấm **Duyệt cho cả đợt**.
   ✅ Hiện *"Tiệm đã trả lời. Yêu cầu đang chờ các tiệm khác."*

**Bước 3. Hoa Sen từ chối** (đăng nhập `vendor.hoasen`)

1. **Đặt định kỳ** → **Cần tiệm duyệt** → mở yêu cầu của *Võ Lan Anh* → **Từ chối**.
2. Ghi lý do `Không nhận làm định kỳ` → xác nhận.

**Bước 4. Baker xem lại** (đăng nhập `lananh.baker`, đợi khoảng 10 giây)

✅ Menu tài khoản → **Đặt định kỳ** → mở yêu cầu:
- Trạng thái **Đang giao định kỳ**.
- Đậu xanh bị gạch, ghi **Tiệm từ chối** kèm lý do. **Mỗi kỳ** (tiền hàng) còn **76.000đ**.
- Kỳ 1 ghi **Đã tạo đơn**, có link **Đơn BM...**.
- Kỳ 2 ghi **Chưa tới** và **không có** nút *Bỏ qua kỳ này* (kỳ cuối còn lại không bỏ qua được).

**Bước 5. Mở đơn của kỳ 1** (bấm link **Đơn BM...**, ghi lại mã đơn)

✅ Đơn được tạo tự động:
- Trạng thái **Đã xác nhận**, không có đồng hồ hạn duyệt, không có nút huỷ.
- Dòng *"Đơn tạo tự động cho kỳ 1/2 của đặt định kỳ DK-..."*, nút **Xem đặt định kỳ** quay về yêu cầu.
- Chỉ có Bột mì số 8 ×2: tạm tính **76.000đ**, phí giao **30.000đ**, tổng **106.000đ**.
- Có mục **Theo dõi giao hàng** ở bước *Đã tạo vận đơn*.

**Bước 6. Kiểm tra tiền và hoa hồng** (thay `BM...` bằng mã đơn vừa ghi)

```sh
docker exec bakers_postgres psql -U bakers_admin -d bakers_marketplace -c "SELECT payment_method, payment_status, amount FROM payments WHERE order_id = (SELECT id FROM orders WHERE order_number = 'BM...');"
docker exec bakers_postgres psql -U bakers_admin -d bakers_marketplace -c "SELECT product_title, status, gross_amount, commission_rate, commission_amount, vendor_net_amount FROM order_items WHERE order_id = (SELECT id FROM orders WHERE order_number = 'BM...');"
```

✅ Kết quả:
- 1 dòng payment: `INTERNATIONAL_CARD`, số tiền `106000.00`, trạng thái `SUCCESSFUL` với thẻ test 4242.
- Bột mì số 8: `gross_amount` **76000**, `commission_rate` **5**, `commission_amount` **3800**, `vendor_net_amount` **72200**.

**Bước 7. Kiểm tra phía tiệm và admin**

1. `vendor.mattroi` → **Đơn hàng**: thấy đơn đó ở trạng thái **Đã xác nhận**. Mở ra có dòng *"…tiệm đã duyệt từ đầu nên không cần duyệt lại"*.
2. `vendor.mattroi` → **Tồn kho**: Bột mì số 8 còn **178** (đã trừ 2).
3. `admin` → **Giao hàng**: đơn này nằm đầu danh sách, giao như đơn thường.

---

## Kịch bản 2: Duyệt yêu cầu mẫu (dùng dữ liệu có sẵn)

1. `vendor.hoasen` → **Đặt định kỳ** → **Cần tiệm duyệt** → mở yêu cầu của *Võ Lan Anh* (Bột mì số 8 ×20 + Đậu xanh ×5).
   ✅ Chỉ thấy Đậu xanh ×5, **Tiền phần của tiệm mỗi kỳ 290.000đ**. Lịch sử có dòng *"Sunrise Patisserie đã duyệt 1 món"*.
2. Bấm **Duyệt cho cả đợt**.
3. `lananh.baker` mở yêu cầu đó.
   ✅ Trạng thái **Đã duyệt, chờ bắt đầu**, **Mỗi kỳ 1.050.000đ**, 3 kỳ (mỗi tháng 1 lần), kỳ đầu sau 3 ngày. Chưa kỳ nào có đơn.

## Kịch bản 3: Bỏ qua kỳ (dùng yêu cầu mẫu đang giao)

Đăng nhập `lananh.baker` → **Đặt định kỳ** → mở yêu cầu **Đang giao định kỳ** (Đường cát ×30 + Bột bánh dẻo ×6).

✅ Có sẵn:
- 4 kỳ, mỗi tháng 2 lần.
- Kỳ 1 **Đã tạo đơn**, đơn đó ở trạng thái **Hoàn thành**.
- Kỳ 3 **Bỏ qua**.
- Kỳ 2 và 4 **Chưa tới**; kỳ 2 có nhãn **Kỳ tới**.
- Khung bên phải có **Bỏ qua kỳ: Còn 1/2 lượt** (được bỏ tối đa ⌈4/3⌉ = 2 kỳ).

1. Ở kỳ 2 bấm **Bỏ qua kỳ này** → **Bỏ qua kỳ này**.
   ✅ Báo *"Đã bỏ qua kỳ 2 (…)"*. Kỳ 2 thành **Bỏ qua**, kỳ 4 thành **Kỳ tới**. Lịch sử có *"Bỏ qua kỳ 2"*.
2. ✅ Kỳ 4 **không có** nút bỏ qua, vì đây là kỳ cuối còn lại. Khung bên phải ghi **Còn 0/2 lượt**.

**Giới hạn số kỳ bỏ qua:** tối đa một phần ba số kỳ, làm tròn lên, ít nhất 1 kỳ (2 kỳ → 1, 3 → 1, 4–6 → 2, 12 → 4). Hết lượt thì nút **Bỏ qua kỳ này** ẩn đi; gọi API trực tiếp thì nhận lỗi `SKIP_LIMIT` *"Bạn đã bỏ qua 2/2 kỳ, đủ số kỳ được bỏ qua của đặt định kỳ này."*. Form đặt định kỳ ở trang thanh toán cũng ghi trước *"bạn có thể bỏ qua tối đa N kỳ"*.

## Kịch bản 4: Huỷ cả yêu cầu (đăng nhập `lananh.baker`)

1. **Cửa hàng** → **Đường Cát Trắng Tinh Luyện (Gói 1kg)** → **Mua ngay** → **Đặt hàng** → **Đặt định kỳ**: mỗi tháng 1 lần, 3 tháng, bắt đầu **ngày mai** → chọn thẻ đã lưu → **Gửi đặt định kỳ**.
2. Ở kỳ 2 bấm **Bỏ qua kỳ này** → xác nhận.
3. Bấm **Huỷ đặt định kỳ** → ghi lý do `Tiệm tạm nghỉ` → **Huỷ đặt định kỳ**.
   ✅ Trạng thái **Đã huỷ**:
   - Kỳ 1 và 3 thành **Đã huỷ**, kỳ 2 giữ **Bỏ qua**.
   - Không còn nút huỷ, không còn nút bỏ qua.
   - Lịch sử có *"Tiệm tạm nghỉ · Huỷ 2 kỳ chưa tới"*.
4. `vendor.mattroi` mở yêu cầu này.
   ✅ Trạng thái **Đã huỷ**, không còn nút duyệt.

## Kịch bản 5: Hết hạn duyệt

**a) Một tiệm duyệt, tiệm kia im lặng**

1. `lananh.baker` đặt định kỳ **Bột mì số 8 ×1** + **Đậu xanh ×1**, bắt đầu **ngày mai**, chọn thẻ đã lưu.
2. `vendor.mattroi` **duyệt**. `vendor.hoasen` **không làm gì**.
3. Cho hết hạn ngay (**Mẹo 2** bên dưới, khỏi đợi 1 tiếng) → `lananh.baker` mở lại yêu cầu.
   ✅ Kết quả:
   - Trạng thái **Đã duyệt, chờ bắt đầu**.
   - Đậu xanh ghi **Tiệm không phản hồi**, bị gạch. **Mỗi kỳ** còn **38.000đ**.
   - Lịch sử có *"Hết hạn duyệt: Hoa Sen Bakery không phản hồi 1 món"*.
4. `vendor.hoasen` mở yêu cầu đó.
   ✅ Thấy *"Tiệm không duyệt trước hạn…"*, không còn nút duyệt.

> Không muốn tạo mới: yêu cầu mẫu `DK-…` *Bột mì số 8 ×20 + Đậu xanh ×5* đang đúng tình huống này (Sunrise đã duyệt, Hoa Sen chưa). Dùng Mẹo 2 với mã của nó; khi đó **Mỗi kỳ** còn **760.000đ** và yêu cầu này không dùng cho kịch bản 2 được nữa.

**b) Không tiệm nào duyệt**

1. `lananh.baker` đặt định kỳ **Đường cát ×5**, bắt đầu ngày mai. Không tiệm nào duyệt.
2. Cho hết hạn ngay (**Mẹo 2**).
   ✅ Yêu cầu thành **Quá hạn duyệt**, có thông báo hết hạn. Mọi kỳ **Đã huỷ**.

## Kịch bản 6: Thiếu hàng ở một kỳ

1. `lananh.baker` đặt định kỳ **Bột mì số 8 ×100** (kho có 180, đủ cho 1 kỳ nhưng không đủ 2 kỳ): mỗi tháng 2 lần, 1 tháng, bắt đầu **hôm nay**. `vendor.mattroi` duyệt.
   ✅ Kỳ 1 tạo đơn **Đã xác nhận** (tổng 3.830.000đ, đã trừ tiền thẻ), tồn kho Bột mì số 8 giảm 100 (còn 80).
2. Cho kỳ 2 tới ngày ngay (**Mẹo 1** bên dưới).
   ✅ Đơn kỳ 2 có:
   - Trạng thái **Bị từ chối**.
   - Bột mì số 8 ghi **Tiệm từ chối**, lý do *"Không đủ hàng cho kỳ này"*.
   - Tổng **0đ** (không tính phí giao), không có vận đơn, tồn kho không đổi.
   - **Không trừ tiền**: bảng `payments` không có dòng nào cho đơn này (lệnh ở Bước 6 kịch bản 1).
3. Mở lại yêu cầu.
   ✅ Trạng thái **Đã xong**, vì kỳ 2 là kỳ cuối.

## Kịch bản 7: Thẻ không hợp lệ

Gửi yêu cầu bằng API với id thẻ không phải của mình (ví dụ id thẻ của tài khoản khác, hoặc một uuid bất kỳ) trong `defaultPaymentMethod`.
✅ BE trả **400** `INVALID_PAYMENT_METHOD`; trang Đặt hàng hiện *"Thẻ đã chọn không dùng được cho đặt định kỳ…"*.

## Kịch bản 8: Các trường hợp bị chặn

| Thử | Tài khoản | Kết quả đúng |
|---|---|---|
| Thêm món vào giỏ → **Đặt hàng** | `thaovy` | Không có mục **Cách đặt**, chỉ đặt đơn thường |
| Gửi đặt định kỳ khi chưa chọn thẻ đã lưu | `lananh.baker` | Báo *"Đặt định kỳ cần một thẻ đã lưu…"*, không gửi |
| Ô ngày giao kỳ đầu | `lananh.baker` | Không chọn được ngày trước hôm nay hay quá 60 ngày sau |
| **Sản phẩm** → xoá **Đường Cát Trắng Tinh Luyện (Gói 1kg)** | `vendor.mattroi` | Báo *"Không thể xoá … vì vẫn còn đơn hàng hoặc đặt định kỳ chưa xong…"* (Đường cát nằm trong yêu cầu mẫu đang giao) |
| Bấm **Duyệt** khi yêu cầu vừa quá hạn (trước khi trang kịp tải lại) | vendor | Báo *"Đã quá hạn duyệt yêu cầu này…"* |
| Mở yêu cầu **Đã xong** / **Đã huỷ** / **Quá hạn duyệt** | `lananh.baker` | Không có nút huỷ, không có nút bỏ qua |

---

## Mẹo

Lấy 8 ký tự sau `DK-` của yêu cầu, viết **chữ thường**, thay vào `abcd1234` ở các lệnh dưới. Khoảng 10 giây sau tải lại trang là thấy kết quả.

**Mẹo 1. Cho kỳ tiếp theo tới ngày ngay:**

```sh
docker exec bakers_postgres psql -U bakers_admin -d bakers_marketplace -c "UPDATE pre_order_cycles SET scheduled_at = now() WHERE id = (SELECT id FROM pre_order_cycles WHERE current_status = 'SCHEDULED' AND pre_order_request_id::text LIKE 'abcd1234%' ORDER BY cycle_number LIMIT 1);"
```

**Mẹo 2. Cho yêu cầu hết hạn duyệt ngay** (khỏi đợi 1 tiếng):

```sh
docker exec bakers_postgres psql -U bakers_admin -d bakers_marketplace -c "UPDATE pre_order_requests SET approval_deadline = now() WHERE id::text LIKE 'abcd1234%';"
```

## Lưu ý

- **Hạn duyệt:** chỉnh ở `PRE_ORDER_APPROVAL_WINDOW_MINUTES` trong `be/src/models/pre-orders/pre-orders.model.ts`. Đang để 60 (1 tiếng); chạy thật thì đổi thành `24 * 60`. Sửa xong chạy `docker compose up -d --build backend`.
- **Giá:** mọi kỳ tính theo giá lúc gửi yêu cầu. **Tồn kho:** gửi yêu cầu chưa trừ kho; mỗi kỳ trừ kho lúc tạo đơn.
- **Thanh toán:** chỉ nhận thẻ đã lưu của chính Baker (`defaultPaymentMethod`). Trừ tiền lỗi thì đơn của kỳ vẫn giữ, lỗi chỉ ghi ở log backend.
- **Hoa hồng:** cùng công thức với đơn thường, nằm ở `be/src/utils/order-amounts.ts` (`PLATFORM_COMMISSION_PERCENT = 5`).
