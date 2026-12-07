# Test: đăng ký bán hàng (VendorApplication)

> Mật khẩu chung của tài khoản seed: `Bakers@123`.
> Từ 2026-12-06, đăng ký bán hàng là **đăng ký mới từ đầu** ngay ở trang đăng nhập / đăng ký. Người đăng ký **chưa có tài khoản**. Tài khoản cửa hàng (role **VENDOR**) chỉ được tạo khi admin **duyệt** đơn.

## Chuẩn bị

Bản này có thêm migration `20261206000000_vendor_signup`, nên phải migrate rồi seed lại:

```sh
docker compose up -d --build backend frontend
docker exec bakers_backend npm run db:migrate
docker exec bakers_backend npm run db:seed
```

- Tệp tải lên đi thẳng lên S3 (thư mục `vendors/`). Trang admin mở tệp bằng link CloudFront có chữ ký, sống 1 giờ.
- Email gửi qua Resend. Nếu Resend còn ở chế độ thử, nó **chỉ gửi tới địa chỉ thử của Resend**, ví dụ `delivered@resend.dev` hoặc `delivered+abc@resend.dev`, và **từ chối mọi địa chỉ `@example.com`**. Muốn đọc thư thật thì dùng email của chính mình, sau khi đã cấu hình domain gửi trên Resend.

| Dữ liệu seed | Là gì |
|---|---|
| `admin@example.com` | Admin duyệt đơn |
| Đơn **chờ duyệt** (7 đơn, ví dụ *Bếp Nhà Huy*, *Ngọc Bakery House*, *Yến Bakehouse*) | Email đăng nhập dạng `...owner@example.com`, mật khẩu `Bakers@123`. Chưa có tài khoản. |
| Đơn **bị từ chối** (4 đơn) | Như trên, có lý do từ chối |
| Đơn **đã duyệt** (8 đơn) | Đơn của các vendor seed mới. `applicant` là tài khoản đã được tạo. |

## Cách hoạt động

- **Một form duy nhất**, gửi khi chưa đăng nhập, ở `/authen/register-vendor`. Có link "Đăng ký bán hàng" dưới trang đăng nhập và trang đăng ký. Nếu đang đăng nhập, vào trang này sẽ bị đưa về trang chủ.
- **Phần tài khoản** có hai cách:
  - **Email + mật khẩu.** Đơn được lưu ở trạng thái chưa xác minh và hệ thống gửi email chứa link xác minh (hạn 24 giờ). Admin chỉ thấy đơn sau khi người đăng ký bấm link.
  - **Google.** Bấm "Đăng ký với Google" và chọn tài khoản. Hệ thống quay lại form với email Google; phần chữ đã nhập được điền lại, còn tệp thì phải chọn lại. Email Google coi như đã xác minh, nên đơn tới admin ngay.
- **Chặn khi gửi:**
  - Email đã có tài khoản → `EMAIL_TAKEN`.
  - Tài khoản Google đã được dùng → `GOOGLE_ACCOUNT_TAKEN`.
  - Email đã có một đơn chờ duyệt (đã xác minh) → `APPLICATION_PENDING`.
  - Trùng với một vendor đang có: mã số thuế, tên thương hiệu, email hoặc số điện thoại kinh doanh, số CCCD → `*_TAKEN`.
  - Gửi lại cùng một email khi đơn trước chưa xác minh: đơn mới **thay** đơn cũ, tệp cũ bị xoá.
- **Admin duyệt** (trong một transaction):
  - Tạo user VENDOR với email và mật khẩu của đơn, hoặc liên kết Google (`auth_accounts`). Tên hiển thị = tên thương hiệu.
  - Tạo vendor kèm phần cá nhân hoặc doanh nghiệp, contact, brand và ví.
  - Gán `applicant_id`.
  - Người đăng ký nhận email "đã duyệt" và một thông báo trong app.
- **Admin từ chối:** bắt buộc ghi lý do. Người đăng ký nhận email kèm lý do và có thể gửi đơn mới. Không có thông báo trong app, vì người này chưa có tài khoản.
- **Đăng nhập khi đơn còn chờ duyệt:** đúng email và mật khẩu của đơn thì hiện "Đơn đăng ký bán hàng của bạn đang chờ duyệt…". Đăng nhập bằng Google của đơn cũng vậy.
- **Đăng ký khách hàng thường** bằng email đang có đơn chờ duyệt bị chặn.
- **Đã bỏ:**
  - Khách hàng tự gửi đơn, sửa đơn, huỷ đơn.
  - Trang `/vendor-application` và mục "Đăng ký bán hàng" trong menu tài khoản.
  - Trạng thái `CANCELLED` chỉ còn ở dữ liệu cũ.

---

## Kịch bản 1: Email + mật khẩu → xác minh → admin duyệt → đăng nhập

1. Đăng xuất. Vào `/authen/login`, bấm **Đăng ký bán hàng**.
   ✅ Form gồm các phần: Tài khoản đăng nhập, Loại hình kinh doanh, Thương hiệu, Giấy tờ, Liên hệ kinh doanh.
2. Bấm **Gửi đơn đăng ký** khi chưa điền gì.
   ✅ Các ô báo đỏ, kèm dòng "Còn vài ô chưa đúng…".
3. Điền đầy đủ:
   - email `delivered+test1@resend.dev`, mật khẩu `Bakers@123` (nhập 2 lần);
   - loại hình **Cá nhân**;
   - một tên thương hiệu mới, mã số thuế 10 số chưa dùng, CCCD 12 số chưa dùng, 2 ảnh;
   - phần liên hệ.

   Bấm **Gửi đơn đăng ký**.
   ✅ Hiện "Kiểm tra email của bạn".
