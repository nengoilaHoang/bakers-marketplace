# Test module Thống kê (Statistics)

> Mật khẩu mọi tài khoản: `Bakers@123`.

## Chuẩn bị

```sh
cd be && npm run db:seed
cd .. && docker compose up -d --build backend frontend
```

Seed có sẵn **40 đơn đã giao** rải trong khoảng 120 ngày qua (2 tiệm, 5 người mua, khoảng một nửa số món có đánh giá) để biểu đồ có số liệu. Đơn mẫu cũ (chờ duyệt, đang giao, bị từ chối, quá hạn…) vẫn còn.

| Tài khoản | Xem gì |
|---|---|
| `vendor.mattroi@example.com` | Thống kê của tiệm Sunrise Patisserie |
| `vendor.hoasen@example.com` | Thống kê của tiệm Hoa Sen Bakery |
| `minhanh@example.com` | Thống kê chi tiêu (khách hàng) |
| `lananh.baker@example.com` | Thống kê chi tiêu (Baker, có thêm phần đặt định kỳ) |

**Cách tính:**
- **Doanh thu / tiền đã chi:** chỉ đơn **Hoàn thành**, tính theo **ngày hoàn thành** (ngày giao xong). Món bị tiệm từ chối hoặc quá hạn duyệt không tính.
- **Đang giao:** đơn **Đã xác nhận** (chưa giao xong), hiện ở một ô riêng, **chưa cộng** vào doanh thu.
- **Hoa hồng sàn 5%**, thực nhận = doanh thu − hoa hồng (cùng số với ví vendor).
- Tiền đã chi của khách **có phí giao hàng**; phần "Chi theo tiệm" chỉ tính tiền hàng.
- Bộ lọc thời gian: 7 ngày qua / 30 ngày qua (mặc định) / Tháng này / Năm nay / Tự chọn. Khoảng ≤ 62 ngày thì biểu đồ chia theo ngày, dài hơn chia theo tháng.

---

## Kịch bản 1: Vendor xem doanh thu (đăng nhập `vendor.mattroi`)

1. Menu trái **Thống kê**.
   ✅ Tab **Doanh thu** đang chọn, khoảng **30 ngày qua**, biểu đồ chia **theo ngày** (30 cột).
2. Đổi khoảng thời gian thành **Năm nay**.
   ✅ Biểu đồ chia **theo tháng**. URL có `?range=year` (F5 vẫn giữ).
3. Kiểm tra 6 ô số:
   ✅ **Doanh thu**, **Hoa hồng sàn (5%)**, **Tiệm thực nhận** (= doanh thu − hoa hồng), **Đơn hoàn thành**, **Trung bình mỗi đơn**, **Đang giao (… đơn, chưa tính)**.
4. Rê chuột lên một cột của biểu đồ.
   ✅ Hiện tháng / ngày, số tiền và số đơn của cột đó.
5. Bảng **Sản phẩm bán chạy**.
   ✅ Xếp theo doanh thu giảm dần; tổng cột Doanh thu bằng ô **Doanh thu** phía trên.
6. Chọn **Tự chọn khoảng ngày** → đặt một khoảng không có đơn nào (ví dụ đầu năm).
   ✅ Các ô về 0, biểu đồ toàn cột rỗng, bảng sản phẩm báo *"Chưa bán được sản phẩm nào…"*.

## Kịch bản 2: Vendor xem đơn hàng (tab **Đơn hàng**, khoảng **Năm nay**)

✅ Phần **Đơn hàng** (đơn có món của tiệm, theo ngày đặt):
- **Đơn nhận được**, **Thời gian duyệt trung bình**, **Đơn tự tạo từ đặt định kỳ**.
- **Phần của tiệm (… đơn, không tính đơn tự tạo từ đặt định kỳ)**: 5 ô **Chờ tiệm duyệt / Tiệm đã duyệt / Tiệm từ chối / Quá hạn duyệt / Khách huỷ trước khi duyệt**, mỗi ô có số và %.
  - 5 số cộng lại bằng số trong tiêu đề; cộng thêm ô **Đơn tự tạo từ đặt định kỳ** thì bằng **Đơn nhận được**.
  - Bấm ô **Chờ tiệm duyệt** → sang trang **Đơn hàng** lọc sẵn *Cần tiệm duyệt*.
  - "Chờ tiệm duyệt" là đơn **tiệm mình** chưa trả lời; dòng *Chờ xác nhận* ở dưới là đơn còn chờ **bất kỳ tiệm nào**, nên có thể lớn hơn.
- **Theo trạng thái đơn**: thanh ngang cho từng trạng thái, tổng các dòng bằng **Đơn nhận được**.

✅ Phần **Đặt định kỳ**:
- **Yêu cầu mới**, **Kỳ sắp tới**, **Doanh thu dự kiến các kỳ tới**, **Kỳ khách bỏ qua**, **Kỳ tiệm thiếu hàng**.
- **Theo trạng thái yêu cầu**.

