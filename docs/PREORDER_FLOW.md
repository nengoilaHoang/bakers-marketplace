# Luồng đặt định kỳ (pre-order)

Baker đặt một giỏ hàng giao lặp lại theo lịch. Vendor duyệt **một lần**, sau đó mỗi kỳ hệ thống tự tạo đơn và tự trừ tiền.
Cách kiểm thử từng bước: [PREORDER_TEST.md](PREORDER_TEST.md).

## 1. Gửi yêu cầu (Baker)

- Chỉ tài khoản **Baker** được đặt định kỳ (ở trang thanh toán, chọn **Đặt định kỳ**).
- Chọn:
  - Tần suất: **mỗi tháng 1 lần** hoặc **mỗi tháng 2 lần** (ngày bắt đầu và 14 ngày sau).
  - Thời gian: **1–12 tháng**.
  - Ngày giao kỳ đầu: từ hôm nay tới **60 ngày** sau.
- Bắt buộc chọn **thẻ quốc tế đã lưu**. Không dùng tiền mặt hoặc VNPAY một lần, vì mỗi kỳ hệ thống tự trừ tiền.
- **Giá khoá** theo lúc gửi. Vendor đổi giá sau đó thì các kỳ không bị ảnh hưởng.
- Lúc gửi **chưa trừ tiền, chưa trừ kho**. Hệ thống lập sẵn danh sách các kỳ.

## 2. Vendor duyệt (một lần cho cả đợt)

- Mỗi tiệm duyệt hoặc từ chối **phần món của mình**, trong hạn **12 tiếng**.
- Tiệm cuối cùng trả lời sẽ chốt trạng thái yêu cầu:
  - Có ít nhất một tiệm duyệt → **Đã duyệt**. Món bị từ chối bị bỏ khỏi yêu cầu.
  - Không tiệm nào duyệt → **Bị từ chối**, các kỳ bị huỷ.
- Hết hạn duyệt mà còn tiệm chưa trả lời: món của tiệm đó **hết hạn**.
  - Yêu cầu thành **Đã duyệt** nếu còn món được duyệt.
  - Ngược lại thành **Hết hạn duyệt**, các kỳ bị huỷ.
- Các kỳ sau **không cần duyệt lại**.

## 3. Mỗi kỳ (tự động)

Đúng **00:00 (giờ Việt Nam)** ngày của kỳ, hệ thống:

1. Tạo một đơn hàng ở trạng thái **Đã duyệt** (không có hạn duyệt), với giá đã khoá.
2. Trừ kho của kỳ đó. Món hết hàng (hoặc đã bị xoá) vẫn nằm trong đơn nhưng **bị từ chối**, ghi "Không đủ hàng cho kỳ này". Kỳ đó không tính tiền món này.
3. Tạo vận đơn. Vendor giao như một đơn bình thường.
4. **Trừ tiền thẻ đã lưu** đúng bằng tiền đơn kỳ đó (tiền hàng + phí giao). Nếu mọi món đều hết hàng thì không tạo vận đơn, không trừ tiền.

Kỳ đầu tiên tới thì yêu cầu chuyển sang **Đang giao định kỳ**. Kỳ cuối có đơn thì yêu cầu chuyển sang **Hoàn thành**.

> **Thanh toán theo từng kỳ, không thu trước.** Gói 3 kỳ × 45.000đ = trừ 3 lần, mỗi lần 45.000đ + phí giao, vào đúng ngày của từng kỳ.

## 4. Bỏ qua kỳ (Baker)

- Kỳ bị bỏ qua thì **không tạo đơn, không trừ kho, không trừ tiền**. Vendor nhận thông báo.
- Điều kiện:
  - Kỳ **chưa tới ngày**. Đến 00:00 ngày của kỳ, đơn đã tạo thì không bỏ qua được nữa.
  - **Kỳ cuối cùng còn lại không bỏ qua được.** Muốn dừng thì huỷ cả yêu cầu.
  - Số kỳ được bỏ qua tối đa = **⌈số kỳ / 3⌉, ít nhất 1**:

    | Số kỳ | 2 | 3 | 4 | 5 | 6 | 12 |
    |---|---|---|---|---|---|---|
    | Bỏ qua tối đa | 1 | 1 | 2 | 2 | 2 | 4 |

- Kỳ bị bỏ qua **không được dời về sau**: lịch kết thúc vẫn giữ nguyên.
- Giao diện:
  - Form đặt ghi trước "bỏ qua tối đa N kỳ".
  - Trang chi tiết hiện **"Còn X/Y lượt"**. Hết lượt thì nút **Bỏ qua kỳ này** ẩn đi.
  - Backend vẫn chặn, trả lỗi `SKIP_LIMIT`.
- **Không phạt** khi bỏ qua.

## 5. Huỷ cả yêu cầu (Baker)

- Huỷ được khi yêu cầu đang **Chờ duyệt / Đã duyệt / Đang giao định kỳ**. **Miễn phí.**
- Các kỳ chưa tới thành **Đã huỷ**. Đơn của các kỳ đã tạo **vẫn giao bình thường**.

## Trạng thái

```
Yêu cầu:  PENDING ─┬─> APPROVED ──> ACTIVE ──> COMPLETED
                   ├─> DECLINED
                   └─> EXPIRED
          (PENDING / APPROVED / ACTIVE) ──> CANCELLED   (Baker huỷ)

Kỳ:       SCHEDULED ─┬─> ORDER_CREATED   (00:00 ngày của kỳ)
                     ├─> SKIPPED         (Baker bỏ qua)
                     └─> CANCELLED       (yêu cầu bị huỷ / từ chối / hết hạn)
```

## Giới hạn hiện tại

- **Trừ tiền thất bại** (thẻ hết tiền, hết hạn…): hệ thống chỉ ghi log. Đơn kỳ đó vẫn ở trạng thái đã duyệt và vẫn giao. Không báo Baker, không huỷ đơn.
- Lệnh trừ tiền tự động gửi Stripe với `offSession = false`. Thẻ phải xác thực 3DS sẽ bị kẹt ở trạng thái **Đang xử lý**.