4. Admin vào `/admin/vendor-applications`.
   ✅ **Chưa** thấy đơn này, vì email chưa được xác minh.
5. Lấy link xác minh:
   - từ hộp thư; hoặc
   - từ Redis: `docker exec bakers_redis redis-cli --scan --pattern 'vendor-application-verify:*'`. Mã là phần sau dấu `:`.

   Mở `/authen/register-vendor/verify/<mã>`.
   ✅ Hiện "Đơn đã được gửi". Admin nhận thông báo "<email> gửi đơn đăng ký bán hàng…".
6. Đăng nhập bằng `delivered+test1@resend.dev` / `Bakers@123`.
   ✅ Hiện "Đơn đăng ký bán hàng của bạn đang chờ duyệt…". Nhập sai mật khẩu thì vẫn là "Email hoặc mật khẩu không đúng."
7. Admin mở đơn.
   ✅ Thấy panel "Tài khoản đăng nhập" với email, cách đăng nhập, và dòng "Chưa có tài khoản".
   Bấm **Duyệt đơn**.
   ✅ Hiện "Đã duyệt. Tài khoản cửa hàng … đã được tạo…".
8. Đăng nhập lại bằng email đó.
   ✅ Vào được khu cửa hàng (`/vendors`). Chuông có thông báo "Chào mừng! Đơn đăng ký bán hàng … đã được duyệt".

## Kịch bản 2: Từ chối

1. Admin mở đơn chờ duyệt *Yến Bakehouse*, nhập lý do, bấm **Từ chối đơn**.
   ✅ Trạng thái chuyển sang "Bị từ chối". Email kèm lý do được gửi tới email của đơn. Với `@example.com`, Resend thử sẽ từ chối; log backend ghi `Vendor application review email not sent`, còn việc từ chối vẫn được lưu.
2. Gửi đơn mới với cùng email `yen.bakehouse.owner@example.com`.
   ✅ Không bị chặn, vì đơn trước đã khép lại.

## Kịch bản 3: Các trường hợp bị chặn

| Thử | Kết quả |
|---|---|
| Email đăng nhập là của một user có sẵn, ví dụ `minhanh@example.com` | "Email này đã có tài khoản…" ở ô email |
| Email của một đơn đang chờ duyệt, ví dụ `bepnhahuy.owner@example.com` | "Email này đang có một đơn đăng ký chờ duyệt…" |
| Mã số thuế, tên thương hiệu, email hoặc SĐT kinh doanh, CCCD trùng với một vendor | Báo ở đúng ô |
| Mật khẩu ngắn hơn 8 ký tự, hoặc nhập lại không khớp | Báo ở ô mật khẩu |
| Đăng ký khách hàng (`/authen/register`) bằng email đang có đơn chờ duyệt | "Email này đang có một đơn đăng ký bán hàng chờ duyệt." |
| Duyệt một đơn có email vừa được người khác đăng ký làm tài khoản | Admin thấy "Email đăng nhập của đơn đã thuộc về một tài khoản khác…" |

## Kịch bản 4: Google

> Cần cấu hình `GOOGLE_CLIENT_ID` và `GOOGLE_REDIRECT_URI` / `GOOGLE_REGISTER_REDIRECT_URI`. Luồng này dùng lại callback `/authen/google/callbackRegister`, nên không phải khai thêm redirect URI trên Google Console.

1. Ở form đăng ký bán hàng, nhập vài ô (ví dụ tên thương hiệu), rồi bấm **Đăng ký với Google** và chọn tài khoản.
   ✅ Quay về form. Phần "Tài khoản đăng nhập" hiện "Đăng nhập bằng Google: <email>". Tên thương hiệu đã nhập vẫn còn. Tệp phải chọn lại.
2. Gửi đơn.
   ✅ Hiện "Đã gửi đơn đăng ký", không cần xác minh email. Admin thấy đơn ngay, cách đăng nhập "Google".
3. Đăng nhập bằng Google khi đơn còn chờ duyệt.
   ✅ Hiện "Đơn đăng ký bán hàng của bạn đang chờ duyệt…".
4. Admin duyệt, rồi đăng nhập bằng Google.
   ✅ Vào khu cửa hàng.

Phiên Google giữ được 1 giờ. Quá hạn thì báo "Phiên đăng ký bằng Google đã hết hạn" và form quay về phần email + mật khẩu để chọn lại.

## Đã kiểm tra (2026-12-06)

- **API** trên DB chính, bằng curl. Tất cả đạt:
  - gửi đơn (cá nhân, doanh nghiệp PDF);
  - xác minh email, mở link 2 lần, mã sai;
  - ẩn đơn chưa xác minh; thay đơn chưa xác minh;
  - chặn trùng email, user có sẵn, CCCD; chặn đăng ký khách hàng;
  - thông báo đăng nhập khi đơn chờ duyệt;
  - duyệt: tạo user VENDOR, vendor, brand, ví, thông báo `/vendors`, đăng nhập được;
  - duyệt lại thì 409;
  - từ chối: không có thông báo trong app, email chỉ gửi kiểu cố gắng nếu được;
  - đơn Google: giả lập token trong Redis, duyệt thì tạo `auth_accounts`.
- **Trình duyệt headless:**
  - link ở trang đăng nhập;
  - form trống báo lỗi; gửi đơn thì hiện "Kiểm tra email";
  - trang xác minh;
  - thông báo khi đăng nhập lúc đơn chờ duyệt;
  - danh sách và chi tiết đơn ở admin;
  - giao diện 390px.
- **Chưa kiểm tra thật:** bước chọn tài khoản trên Google, vì cần một tài khoản Google thật.
