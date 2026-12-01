# Test module Đăng ký bán hàng (VendorApplication)

> Mật khẩu mọi tài khoản: `Bakers@123`.
> Làm lần lượt từ kịch bản 1 tới 7. Đổi tài khoản: menu tài khoản góc phải → **Đăng xuất** → đăng nhập lại.

## Chuẩn bị

Không đổi migration (các bảng đơn đã có sẵn), chỉ cần seed lại và build lại container:

```sh
cd be && npm run db:seed
cd .. && docker compose up -d --build backend frontend
```

Tệp tải lên đi thẳng lên S3 (thư mục `vendor-applications/`), nên `be/.env` phải có đủ khoá AWS như phần tải ảnh công thức.

| Tài khoản | Là ai |
|---|---|
| `thutrang@example.com` | Khách **chưa có đơn nào**, dùng để gửi đơn mới |
| `quochuy@example.com` | Khách, có đơn **Cá nhân** đang chờ duyệt (*Bếp Nhà Huy*) |
| `baongoc@example.com` | Khách, có đơn **Doanh nghiệp** đang chờ duyệt (*Ngọc Bakery House*, giấy phép PDF) |
| `hoangnam@example.com` | Khách, có đơn **Hộ kinh doanh** đã **bị từ chối** (*Bánh Mì Nam Béo*) |
| `lananh.baker@example.com` | Baker: **không** được gửi đơn |
| `admin@example.com` | Admin duyệt đơn |

**Cách hoạt động:**
- Chỉ tài khoản **CUSTOMER** gửi được đơn. Mỗi người chỉ có **1 đơn chờ duyệt**. Đơn đang chờ thì người nộp **sửa** hoặc **huỷ** được; bị từ chối hoặc đã huỷ thì gửi đơn mới.
- **Cá nhân:** số CCCD + 2 ảnh CCCD (JPG/PNG/WEBP). **Hộ kinh doanh / Doanh nghiệp:** thông tin công ty + giấy phép kinh doanh **PDF**. Mỗi tệp tối đa 10MB.
- **Admin duyệt:** tạo vendor, thương hiệu, ví cho tài khoản đó, tài khoản chuyển thành **VENDOR**. **Từ chối:** bắt buộc ghi lý do.
- Chưa có thông báo: người nộp vào lại trang **Đăng ký bán hàng** để xem kết quả.

---

## Kịch bản 1: Gửi đơn Cá nhân → admin duyệt → vào khu cửa hàng

**Bước 1. Khách gửi đơn** (đăng nhập `thutrang`)

1. Menu tài khoản → **Đăng ký bán hàng**.
   ✅ Trang có form 4 phần: Loại hình kinh doanh, Thương hiệu, Giấy tờ cá nhân, Liên hệ kinh doanh.
2. Bấm **Gửi đơn đăng ký** khi chưa điền gì.
   ✅ Các ô báo đỏ, có dòng *"Còn vài ô chưa đúng…"*.
3. Điền:
   - Loại hình: **Cá nhân**
   - Tên thương hiệu `Tiệm Bánh Thu Trang`, mã số thuế `0123456789`
   - Số CCCD `001200012345`, chọn 2 ảnh bất kỳ cho mặt trước / mặt sau
   - Người đại diện `Đỗ Thu Trang`, chức vụ `Chủ tiệm`, email `thutrang.shop@example.com`, số điện thoại `0912000111`, địa chỉ tuỳ ý
4. **Gửi đơn đăng ký**.
   ✅ Form biến mất, hiện **Đơn đang chờ duyệt** và toàn bộ thông tin vừa khai, kèm 2 ảnh CCCD.

**Bước 2. Admin duyệt** (đăng nhập `admin`)

1. Menu trái **Đơn mở tiệm**.
   ✅ Danh sách có đơn *Tiệm Bánh Thu Trang* ở trên cùng, trạng thái **Chờ duyệt**, nút **Duyệt**.
2. Mở đơn.
   ✅ Thấy đủ thông tin, 2 ảnh CCCD (bấm vào mở ảnh gốc), ô **Duyệt đơn** và ô **Từ chối**.
