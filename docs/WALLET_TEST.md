# Test Ví của tiệm (View Wallet)

> Mật khẩu mọi tài khoản: `Bakers@123`. Đổi tài khoản: menu tài khoản góc phải → **Đăng xuất** → đăng nhập lại.

## Chuẩn bị

Có migration mới (`20261204100000_vendor_wallet_sync`), chỉ cần chạy tiếp, không phải dựng lại DB:

```sh
cd be
npm run db:migrate
npm run db:seed                 # tuỳ chọn: làm lại dữ liệu mẫu để số liệu khớp bảng dưới
cd .. && docker compose up -d --build backend frontend
```

| Tài khoản | Là ai |
|---|---|
| `vendor.mattroi@example.com` | Tiệm **Sunrise Patisserie** |
| `vendor.hoasen@example.com` | Tiệm **Hoa Sen Bakery** |
| `thaovy@example.com` | Khách chưa có đơn, dùng để đặt đơn mới |
| `admin@example.com` | Admin (giao hàng) |

**Cách tính:**
- Tiền của tiệm trong một đơn = tiền các món **tiệm đã duyệt** − **5% hoa hồng sàn** (ví dụ Bột mì số 8 38.000đ → tiệm nhận **36.100đ**).
- Đơn **Đã xác nhận** (đang giao) → tiền nằm ở **Đang chờ**.
- Đơn **Hoàn thành** (giao xong) → tiền chuyển sang **Số dư**.
- Các trạng thái khác không tính: **Chờ xác nhận**, **Bị từ chối**, **Quá hạn duyệt**, **Đã huỷ**. Món bị tiệm từ chối hoặc tiệm không phản hồi cũng không tính.
- Đơn **trả tiền mặt (COD)** tính như đơn trả online.
- Đơn tự tạo từ **đặt định kỳ** cũng tính, có nhãn **Định kỳ**.
- Chưa có rút tiền: không có nút rút, tổng đã rút luôn là 0.

Số liệu ngay sau khi chạy seed (chưa thao tác gì):

| Tiệm | Số dư | Đang chờ |
|---|---|---|
| Sunrise Patisserie | 6.541.700 VND | 630.800 VND |
| Hoa Sen Bakery | 14.820.000 VND | 3.589.100 VND |

---

## Kịch bản 1: Xem ví (đăng nhập `vendor.mattroi`)

1. Menu trái → **Ví** (nằm dưới **Thống kê**).
   ✅ Có 2 ô **Số dư** và **Đang chờ (đơn đang giao)**, đúng số ở bảng trên. Dưới 2 ô có đoạn giải thích cách tính và giờ cập nhật lần cuối.
2. Khung **Lịch sử tiền vào**.
   ✅ Mỗi dòng là một đơn: mã đơn, số món, trạng thái (**Đang chờ** / **Đã vào số dư**), tiền hàng, hoa hồng (−5%), tiệm nhận (+), thời gian (*Được duyệt* hoặc *Giao thành công*). Mới nhất ở trên, 10 dòng mỗi trang, có phân trang.
3. Lọc **Đang chờ (đơn đang giao)**.
   ✅ Chỉ còn dòng **Đang chờ**. Cộng cột **Tiệm nhận** của các dòng này bằng ô **Đang chờ**. URL có `?view=PENDING` (F5 vẫn giữ).
4. Lọc **Đã vào số dư**.
   ✅ Chỉ còn dòng **Đã vào số dư**. Cộng cột **Tiệm nhận** qua các trang bằng ô **Số dư**.
5. Bấm một mã đơn.
   ✅ Mở trang chi tiết đơn của tiệm.
6. So với **Thống kê** → tab **Doanh thu**, chọn khoảng chứa mọi đơn đã giao (ví dụ **Năm nay**).
   ✅ Ô **Tiệm thực nhận** bằng **Số dư** của ví.

## Kịch bản 2: Tiền đi theo đơn: chờ duyệt → đang giao → hoàn thành

Ghi lại **Số dư** và **Đang chờ** của `vendor.mattroi` trước khi làm.

**Bước 1. Khách đặt đơn COD** (đăng nhập `thaovy`)

1. **Cửa hàng** → **Bột Mì Số 8 Làm Bánh Bông Lan (Gói 1kg)** → số lượng **2** → **Mua ngay** → **Đặt hàng**, giữ phương thức thanh toán mặc định (tiền mặt).
2. `vendor.mattroi` mở **Ví**.
   ✅ **Chưa đổi**: đơn còn **Chờ xác nhận** thì chưa tính.

**Bước 2. Tiệm duyệt** (đăng nhập `vendor.mattroi`)

1. **Đơn hàng** → **Cần tiệm duyệt** → mở đơn của *Phạm Thảo Vy* → **Duyệt**.
2. Mở **Ví**.
   ✅ **Đang chờ** tăng **72.200 VND** (76.000 − 3.800 hoa hồng). **Số dư** không đổi.
   ✅ Dòng đầu **Lịch sử tiền vào** là đơn vừa duyệt: *Đang chờ*, tiền hàng 76.000, hoa hồng −3.800, tiệm nhận +72.200, *Được duyệt*.

**Bước 3. Admin giao hàng** (đăng nhập `admin`)

