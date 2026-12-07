// Fixed list of the seeded recipes and vendors, so every data file can refer to them by slug/email.

/** Core recipes, used by seed.ts (posts there refer to these titles; covers are recipe-1..7). */
export const CORE_RECIPES = [
  { slug: 'banh-chocolate-fudge', title: 'Bánh Chocolate Fudge' },
  { slug: 'mousse-dau', title: 'Mousse Dâu' },
  { slug: 'chiffon-cake-dau', title: 'Chiffon Cake Dâu' },
  { slug: 'mousse-matcha', title: 'Mousse Matcha' },
  { slug: 'chiffon-cake-matcha', title: 'Chiffon Cake Matcha' },
  { slug: 'mousse-caramel', title: 'Mousse Caramel' },
  { slug: 'chiffon-cake-caramel', title: 'Chiffon Cake Caramel' },
] as const;

export const CAKE_RECIPES = [
  { slug: 'bong-lan-trung-muoi', title: 'Bánh Bông Lan Trứng Muối Sốt Phô Mai' },
  { slug: 'banh-kem-dau-tuoi', title: 'Bánh Kem Dâu Tươi' },
  { slug: 'tiramisu', title: 'Tiramisu Cổ Điển' },
  { slug: 'cheesecake-new-york', title: 'Cheesecake New York' },
  { slug: 'japanese-cheesecake', title: 'Bánh Phô Mai Nhật (Japanese Cheesecake)' },
  { slug: 'basque-cheesecake', title: 'Basque Burnt Cheesecake' },
  { slug: 'red-velvet', title: 'Bánh Red Velvet Kem Phô Mai' },
  { slug: 'carrot-cake', title: 'Bánh Cà Rốt Óc Chó' },
  { slug: 'banana-bread', title: 'Banana Bread Chuối Chín' },
  { slug: 'lemon-pound-cake', title: 'Bánh Bơ Chanh (Lemon Pound Cake)' },
  { slug: 'bong-lan-cuon-dau', title: 'Bánh Bông Lan Cuộn Kem Dâu' },
  { slug: 'matcha-roll-dau-do', title: 'Bánh Cuộn Matcha Đậu Đỏ' },
  { slug: 'black-forest', title: 'Bánh Black Forest' },
  { slug: 'opera-cake', title: 'Bánh Opera' },
  { slug: 'castella-dai-loan', title: 'Bánh Castella Đài Loan' },
  { slug: 'mousse-xoai-chanh-leo', title: 'Bánh Mousse Xoài Chanh Leo' },
  { slug: 'chocolate-lava', title: 'Bánh Chocolate Lava' },
  { slug: 'cupcake-vani-kem-bo', title: 'Cupcake Vani Kem Bơ' },
  { slug: 'gato-ca-phe-sua', title: 'Bánh Gato Cà Phê Sữa' },
  { slug: 'chiffon-la-dua-cot-dua', title: 'Chiffon Lá Dứa Nước Cốt Dừa' },
] as const;

