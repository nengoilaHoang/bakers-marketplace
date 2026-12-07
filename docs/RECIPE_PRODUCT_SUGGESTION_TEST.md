# Test: gợi ý mua nguyên liệu & dụng cụ trên trang công thức

> Từ 2026-12-07 sản phẩm trên sàn là **nguyên liệu và dụng cụ làm bánh**, không còn bánh thành phẩm. Trang xem công thức có mục **"Mua nguyên liệu & dụng cụ"** gợi ý sản phẩm hợp với công thức.
>
> Hiện tại gợi ý dựa trên **tag của sản phẩm**. Sau này nhóm sẽ thay phần xếp hạng bằng AI mà không phải đổi API.

## Chuẩn bị

Bản này có thêm migration `20261207000000_recipe_item_slugs` và seed mới, nên phải migrate rồi seed lại:

```sh
docker compose up -d --build backend frontend
docker exec bakers_backend npm run db:migrate
docker exec bakers_backend npm run db:seed
```

Seed có 10 tiệm, mỗi tiệm 12 sản phẩm (120 món). Mỗi tiệm có 1 món hết hàng và 1 món sắp hết.

## Cách hoạt động

- **Slug của nguyên liệu, dụng cụ.** Mỗi nguyên liệu, dụng cụ của công thức có cột `slug`. Postgres tự sinh cột này từ tên: bỏ dấu, nối bằng `-`, bỏ phần ghi chú trong ngoặc.
  - "Bột mì đa dụng" → `bot-mi-da-dung`
  - "Nước lạnh (ngâm gelatin)" → `nuoc-lanh`, nên không bị gợi ý gelatin.
- **Khớp.** Một sản phẩm được gợi ý khi **một tag của nó nằm trọn trong slug** của một nguyên liệu hoặc dụng cụ. "Nằm trọn" nghĩa là khớp cả từ: `bot-mi` khớp `bot-mi-da-dung`, nhưng `bo` không khớp `bot-mi`.
- **Tag loại.** Tag `nguyen-lieu` / `dung-cu` cho biết sản phẩm là nguyên liệu hay dụng cụ, và không dùng để khớp. Sản phẩm có `nguyen-lieu` chỉ khớp nguyên liệu; có `dung-cu` chỉ khớp dụng cụ. Không có tag nào trong hai tag này thì khớp được cả hai.
- **Xếp hạng:**
  - Tag càng dài (càng cụ thể) điểm càng cao.
  - Nguyên liệu nặng điểm hơn dụng cụ.
  - Sản phẩm có tag trùng nhãn của công thức được cộng thêm điểm.
  - Hàng còn hàng lên trước.
  - Lấy xoay vòng theo từng nguyên liệu: món tốt nhất của mỗi nguyên liệu trước, rồi món thứ hai… nên một nguyên liệu nhiều tiệm bán không chiếm hết chỗ.
  - Tối đa 8 nguyên liệu và 4 dụng cụ.
- **API:** `GET /api/recipes/:id/suggested-products`. Không cần đăng nhập; công thức riêng tư chỉ chủ công thức xem được, người khác nhận 404. Mỗi phần tử gồm `kind` (`INGREDIENT` / `TOOL`), `matchedItems` (tên nguyên liệu / dụng cụ khớp, khớp nhất trước) và `product` (đầy đủ như ở `/products`).
- **Giao diện:** mục nằm trên phần đánh giá, chia 2 nhóm **Nguyên liệu** và **Dụng cụ**. Mỗi thẻ hiện tên tiệm, giá, dòng "Dùng cho: …" và nhãn **Hết hàng** nếu có. Bấm thẻ mở trang sản phẩm. Không có gợi ý nào, hoặc tải lỗi, thì cả mục bị ẩn.

---

## Kịch bản 1: Công thức có gợi ý

1. Vào **Công thức** → mở *Cheesecake New York* → cuộn xuống dưới phần ghi chú.
   ✅ Có mục **Mua nguyên liệu & dụng cụ**, gồm 8 nguyên liệu và 4 dụng cụ, ví dụ:
   - Cream Cheese Nhập Khẩu Úc (Ngọc Mai Cake): "Dùng cho: Cream cheese (để mềm ở nhiệt độ phòng)"
   - Bánh Quy Digestive (The Cookie Jar): "Dùng cho: Bánh quy digestive"
   - Khuôn Tròn Đế Rời 20cm (Ngọc Mai Cake): "Dùng cho: Khuôn tròn đế rời 22 cm"
2. Bấm một thẻ.
   ✅ Mở đúng trang sản phẩm, thêm vào giỏ được.