1. **Giao hàng** → **Cập nhật** ở đơn của *Phạm Thảo Vy* → bấm lần lượt tới **Đã giao hàng**.
2. `vendor.mattroi` mở lại **Ví**.
   ✅ **Đang chờ** giảm **72.200**, **Số dư** tăng **72.200**.
   ✅ Dòng của đơn đó đổi thành *Đã vào số dư*, thời gian *Giao thành công*.

## Kịch bản 3: Đơn 2 tiệm, mỗi tiệm chỉ nhận phần của mình

1. `thaovy` đặt **Bột Mì Số 8 Làm Bánh Bông Lan (Gói 1kg) ×1** (Sunrise) + **Đậu Xanh Cà Vỏ Hạt Đều (Túi 1kg) ×1** (Hoa Sen).
2. `vendor.mattroi` **Duyệt**.
   ✅ Ví Sunrise **chưa đổi**: đơn vẫn **Chờ xác nhận** vì Hoa Sen chưa trả lời.
3. `vendor.hoasen` **Từ chối** (ghi lý do bất kỳ).
   ✅ Đơn thành **Đã xác nhận**:
   - Ví Sunrise: **Đang chờ** tăng **36.100**.
   - Ví Hoa Sen: **không đổi**, vì món bị từ chối không tính.

> Làm lại với Hoa Sen **Duyệt** thay vì từ chối: Đang chờ của Hoa Sen tăng **55.100** (58.000 − 2.900).

## Kịch bản 4: Những đơn không vào ví

| Làm gì | Kết quả ở ví |
|---|---|
| `thaovy` đặt đơn rồi **Huỷ đơn** khi còn chờ duyệt | Không đổi |
| Cả 2 tiệm **Từ chối** đơn mẫu của *Trần Bảo Ngọc* (xem `docs/ORDER_MODULE_TEST.md`, kịch bản 3) | Không đổi |
| Đơn **Quá hạn duyệt** (tiệm không trả lời trước hạn 12 giờ; muốn thử nhanh thì giảm `ORDER_APPROVAL_WINDOW_MINUTES` trong `be/src/models/orders/orders.model.ts`) | Không đổi, kể cả với tiệm đã duyệt nếu đơn không còn món nào được duyệt |
| Một tiệm duyệt, tiệm kia để quá hạn | Chỉ tiệm đã duyệt được cộng **Đang chờ** khi đơn tự chuyển **Đã xác nhận** |

## Kịch bản 5: Đơn từ đặt định kỳ

Làm theo `docs/PREORDER_TEST.md` tới lúc hệ thống tự tạo đơn cho một kỳ (yêu cầu đã được tiệm duyệt).

✅ Ví của tiệm: **Đang chờ** tăng phần tiền của kỳ đó. Dòng mới trong **Lịch sử tiền vào** có nhãn **Định kỳ**.
✅ Admin giao xong đơn của kỳ → tiền chuyển sang **Số dư** như đơn thường.

## Kịch bản 6: Tiệm mới và phân quyền

1. Tiệm vừa được duyệt từ đơn đăng ký bán hàng (xem `docs/VENDOR_APPLICATION_TEST.md`) mở **Ví**.
   ✅ **Số dư** và **Đang chờ** đều **0 VND**, lịch sử báo *"Chưa có tiền vào ví"*.
2. Đăng nhập khách (`thaovy`) rồi mở `http://localhost:3000/vendors/wallet`.
   ✅ Không xem được ví (bị chặn như các trang vendor khác).
3. Mỗi tiệm chỉ thấy ví của mình: `vendor.hoasen` mở **Ví** thấy số của Hoa Sen, không thấy đơn của Sunrise.

---

## Kiểm tra bằng SQL (tuỳ chọn)

Số trong ví phải bằng số tính lại từ đơn hàng. Chạy trong DB (pgAdmin hoặc `psql`), cột cuối phải toàn **OK**:

```sql
WITH expected AS (
  SELECT v.id AS vendor_id,
    coalesce(sum(oi.vendor_net_amount) FILTER (WHERE o.current_status = 'APPROVED'), 0) AS pending,
    coalesce(sum(oi.vendor_net_amount) FILTER (WHERE o.current_status = 'COMPLETED'), 0) AS balance
  FROM vendors v
  LEFT JOIN products p ON p.vendor_id = v.id
  LEFT JOIN order_items oi ON oi.product_id = p.id AND oi.status = 'APPROVED'
  LEFT JOIN orders o ON o.id = oi.order_id
  GROUP BY v.id
)
SELECT u.email, e.pending, w.pending_balance, e.balance, w.balance,
  CASE WHEN e.pending = coalesce(w.pending_balance, 0) AND e.balance = coalesce(w.balance, 0)
    THEN 'OK' ELSE 'SAI' END AS ket_qua
FROM expected e
JOIN users u ON u.id = e.vendor_id
LEFT JOIN vendor_wallets w ON w.vendor_id = e.vendor_id
ORDER BY u.email;
```

> Nếu một sản phẩm từng bán được bị **xoá**, query này sẽ thiếu tiền của sản phẩm đó (món trong đơn mất liên kết tới tiệm) và báo **SAI**. Ví vẫn giữ đúng số tiền đã cộng, nên trường hợp này ví đúng, query sai.