export const BREAD_RECIPES = [
  { slug: 'banh-mi-viet-nam', title: 'Bánh Mì Việt Nam Vỏ Giòn' },
  { slug: 'banh-mi-hoa-cuc', title: 'Bánh Mì Hoa Cúc (Brioche Pháp)' },
  { slug: 'banh-mi-sandwich-sua', title: 'Bánh Mì Sandwich Sữa Tươi' },
  { slug: 'banh-mi-hokkaido', title: 'Bánh Mì Sữa Hokkaido' },
  { slug: 'croissant-bo-phap', title: 'Croissant Bơ Pháp' },
  { slug: 'pain-au-chocolat', title: 'Pain au Chocolat' },
  { slug: 'cinnamon-roll', title: 'Bánh Cuộn Quế (Cinnamon Roll)' },
  { slug: 'banh-mi-cha-bong', title: 'Bánh Mì Chà Bông Sốt Bơ' },
  { slug: 'banh-mi-nho-kho-oc-cho', title: 'Bánh Mì Nho Khô Óc Chó' },
  { slug: 'banh-bao-nhan-thit', title: 'Bánh Bao Nhân Thịt Trứng Cút' },
  { slug: 'banh-mi-bo-toi-pho-mai', title: 'Bánh Mì Bơ Tỏi Phô Mai' },
  { slug: 'banh-su-kem', title: 'Bánh Su Kem Nhân Custard' },
  { slug: 'eclair-chocolate', title: 'Éclair Chocolate' },
  { slug: 'tart-trung-bo-dao-nha', title: 'Bánh Tart Trứng Bồ Đào Nha' },
  { slug: 'banh-pateso', title: 'Bánh Pateso (Pâté Chaud)' },
  { slug: 'banh-mi-ngot-nhan-dua', title: 'Bánh Mì Ngọt Nhân Dừa' },
  { slug: 'bagel-me', title: 'Bagel Mè' },
  { slug: 'banh-mi-nguyen-cam-mat-ong', title: 'Bánh Mì Nguyên Cám Mật Ong' },
  { slug: 'donut-phu-duong', title: 'Donut Chiên Phủ Đường' },
  { slug: 'sourdough-co-ban', title: 'Bánh Mì Sourdough Cơ Bản' },
] as const;

export const VIETNAMESE_RECIPES = [
  { slug: 'banh-bo-nuong-la-dua', title: 'Bánh Bò Nướng Lá Dứa' },
  { slug: 'banh-bo-hap-thot-not', title: 'Bánh Bò Hấp Đường Thốt Nốt' },
  { slug: 'banh-da-lon', title: 'Bánh Da Lợn Đậu Xanh Lá Dứa' },
  { slug: 'banh-flan-caramel', title: 'Bánh Flan Caramel' },
  { slug: 'banh-chuoi-nuong', title: 'Bánh Chuối Nướng Nước Cốt Dừa' },
  { slug: 'banh-khoai-mi-nuong', title: 'Bánh Khoai Mì Nướng' },
  { slug: 'banh-trung-thu-thap-cam', title: 'Bánh Trung Thu Nướng Thập Cẩm' },
  { slug: 'banh-trung-thu-dau-xanh', title: 'Bánh Trung Thu Đậu Xanh Trứng Muối' },
  { slug: 'banh-deo-hat-sen', title: 'Bánh Dẻo Nhân Hạt Sen' },
  { slug: 'banh-pia-sau-rieng', title: 'Bánh Pía Sầu Riêng Trứng Muối' },
  { slug: 'banh-cam-dau-xanh', title: 'Bánh Cam Nhân Đậu Xanh' },
  { slug: 'banh-tieu-me', title: 'Bánh Tiêu Mè' },
  { slug: 'banh-chuoi-hap', title: 'Bánh Chuối Hấp Nước Cốt Dừa' },
  { slug: 'banh-it-tran', title: 'Bánh Ít Trần Nhân Đậu Xanh' },
  { slug: 'banh-gan-nuong', title: 'Bánh Gan Nướng Kiểu Khmer' },
  { slug: 'rau-cau-dua-hai-lop', title: 'Rau Câu Dừa Hai Lớp' },
  { slug: 'banh-khoai-lang-chien-me', title: 'Bánh Khoai Lang Chiên Mè' },
  { slug: 'banh-bi-do-hap-dua', title: 'Bánh Bí Đỏ Hấp Dừa' },
  { slug: 'banh-su-se', title: 'Bánh Su Sê (Phu Thê)' },
  { slug: 'banh-tai-heo', title: 'Bánh Tai Heo Giòn Rụm' },
] as const;