3. Mở *Bánh Mì Việt Nam Vỏ Giòn*.
   ✅ Gợi ý bột mì số 13, men instant, muối, dầu ăn; dụng cụ có dao rạch bánh, lò nướng, cân điện tử, khay nướng.
4. Mở một công thức bánh trung thu (ví dụ *Bánh Trung Thu Nướng Thập Cẩm*).
   ✅ Có nước đường bánh nướng, nước tro tàu, bột bánh dẻo của Hoa Sen và khuôn trung thu.
5. Thu nhỏ còn 390px.
   ✅ Lưới 2 cột, không tràn ngang.

## Kịch bản 2: Thêm sản phẩm mới → được gợi ý

1. Đăng nhập `vendor.bepbanh@example.com` / `Bakers@123` → tạo sản phẩm "Gelatin bột 100g" với tag `nguyen-lieu`, `Bột gelatin` (gõ có dấu cũng được, hệ thống tự bỏ dấu khi so).
2. Mở một công thức có nguyên liệu "Bột gelatin".
   ✅ Sản phẩm mới có trong mục gợi ý, "Dùng cho: Bột gelatin".
3. Sửa tag thành `gelatin` (ngắn, chung hơn), rồi mở công thức có "Gelatin lá" (ví dụ cheesecake dâu tây của tài khoản test).
   ✅ Sản phẩm khớp cả "Gelatin lá", nhưng xếp sau 2 món gelatin lá có tag cụ thể hơn, nên có thể không lọt vào 8 gợi ý.

## Kịch bản 3: Sửa công thức → gợi ý đổi theo

1. Đăng nhập tác giả một công thức, sửa tên nguyên liệu, ví dụ đổi "Bơ lạt" thành "Bơ lạt (đun chảy)".
   ✅ Không đổi gì, vì phần trong ngoặc được bỏ qua.
2. Thêm nguyên liệu "Bột matcha".
   ✅ Gợi ý thêm bột matcha của Matcha House Đà Lạt.

## Kịch bản 4: Không có gợi ý, quyền xem

| Thử | Kết quả |
|---|---|
| Công thức mà không tag sản phẩm nào khớp (ví dụ tạo công thức chỉ có "Nước") | Không có mục "Mua nguyên liệu & dụng cụ" |
| `GET /api/recipes/<id không tồn tại>/suggested-products` | 404 "Không tìm thấy công thức." |
| Công thức riêng tư, xem bằng tài khoản khác hoặc chưa đăng nhập | 404, giống trang công thức |
| Công thức riêng tư, xem bằng chủ công thức | Có gợi ý |

## Giới hạn đã biết

- **Tag chung quá thì khớp rộng.** Ví dụ `bot-mi` khớp mọi loại bột mì, nên một gói bột mì đa dụng có thể được gợi ý cho "Bột mì số 13". Tiệm nên đặt tag cụ thể trước (`bot-mi-so-13`), tag chung sau.
- **Tag chủ đề trùng tên nguyên liệu sẽ gây gợi ý sai.** Ví dụ `banh-mi` đã bị bỏ khỏi seed vì nó khớp "Bột mì số 13 (bột bánh mì)".
- Khi tích hợp AI, chỉ cần thay hàm `rank` trong `be/src/services/recipes/recipe-product-suggestions.service.ts`. Kiểu dữ liệu trả về giữ nguyên.

## Đã kiểm tra (2026-12-07)

- **API trên DB chính:**
  - Cheesecake New York, Bánh Mì Việt Nam Vỏ Giòn, bánh trung thu, bánh bò: có gợi ý đúng nguyên liệu và dụng cụ.
  - id không tồn tại → 404.
- **Seed:** 120 sản phẩm, tất cả có ảnh. Món nào cũng có ít nhất một tag khớp một nguyên liệu hoặc dụng cụ của công thức seed.
- **Trình duyệt headless:** mục hiện 12 thẻ ở 1440px và 390px, không tràn ngang.
- **Kịch bản 2–4 bằng API (curl):**
  - Tiệm tạo sản phẩm với tag có dấu "Bột gelatin" → được gợi ý cho "Bột gelatin".
  - Đổi sang tag `gelatin` → xếp sau các món gelatin lá.
  - Đổi tên nguyên liệu → slug tự sinh lại, gợi ý đổi theo.
  - Công thức riêng tư: khách và tiệm khác nhận 404, chủ công thức thấy gợi ý.
  - Sản phẩm test đã xoá.
- **Chưa bấm trên giao diện:** kịch bản 2 và 3 (form tạo sản phẩm, form sửa công thức). Logic đã kiểm bằng API ở trên.