3. Bấm **Duyệt đơn**.
   ✅ Báo *"Đã duyệt. Đỗ Thu Trang giờ là vendor của thương hiệu Tiệm Bánh Thu Trang."*, khung bên phải thành **Kết quả duyệt** (người duyệt, thời gian).
4. Menu **Vendor**.
   ✅ Có vendor *Đỗ Thu Trang*, thương hiệu *Tiệm Bánh Thu Trang*, mã số thuế `0123456789`.

**Bước 3. Khách vào khu cửa hàng** (đăng nhập `thutrang`)

1. Mở lại **Đăng ký bán hàng** (gõ `/vendor-application` nếu menu đã đổi).
   ✅ Hiện **Đơn đã được duyệt!** kèm nút **Vào khu cửa hàng**.
2. Bấm **Vào khu cửa hàng**.
   ✅ Vào thẳng `/vendors` (không phải đăng nhập lại). Menu tài khoản giờ là **Quản lý cửa hàng**.

## Kịch bản 2: Từ chối đơn có sẵn → khách gửi lại

1. `admin` → **Đơn mở tiệm** → mở *Bếp Nhà Huy* → ô **Từ chối**: bấm **Từ chối đơn** khi để trống.
   ✅ Không gửi được (lý do bắt buộc).
2. Ghi `Ảnh CCCD bị mờ` → **Từ chối đơn**.
   ✅ Báo *"Đã từ chối đơn."*, kết quả duyệt có lý do.
3. `quochuy` → **Đăng ký bán hàng**.
   ✅ Hộp vàng *"Đơn "Bếp Nhà Huy" bị từ chối"* kèm lý do. Form điền sẵn thông tin cũ (Cá nhân, thương hiệu, MST, CCCD, liên hệ), **ảnh phải chọn lại**. Phía dưới có mục **Đơn trước đây**.
4. Chọn lại 2 ảnh → **Gửi đơn đăng ký**.
   ✅ Thành **Đơn đang chờ duyệt**; mục **Đơn trước đây** vẫn còn đơn bị từ chối.

## Kịch bản 3: Sửa và huỷ đơn đang chờ (đăng nhập `quochuy`)

**a) Sửa đơn**

1. **Đăng ký bán hàng**.
   ✅ Hộp *Đơn đang chờ duyệt* có 2 nút **Sửa đơn** và **Huỷ đơn**.
2. **Sửa đơn**.
   ✅ Form điền sẵn thông tin đơn. Ở 2 ô ảnh CCCD có dòng *"Đang dùng: …"* (giữ ảnh cũ nếu không chọn lại).
3. Đổi tên thương hiệu thành `Bếp Nhà Huy Mới` → **Lưu thay đổi**.
   ✅ Báo *"Đã lưu thay đổi. Đơn vẫn đang chờ duyệt."*, tên mới hiện ra, dòng ngày có thêm *"Sửa lúc …"*.
4. **Sửa đơn** lần nữa → chọn **Doanh nghiệp**, điền tên pháp lý, năm thành lập, mô tả → **Lưu thay đổi** khi chưa chọn PDF.
   ✅ Báo *"Vui lòng chọn bản PDF giấy phép."* (đổi giữa cá nhân và công ty thì giấy tờ cũ không dùng được). Bấm **Thôi, không sửa** để quay lại.
5. `admin` → **Đơn mở tiệm** → mở *Bếp Nhà Huy Mới*.
   ✅ Có dòng *"Người nộp đã sửa đơn lúc …"*, nội dung là bản mới.

**b) Huỷ đơn**

1. `quochuy` → **Huỷ đơn** → hộp xác nhận → **Huỷ đơn**.
   ✅ Báo *"Đã huỷ đơn. Bạn có thể gửi đơn mới bên dưới."*. Form gửi đơn mới hiện ra, điền sẵn thông tin cũ (ảnh phải chọn lại). Mục **Đơn trước đây** có đơn vừa huỷ, nhãn **Đã huỷ**.