Thử: `lananh.baker` bỏ qua một kỳ của yêu cầu mẫu đang giao (xem `docs/PREORDER_TEST.md`) → vendor tải lại tab: **Kỳ khách bỏ qua** tăng 1, **Kỳ sắp tới** giảm 1.

## Kịch bản 3: Vendor xem đánh giá (tab **Đánh giá**, khoảng **Năm nay**)

✅ Kết quả:
- **Điểm trung bình** (x / 5) và **Số đánh giá**.
- **Phân bố số sao**: 5 dòng từ 5 sao tới 1 sao, tổng bằng **Số đánh giá**.
- **Theo sản phẩm**: điểm **thấp nhất ở trên**.
- **Tất cả đánh giá**: mọi đánh giá trong khoảng, mới nhất ở trên, 10 đánh giá mỗi trang, có phân trang.

Lọc danh sách (thời gian theo bộ lọc ở đầu trang):
1. Ở khung **Tất cả đánh giá**, chọn **1 sao** trong ô *Mọi số sao*.
   ✅ Chỉ còn đánh giá 1 sao, dòng **1 sao** ở *Phân bố số sao* có viền, có dòng "*N* đánh giá"; URL có `stars=1`.
2. Chọn một món trong ô *Mọi sản phẩm* (hoặc bấm món đó ở khung *Theo sản phẩm*).
   ✅ Danh sách lọc thêm theo món đó. Bấm lại đúng dòng đang chọn ở khung trên thì bỏ lọc dòng đó.
3. Đổi thứ tự: **Mới nhất trước / Cũ nhất trước / Điểm thấp trước / Điểm cao trước**.
   ✅ Danh sách xếp lại đúng thứ tự; URL có `sort=…`.
4. **Bỏ lọc**.
   ✅ Bỏ lọc số sao và sản phẩm, danh sách trở lại đầy đủ (giữ thứ tự đang chọn).

Thử: khách đánh giá một món của tiệm (đơn Hoàn thành, xem `docs/ORDER_MODULE_TEST.md`) → tải lại tab: số đánh giá tăng 1, đánh giá đó nằm đầu **Tất cả đánh giá**.

## Kịch bản 4: Khách hàng xem chi tiêu (đăng nhập `minhanh`)

1. Menu tài khoản → **Thống kê chi tiêu** → khoảng **Năm nay**.
   ✅ Ô **Tổng đã chi** (to, nền khác), **Số đơn**, **Trung bình mỗi đơn**, **Đang giao (chưa tính)**.
2. ✅ **Chi tiêu theo thời gian**: biểu đồ cột, rê chuột xem số.
3. ✅ **Chi theo tiệm**: mỗi tiệm một thanh, tiền hàng của tiệm đó.
4. ✅ **Sản phẩm mua nhiều**: ảnh, tên, tiệm, số lượng, ngày mua gần nhất, số tiền. Bấm **Mua lại** → báo *"Đã thêm … vào giỏ theo giá hiện tại"*, có nút **Xem giỏ hàng**.

## Kịch bản 5: Baker xem chi tiêu (đăng nhập `lananh.baker`)

Menu tài khoản → **Thống kê chi tiêu** → **Năm nay**.
✅ Có thêm ô **Trong đó: đặt định kỳ** (tiền của các đơn hệ thống tự tạo mỗi kỳ), lớn hơn 0 nhờ yêu cầu mẫu đang giao.

## Kịch bản 6: Đơn mới đi vào thống kê

1. Khách đặt một đơn → tiệm duyệt.
   ✅ Vendor: ô **Đang giao** tăng; **Doanh thu** chưa đổi.
2. Admin giao tới bước **Đã giao hàng** (đơn **Hoàn thành**).
   ✅ Vendor (khoảng có hôm nay): **Doanh thu**, **Đơn hoàn thành** tăng; cột của hôm nay cao lên; ô **Đang giao** giảm.
   ✅ Khách: **Tổng đã chi** tăng đúng tổng tiền đơn (gồm phí giao).

## Kịch bản 7: Phân quyền

| Thử | Kết quả đúng |
|---|---|
| Khách / Baker gọi `GET /api/vendor/statistics/sales` | 403 |
| Vendor / admin gọi `GET /api/statistics/spending` | 403 |
| `?from=2026-05-01&to=2026-04-01` | 400 (từ ngày sau đến ngày) |
| Khoảng dài hơn 3 năm | 400 `INVALID_RANGE` |
| Vendor chỉ thấy số liệu sản phẩm của tiệm mình | Số của Sunrise và Hoa Sen khác nhau |

## Lưu ý

- Món mà sản phẩm đã bị xoá thì không còn biết thuộc tiệm nào, nên không nằm trong thống kê của vendor (vẫn tính trong chi tiêu của khách).
- Hoa hồng lấy từ cột `commission_amount` của từng món. DB cũ (trước khi có hoa hồng) có món ghi 0, chạy lại `npm run db:seed` cho đúng.
