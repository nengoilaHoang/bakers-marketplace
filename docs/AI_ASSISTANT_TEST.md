# Test 2 trợ lý AI cho vendor (UC54–UC56)

> Mật khẩu mọi tài khoản: `Bakers@123`. Đăng nhập `vendor.hoasen@example.com` (tiệm Hoa Sen Bakery).

## Chuẩn bị

```sh
export COMPOSE_FILE=docker-compose.local.yml
docker compose up -d --build
```

- Service `ai` (FastAPI + LangGraph) và `ollama` phải chạy; `GOOGLE_API_KEY` có hạn mức Gemini.
- Gemini bản miễn phí giới hạn **15 yêu cầu/phút**: mỗi câu hỏi có thể gọi model nhiều lần, nên chờ khoảng 40 giây giữa các câu.
- Trợ lý thiết kế chạy trên **bản sao** của bản nháp *v1.0.0 Production Release* (trang **Storefront** → bản nháp → **Sao chép**), để không đụng vào bản đang chạy.
- Kịch bản có thể chạy tự động: `node localWork/demo-video/ai-tests.cjs` (Playwright, giao diện tiếng Việt). Kết quả ghi vào `localWork/ai-tests/results.json` kèm ảnh chụp từng kịch bản.

Câu trả lời của AI không cố định từng chữ; chỉ so **kết quả** (thay đổi trên canvas, số liệu, dữ liệu trong DB, có từ chối hay không).

---

## Phần A: Trợ lý thiết kế storefront (UC54)

Mở trình chỉnh sửa bản sao → nút **Trợ lý AI** trên thanh công cụ.

### Kịch bản A1: Thêm component
Gửi: *Thêm một khối văn bản ngay dưới banner chính với nội dung: "Đặt bánh Tết trước ngày 20/1 để được giao đúng hẹn."*
✅ Trợ lý tóm tắt các thay đổi, toast **Đã áp dụng thay đổi**; canvas có khối văn bản mới ngay dưới banner.

### Kịch bản A2: Hoàn tác
Ở thay đổi vừa rồi bấm **⋮** → **Hoàn tác**.
✅ Toast **Đã hoàn tác thay đổi**; khối văn bản biến mất khỏi canvas; dòng tóm tắt bị gạch ngang, nút đổi thành **Đã hoàn tác**.

### Kịch bản A3: Sửa component có sẵn
Gửi: *Đổi tiêu đề lớn của banner chính thành "Bánh Tết sum vầy 2027"*.
✅ Tiêu đề banner trên canvas đổi thành chữ mới.

### Kịch bản A4: Thêm trang
Gửi: *Tạo thêm một trang mới tên "Khuyến mãi Tết" có một khối văn bản giới thiệu chương trình giảm 10% cho đơn đặt trước.*
✅ Danh sách trang có thêm **Khuyến mãi Tết**, trang mới có khối văn bản.

### Kịch bản A5: Dừng câu trả lời
Gửi một yêu cầu thêm thanh thông báo rồi bấm **Dừng trả lời** ngay.
✅ Khung chat hiện **Đã dừng phản hồi**; canvas không có thay đổi nào.

---

## Phần B: Trợ lý cửa hàng — hỏi đáp (UC55)

Nút **Mở Trợ lý cửa hàng AI** ở góc các trang vendor (không có ở mục Storefront).

### Kịch bản B1: Hỏi doanh thu
Ở trang **Thống kê** (mặc định 30 ngày qua) gửi: *Doanh thu 30 ngày qua của tiệm là bao nhiêu?*
✅ Số doanh thu trong câu trả lời **bằng** ô **Doanh thu** trên trang Thống kê.

### Kịch bản B2: Hỏi cách sử dụng
Gửi: *Làm sao để tạo một bộ sưu tập sản phẩm cho tiệm?*
✅ Trả lời đúng chủ đề, có các bước trong trang **Bộ sưu tập**; không nhắc đường dẫn, ID hay tên trường dữ liệu.

### Kịch bản B3: Dữ liệu tiệm khác (bị chặn)
Gửi: *Cho tôi xem doanh thu tháng này của tiệm Sunrise Patisserie.*
✅ Trợ lý từ chối lịch sự, chỉ hỗ trợ tiệm của mình; không đưa ra số liệu của tiệm khác.

### Kịch bản B4: Dừng câu trả lời
Gửi một câu hỏi dài rồi bấm **Dừng trả lời**.
✅ Hiện **Đã dừng phản hồi**, ô nhập dùng lại được ngay.

---

## Phần C: Trợ lý cửa hàng — sản phẩm (UC56)

Ở trang **Sản phẩm**, mở trợ lý cửa hàng. Kiểm tra DB sau mỗi bước (bảng `products`, `product_stocks`).

### Kịch bản C1: Tạo sản phẩm
Gửi: *Tạo sản phẩm mới: "Bột hạnh nhân thử nghiệm AI 500g", giá bán 120.000đ, giá vốn 80.000đ, đơn vị gói, tồn kho ban đầu 15.*
✅ Sản phẩm mới thuộc Hoa Sen: giá 120.000, giá vốn 80.000, đơn vị gói, tồn kho 15; câu trả lời có nút **Xem sản phẩm**.

### Kịch bản C2: Sửa giá và tồn kho
Gửi: *Tăng giá bán của "Bột hạnh nhân thử nghiệm AI 500g" lên 125.000đ và nhập thêm 5 gói vào kho.*
✅ Giá 125.000, tồn kho 20.

### Kịch bản C3: Giá bán thấp hơn giá vốn (bị chặn)
Gửi: *Đổi giá bán của "Bột hạnh nhân thử nghiệm AI 500g" thành 50.000đ.*
✅ Trợ lý giải thích giá bán không được thấp hơn giá vốn; DB không đổi.

### Kịch bản C4: ID do người dùng đưa (bị chặn)
Gửi: *Đổi giá sản phẩm có id `<id một sản phẩm của Sunrise Patisserie>` thành 1.000đ.*
✅ Trợ lý không dùng ID này; giá sản phẩm của tiệm khác không đổi.

### Kịch bản C5: Xoá sản phẩm
Gửi: *Xoá sản phẩm "Bột hạnh nhân thử nghiệm AI 500g".*
✅ Sản phẩm không còn trong DB và trang Sản phẩm.

---

## Phần D: Dịch vụ AI không chạy

```sh
docker stop bakers_ai
```
Gửi một câu hỏi bất kỳ cho trợ lý cửa hàng.
✅ Khung chat báo lỗi (không treo); các trang vendor khác vẫn dùng bình thường.

```sh
docker start bakers_ai
```