export const COOKIE_DESSERT_RECIPES = [
  { slug: 'cookies-chocolate-chip', title: 'Cookies Chocolate Chip Mềm Dẻo' },
  { slug: 'banh-quy-bo-dan-mach', title: 'Bánh Quy Bơ Đan Mạch' },
  { slug: 'macaron-ganache', title: 'Macaron Pháp Nhân Ganache' },
  { slug: 'brownies-fudgy', title: 'Brownies Chocolate Fudgy' },
  { slug: 'madeleine-bo-chanh', title: 'Bánh Madeleine Bơ Chanh' },
  { slug: 'financier-hanh-nhan', title: 'Financier Hạnh Nhân Bơ Nâu' },
  { slug: 'tart-chanh-meringue', title: 'Tart Chanh Meringue' },
  { slug: 'apple-pie', title: 'Bánh Táo Nướng (Apple Pie)' },
  { slug: 'panna-cotta-chanh-day', title: 'Panna Cotta Chanh Dây' },
  { slug: 'creme-brulee-vani', title: 'Crème Brûlée Vani' },
  { slug: 'muffin-viet-quat', title: 'Muffin Việt Quất' },
  { slug: 'scone-nho-kho', title: 'Scone Nho Khô Kem Sữa' },
  { slug: 'banh-quy-yen-mach', title: 'Bánh Quy Yến Mạch Nho Khô' },
  { slug: 'tuile-hanh-nhan', title: 'Bánh Ngói Hạnh Nhân (Tuile)' },
  { slug: 'cookies-matcha-chocolate-trang', title: 'Cookies Matcha Chocolate Trắng' },
  { slug: 'tart-trai-cay-custard', title: 'Tart Trái Cây Kem Custard' },
  { slug: 'pudding-xoai-sua-dua', title: 'Pudding Xoài Sữa Dừa' },
  { slug: 'bread-pudding', title: 'Bánh Pudding Bánh Mì' },
  { slug: 'waffle-gion', title: 'Bánh Waffle Giòn' },
  { slug: 'souffle-pancake', title: 'Pancake Nhật Bông Xốp (Soufflé Pancake)' },
] as const;

export const ALL_RECIPES = [
  ...CORE_RECIPES,
  ...CAKE_RECIPES,
  ...BREAD_RECIPES,
  ...VIETNAMESE_RECIPES,
  ...COOKIE_DESSERT_RECIPES,
] as const;

export type RecipeSlug = (typeof ALL_RECIPES)[number]['slug'];

/** New vendors (seed.ts already has vendor.hoasen = Hoa Sen Bakery and vendor.mattroi = Sunrise Patisserie). */
export const NEW_VENDORS = [
  { email: 'vendor.banhmisaigon@example.com', brand: 'Bánh Mì Sài Gòn Xưa', specialty: 'nguyên liệu và dụng cụ làm bánh mì: bột mì số 13, men, rổ ủ, dao rạch' },
  { email: 'vendor.maisonrose@example.com', brand: 'Maison Rose', specialty: 'nguyên liệu bánh Pháp: bơ lá, chocolate couverture, gelatin, khuôn tart' },
  { email: 'vendor.quehuong@example.com', brand: 'Bánh Quê Hương', specialty: 'nguyên liệu bánh truyền thống Việt: bột gạo, bột năng, nước cốt dừa, lá dứa' },
  { email: 'vendor.greenleaf@example.com', brand: 'Green Leaf Bakery', specialty: 'nguyên liệu làm bánh healthy: bột nguyên cám, yến mạch, hạt, mật ong' },
  { email: 'vendor.matchahouse@example.com', brand: 'Matcha House Đà Lạt', specialty: 'bột matcha, đậu đỏ, chocolate trắng và cà phê làm bánh' },
  { email: 'vendor.cookiejar@example.com', brand: 'The Cookie Jar', specialty: 'nguyên liệu và khuôn làm cookies, brownies: chocolate, bơ, bột hạnh nhân' },
  { email: 'vendor.ngocmai@example.com', brand: 'Ngọc Mai Cake', specialty: 'nguyên liệu và dụng cụ làm bánh kem: kem tươi, cream cheese, bàn xoay, túi bắt kem' },
  { email: 'vendor.bepbanh@example.com', brand: 'Bếp Bánh Supply', specialty: 'dụng cụ và máy làm bánh: lò nướng, máy đánh trứng, cân, khay nướng' },
] as const;