2. `admin` mở lại đơn đó (lọc **Đã huỷ**).
   ✅ Khung bên phải là *"Người nộp đã huỷ đơn"*, không còn nút duyệt / từ chối.
3. Đơn đã duyệt / bị từ chối / đã huỷ thì không còn nút **Sửa đơn**, **Huỷ đơn**.

## Kịch bản 4: Đơn Doanh nghiệp có giấy phép PDF

**a) Xem đơn có sẵn**

`admin` → **Đơn mở tiệm** → mở *Ngọc Bakery House*.
✅ Thấy tên pháp lý, loại hình *Công ty TNHH*, năm thành lập, website, mô tả. Mục **Giấy tờ** là một ô *Giấy phép kinh doanh* (bấm mở tệp PDF ở tab mới).

**b) Gửi mới** (đăng nhập `hoangnam`, đơn cũ đã bị từ chối)

1. Form đã điền sẵn *Hộ kinh doanh*. Đổi tên thương hiệu thành `Bánh Mì Nam Béo 2`.
2. Thử chọn một tệp ảnh vào ô **Giấy phép kinh doanh (PDF)**: trình chọn tệp chỉ cho chọn PDF. Chọn một tệp PDF bất kỳ → **Gửi đơn đăng ký**.
   ✅ **Đơn đang chờ duyệt**, mục Giấy tờ có tệp PDF vừa gửi.

## Kịch bản 5: Trùng thông tin với vendor đã có

| Thử (khi gửi đơn) | Kết quả đúng |
|---|---|
| Tên thương hiệu `Hoa Sen Bakery` (hoa thường gì cũng vậy) | Báo *"Tên thương hiệu này đã có người dùng."*, ô thương hiệu báo đỏ |
| Mã số thuế của một vendor có sẵn: `0312345678` | Báo *"Mã số thuế này đã thuộc về một cửa hàng khác."* |
| Số điện thoại `abc` | Báo lỗi ngay ở ô, chưa gửi lên server |

Lúc admin bấm **Duyệt** cũng kiểm tra lại: hai đơn cùng tên thương hiệu, duyệt đơn thứ nhất xong thì đơn thứ hai báo *"Tên thương hiệu đã có người dùng. Hãy từ chối đơn kèm lý do."* và không tạo gì.

## Kịch bản 6: Các trường hợp bị chặn

| Thử | Tài khoản | Kết quả đúng |
|---|---|---|
| Mở `/vendor-application` | `lananh.baker` | *"Chỉ tài khoản khách hàng mới đăng ký bán hàng được."*, không có form. Menu tài khoản không có mục **Đăng ký bán hàng** |
| Gửi đơn thứ hai khi đơn trước còn chờ | khách có đơn chờ | Trang chỉ hiện đơn đang chờ, không có form |
| Mở đơn đã duyệt / đã từ chối | `admin` | Không còn nút duyệt / từ chối, chỉ còn **Kết quả duyệt** |
| Mở `/vendor-application` | vendor có sẵn (`vendor.hoasen`) | *"Tài khoản này đã là tài khoản cửa hàng."* + nút **Quản lý cửa hàng** |

## Kịch bản 7: Lọc và tìm (đăng nhập `admin`)

**Đơn mở tiệm** → lọc **Chờ duyệt** / **Đã duyệt** / **Bị từ chối** / **Đã huỷ**; tìm theo tên thương hiệu, mã số thuế, tên hoặc email người nộp.
✅ Danh sách đổi theo bộ lọc, mới nhất ở trên.

---

## Lưu ý

- Sau khi duyệt, tài khoản thành VENDOR trong DB ngay. Nút **Vào khu cửa hàng** làm mới token để vào khu cửa hàng liền; nếu người dùng không bấm, quá 15 phút (token cũ hết hạn) cũng tự đúng.
- Ảnh CCCD và giấy phép nằm trên S3 / CloudFront ở đường dẫn công khai (ai có link là mở được), giống ảnh khác của dự án.
- Vendor mới chưa có storefront; tạo storefront ở mục **Storefront** của khu cửa hàng như vendor khác.
