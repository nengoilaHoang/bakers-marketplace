import type { StorefrontSeed } from './storefronts.js';

// One storefront per community shop (keyed by vendor email). Each shop gets its own palette,
// fonts, hero and layout so the storefront editor has varied, realistic data to open.
// Hero pictures reuse seed photos already on S3 (recipe-*, tool-*), see docs/SEED_IMAGE_CREDITS.md.

const typo = (
  headingFont: string,
  bodyFont: string,
  headingWeight = 700,
  headingLetterSpacing = -0.01,
) => ({
  headingFont,
  bodyFont,
  headingWeight,
  bodyWeight: 400,
  headingLineHeight: 1.2,
  bodyLineHeight: 1.6,
  headingLetterSpacing,
  bodyLetterSpacing: 0,
});

const card = (
  ratio: StorefrontSeed['card']['ratio'],
  radius: number,
  surface: StorefrontSeed['card']['surface'] = {
    backgroundColor: 'colorSurface',
  },
  unitSeparator: StorefrontSeed['card']['unitSeparator'] = '/',
): StorefrontSeed['card'] => ({
  ratio,
  radius,
  surface,
  showSubtitle: false,
  unitSeparator,
});

const BASE_THEMES: Record<string, Omit<StorefrontSeed, 'features' | 'featureLayout' | 'about'>> = {
  'vendor.banhmisaigon@example.com': {
    releaseName: 'Bản chính thức – Sài Gòn Xưa',
    palette: {
      background: '#fbf6ec',
      surface: '#f3e6cc',
      border: '#e0cfa9',
      textPrimary: '#2b1d12',
      textSecondary: '#6b5440',
      primary: '#b5452b',
      primaryForeground: '#ffffff',
      secondary: '#2f4a3a',
      secondaryForeground: '#ffffff',
      accent: '#e0a526',
      accentForeground: '#2b1d12',
    },
    typography: typo('Merriweather', 'Roboto', 900, -0.02),
    hero: {
      image: 'recipe-banh-mi-viet-nam',
      alt: 'Ổ bánh mì vỏ giòn vừa ra lò',
      eyebrow: 'TỪ LÒ BÁNH MÌ SÀI GÒN',
      title: 'Nguyên liệu cho ổ bánh mì giòn rụm',
      subtitle:
        'Bột mì số 13, men tươi, rổ ủ và dao rạch – đúng thứ thợ lò Sài Gòn vẫn dùng mỗi sáng.',
      position: 'middle-left',
      contentSize: 'large',
      aspect: '21:9',
      textColor: 'colorPrimaryForeground',
      overlay: { type: 'gradient', color: '#18181b', opacity: 85 },
      primaryLabel: 'Xem nguyên liệu',
      secondaryLabel: 'Câu chuyện của lò',
    },
    intro:
      '<h2 style="text-align: center;">Bánh mì ngon bắt đầu từ bột</h2><p style="text-align: center;">Chúng tôi chọn bột, men và dụng cụ theo kinh nghiệm hơn 20 năm đứng lò, để bạn nướng được ổ bánh mì vỏ mỏng, ruột xốp ngay tại nhà.</p>',
    homeFeed: { title: 'Hàng mới về lò', preset: 'new_arrivals' },
    card: card('4:3', 6),
    collectionIntro:
      '<h2>Tất cả nguyên liệu &amp; dụng cụ</h2><p>Lọc theo nhu cầu: làm bánh mì Việt, bánh mì ngọt hay sandwich.</p>',
  },

  'vendor.maisonrose@example.com': {
    releaseName: 'Bản chính thức – Maison Rose',
    palette: {
      background: '#fffafb',
      surface: '#fdeef2',
      border: '#f3d3dd',
      textPrimary: '#3a1f2b',
      textSecondary: '#85606f',
      primary: '#c2185b',
      primaryForeground: '#ffffff',
      secondary: '#3a1f2b',
      secondaryForeground: '#ffffff',
      accent: '#e8a0b4',
      accentForeground: '#3a1f2b',
    },
    typography: typo('Playfair Display', 'Montserrat', 600, 0),
    hero: {
      image: 'recipe-macaron-ganache',
      alt: 'Những chiếc macaron nhiều màu',
      eyebrow: 'PÂTISSERIE FRANÇAISE',
      title: 'Nguyên liệu cho bánh Pháp tinh tế',
      subtitle: 'Bơ lá, chocolate couverture và khuôn tart cho những mẻ bánh đẹp như ở Paris.',
      position: 'middle-center',
      contentSize: 'impact',
      aspect: '16:9',
      textColor: '#ffffff',
      overlay: { type: 'solid', color: '#18181b', opacity: 45 },
      primaryLabel: 'Khám phá ngay',
      secondaryLabel: 'Về Maison Rose',
    },
    intro:
      '<h2 style="text-align: center;">Bonjour!</h2><p style="text-align: center;">Từng nguyên liệu được chọn để lớp vỏ croissant phân tầng rõ, ganache bóng mịn và macaron có “chân” đẹp.</p>',
    homeFeed: { title: 'Được yêu thích nhất', preset: 'best_sellers' },
    card: card('4:5', 18, {}, 'per'),
    collectionIntro:
      '<h2 style="text-align: center;">La Collection</h2><p style="text-align: center;">Mọi thứ bạn cần cho tiệm bánh Pháp tại gia.</p>',
  },

  'vendor.quehuong@example.com': {
    releaseName: 'Bản chính thức – Bánh Quê Hương',
    palette: {
      background: '#f8faf3',
      surface: '#e9f1dc',
      border: '#cfdcb8',
      textPrimary: '#1f2d16',
      textSecondary: '#5a6b4b',
      primary: '#4f7a28',
      primaryForeground: '#ffffff',
      secondary: '#8a5a2b',
      secondaryForeground: '#ffffff',
      accent: '#f2c14e',
      accentForeground: '#1f2d16',
    },
    typography: typo('Lora', 'Lexend', 700, 0),
    hero: {
      image: 'recipe-banh-bo-hap-thot-not',
      alt: 'Bánh bò hấp đường thốt nốt',
      eyebrow: 'HƯƠNG VỊ TUỔI THƠ',
      title: 'Bánh quê, làm tại bếp nhà',
      subtitle: 'Bột gạo, bột năng, nước cốt dừa và lá dứa tươi cho những món bánh dân dã.',
      position: 'middle-left',
      contentSize: 'large',
      aspect: '16:9',
      textColor: 'colorPrimaryForeground',
      overlay: { type: 'solid', color: '#1f2d16', opacity: 50 },
      primaryLabel: 'Mua nguyên liệu',
    },
    intro:
      '<h2>Bếp cô Hạnh</h2><p>Mỗi gói bột đều được cô Hạnh dùng thử trước khi bán, để bánh bò nở rễ tre và bánh da lợn mềm dẻo.</p>',
    homeFeed: { title: 'Nguyên liệu mới', preset: 'new_arrivals' },
    card: card('1:1', 12, { backgroundColor: 'colorSurface' }, '/'),
    collectionIntro: '<h2>Chợ quê online</h2><p>Nguyên liệu bánh truyền thống Việt Nam.</p>',
  },

  'vendor.greenleaf@example.com': {
    releaseName: 'Bản chính thức – Green Leaf',
    palette: {
      background: '#ffffff',
      surface: '#f1f6f1',
      border: '#dbe7dc',
      textPrimary: '#17301f',
      textSecondary: '#5d7363',
      primary: '#2e7d4f',
      primaryForeground: '#ffffff',
      secondary: '#c9e4d1',
      secondaryForeground: '#17301f',
      accent: '#f4a259',
      accentForeground: '#17301f',
    },
    typography: typo('Plus Jakarta Sans', 'Plus Jakarta Sans', 800, -0.03),
    hero: {
      image: 'recipe-banh-mi-nguyen-cam-mat-ong',
      alt: 'Ổ bánh mì nguyên cám',
      eyebrow: 'HEALTHY BAKING',
      title: 'Làm bánh lành mạnh, không khó',
      subtitle: 'Bột nguyên cám, yến mạch, các loại hạt và mật ong nguyên chất.',
      position: 'top-left',
      ctaPosition: 'bottom-left',
      contentSize: 'medium',
      aspect: '21:9',
      textColor: 'colorTextPrimary',
      overlay: { type: 'solid', color: 'colorBackground', opacity: 60 },
      primaryLabel: 'Bắt đầu mua sắm',
      secondaryLabel: 'Về Green Leaf',
    },
    intro:
      '<h2>Ít đường, nhiều hạt</h2><p>Green Leaf chọn nguyên liệu nguyên cám, ít qua chế biến, phù hợp cho chế độ ăn lành mạnh.</p>',
    homeFeed: { title: 'Bán chạy tuần này', preset: 'best_sellers' },
    card: card('1:1', 24, { backgroundColor: 'colorSurface' }),
    collectionIntro: '<h2>Kệ hàng healthy</h2><p>Lọc theo giá, tình trạng còn hàng và thẻ.</p>',
  },

  'vendor.matchahouse@example.com': {
    releaseName: 'Bản chính thức – Matcha House',
    palette: {
      background: '#f6f7f0',
      surface: '#e7ecd9',
      border: '#cdd6b4',
      textPrimary: '#22301a',
      textSecondary: '#5f6b52',
      primary: '#5b7b2f',
      primaryForeground: '#ffffff',
      secondary: '#6b4f3a',
      secondaryForeground: '#ffffff',
      accent: '#d9c27a',
      accentForeground: '#22301a',
    },
    typography: typo('Fraunces', 'Inter', 600, -0.01),
    hero: {
      image: 'recipe-cookies-matcha-chocolate-trang',
      alt: 'Cookies matcha chocolate trắng',
      eyebrow: 'TỪ ĐÀ LẠT',
      title: 'Matcha thơm, đậu đỏ bùi',
      subtitle: 'Bột matcha nguyên chất, đậu đỏ và chocolate trắng cho những chiếc bánh xanh mát.',
      position: 'middle-right',
      ctaPosition: 'bottom-right',
      contentSize: 'large',
      aspect: '16:9',
      textColor: '#ffffff',
      overlay: { type: 'solid', color: '#22301a', opacity: 40 },
      primaryLabel: 'Chọn matcha',
    },
    intro:
      '<h2 style="text-align: center;">Một tách trà, một chiếc bánh</h2><p style="text-align: center;">Matcha House chọn bột matcha theo độ xanh và vị chát, phù hợp từng loại bánh.</p>',
    homeFeed: { title: 'Mới từ Đà Lạt', preset: 'new_arrivals' },
    card: card('4:5', 14, { backgroundColor: 'colorSurface' }, 'per'),
    collectionIntro:
      '<h2>Góc matcha</h2><p>Bột matcha, đậu đỏ, chocolate trắng và cà phê làm bánh.</p>',
  },

  'vendor.cookiejar@example.com': {
    releaseName: 'Bản chính thức – The Cookie Jar',
    palette: {
      background: '#fff8ef',
      surface: '#ffe9cc',
      border: '#f3cf9f',
      textPrimary: '#3b2412',
      textSecondary: '#7a5a3f',
      primary: '#d9480f',
      primaryForeground: '#ffffff',
      secondary: '#3b2412',
      secondaryForeground: '#fff8ef',
      accent: '#ffd43b',
      accentForeground: '#3b2412',
    },
    typography: typo('Montserrat', 'Lexend', 800, -0.02),
    hero: {
      image: 'recipe-cookies-chocolate-chip',
      alt: 'Cookies chocolate chip',
      eyebrow: 'COOKIES & BROWNIES',
      title: 'Lọ bánh quy không bao giờ trống',
      subtitle: 'Chocolate, bơ, bột hạnh nhân và khuôn cắt cho mọi mẻ cookies.',
      position: 'middle-center',
      contentSize: 'impact',
      aspect: '16:9',
      textColor: '#ffffff',
      overlay: { type: 'gradient', color: '#3b2412', opacity: 90 },
      primaryLabel: 'Mua ngay',
      secondaryLabel: 'Chuyện của Jar',
    },
    intro:
      '<h2 style="text-align: center;">Giòn ngoài, dẻo trong</h2><p style="text-align: center;">Bí quyết cookies ngon là bơ thật, đường nâu và chocolate chất lượng.</p>',
    homeFeed: { title: 'Bán chạy nhất', preset: 'best_sellers' },
    card: card('1:1', 20, { backgroundColor: 'colorSurface' }),
    collectionIntro: '<h2>Cả lọ nguyên liệu</h2><p>Mọi thứ cho cookies và brownies.</p>',
  },

  'vendor.ngocmai@example.com': {
    releaseName: 'Bản chính thức – Ngọc Mai Cake',
    palette: {
      background: '#fdfbff',
      surface: '#f3ecfa',
      border: '#e2d4f0',
      textPrimary: '#2e1f3d',
      textSecondary: '#76648a',
      primary: '#8e44ad',
      primaryForeground: '#ffffff',
      secondary: '#f7c6d9',
      secondaryForeground: '#2e1f3d',
      accent: '#f39cb6',
      accentForeground: '#2e1f3d',
    },
    typography: typo('Newsreader', 'Inter', 600, 0),
    hero: {
      image: 'recipe-banh-kem-dau-tuoi',
      alt: 'Bánh kem dâu tươi',
      eyebrow: 'BÁNH KEM XỨ HUẾ',
      title: 'Mỗi chiếc bánh kem là một lời chúc',
      subtitle:
        'Kem tươi, cream cheese, bàn xoay và túi bắt kem cho những chiếc bánh sinh nhật xinh xắn.',
      position: 'middle-center',
      contentSize: 'large',
      aspect: '16:9',
      textColor: 'colorTextPrimary',
      overlay: { type: 'solid', color: '#ffffff', opacity: 55 },
      primaryLabel: 'Xem dụng cụ',
      secondaryLabel: 'Về Ngọc Mai',
    },
    intro:
      '<h2>Trang trí bánh kem dễ hơn bạn nghĩ</h2><p>Bộ dụng cụ cơ bản cùng kem tươi đúng loại là đủ để bắt đầu.</p>',
    homeFeed: { title: 'Hàng mới', preset: 'new_arrivals' },
    card: card('4:5', 16, {}),
    collectionIntro:
      '<h2>Dụng cụ &amp; nguyên liệu bánh kem</h2><p>Chọn theo món bạn định làm.</p>',
  },

  'vendor.bepbanh@example.com': {
    releaseName: 'Bản chính thức – Bếp Bánh Supply',
    palette: {
      background: '#f7f7f5',
      surface: '#ececea',
      border: '#d4d4cf',
      textPrimary: '#1d1d1b',
      textSecondary: '#5f5f5a',
      primary: '#1d1d1b',
      primaryForeground: '#ffffff',
      secondary: '#e85d04',
      secondaryForeground: '#ffffff',
      accent: '#e85d04',
      accentForeground: '#ffffff',
    },
    typography: typo('Space Grotesk', 'Inter', 700, -0.03),
    hero: {
      image: 'step-cream-butter-sugar',
      alt: 'Máy đánh trứng để bàn',
      eyebrow: 'THIẾT BỊ LÀM BÁNH',
      title: 'Dụng cụ bền, bếp bánh gọn',
      subtitle: 'Lò nướng, máy đánh trứng, cân điện tử và khay nướng – bảo hành chính hãng.',
      position: 'middle-left',
      contentSize: 'large',
      aspect: '21:9',
      textColor: '#ffffff',
      overlay: { type: 'solid', color: '#18181b', opacity: 60 },
      primaryLabel: 'Xem thiết bị',
      secondaryLabel: 'Chính sách bảo hành',
    },
    intro:
      '<h2>Chọn đúng dụng cụ, làm bánh nhàn hơn</h2><p>Tư vấn miễn phí theo nhu cầu: làm bánh tại nhà hay mở tiệm nhỏ.</p>',
    homeFeed: { title: 'Thiết bị mới', preset: 'new_arrivals' },
    card: card('1:1', 4, { backgroundColor: 'colorSurface' }),
    collectionIntro: '<h2>Kho dụng cụ</h2><p>Sắp xếp theo giá hoặc hàng mới.</p>',
  },
};

// Pictures and extra sections for every shop, so each storefront opens as a full page:
// photo tiles instead of empty colour blocks, a story, a second product row, a closing banner
// and an About page with a banner and a gallery. Keys are seed photos on S3 (docs/SEED_IMAGE_CREDITS.md).
type ShopExtras = Required<Pick<StorefrontSeed, 'features' | 'about'>> &
  Pick<
    StorefrontSeed,
    | 'features'
    | 'announcement'
    | 'story'
    | 'secondFeed'
    | 'perks'
    | 'closing'
    | 'collectionHero'
    | 'aboutHero'
    | 'gallery'
    | 'contact'
    | 'about'
  >;

const photo = (image: string, title: string, text: string, alt = title) => ({
  surface: {},
  html: '',
  image,
  alt,
  title,
  text,
});

const contact = (hours: string, address: string) =>
  `<h3 style="text-align: center;">Ghé tiệm</h3><p style="text-align: center;">${hours} · ${address}</p><p style="text-align: center;"><strong>Nhắn tin cho tiệm ngay trên Bakers Marketplace</strong></p>`;

const SHOP_EXTRAS: Record<string, ShopExtras> = {
  'vendor.banhmisaigon@example.com': {
    announcement:
      '<strong>Men tươi về mỗi thứ Hai</strong> · Giao nội thành TP.HCM trong ngày cho đơn trước 14:00',
    features: [
      photo(
        'recipe-sourdough-co-ban',
        'Bột chuẩn lò',
        'Bột mì số 13 nhiều gluten, ruột bánh dai và xốp.',
        'Ổ bánh mì sourdough rắc bột',
      ),
      photo(
        'step-proof-dough',
        'Men tươi mỗi tuần',
        'Bảo quản lạnh, khối bột nở đều.',
        'Khối bột đang ủ trong âu',
      ),
      photo(
        'tool-proofing-basket',
        'Dụng cụ thợ lò',
        'Rổ ủ mây, dao rạch, khay đục lỗ.',
        'Rổ ủ bột bằng mây',
      ),
    ],
    story: {
      image: 'step-score-bread',
      alt: 'Mặt bánh mì được rạch hoa văn trước khi nướng',
      title: 'Rạch bánh như thợ lò',
      subtitle: 'Một đường dao quyết định vỏ bánh',
      label: 'Xem dao rạch',
      url: '/products',
      html: '<p><strong>MẸO CỦA LÒ</strong></p><h2>Vỏ giòn nhờ hơi nước</h2><p>Rạch một đường dứt khoát, nghiêng dao 30 độ, rồi cho bánh vào lò có khay nước sôi. Hơi nước giữ vỏ mềm trong 10 phút đầu để bánh nở hết cỡ, sau đó vỏ khô lại và giòn rụm.</p><p><strong>1.</strong> Bột mì số 13 cho ruột dai</p><p><strong>2.</strong> Ủ lạnh qua đêm cho vị chua nhẹ</p><p><strong>3.</strong> Rạch sâu 0,5cm ngay trước khi nướng</p><p><em>Lò nhà 220°C, 20–25 phút cho ổ 300g.</em></p>',
    },
    secondFeed: {
      eyebrow: 'ĐƯỢC MUA NHIỀU',
      title: 'Thợ làm bánh tin dùng',
      preset: 'best_sellers',
    },
    perks: [
      { title: 'Đóng gói chống ẩm', text: 'Bột và men hút chân không.' },
      { title: 'Tư vấn công thức', text: 'Hỏi thợ lò qua tin nhắn.' },
      { title: 'Giao toàn quốc', text: 'Nội thành nhận trong ngày.' },
    ],
    closing: {
      image: 'product-banh-mi-baguette-vo-gion',
      alt: 'Ổ bánh mì baguette vỏ giòn',
      title: 'Nướng ổ bánh mì đầu tiên của bạn',
      subtitle: 'Đủ bột, men và dụng cụ chỉ trong một giỏ hàng.',
      label: 'Xem tất cả sản phẩm',
    },
    collectionHero: {
      image: 'step-bake-bread',
      alt: 'Lò nướng bánh mì bằng gạch',
      title: 'Kho của lò Sài Gòn Xưa',
      subtitle: 'Bột, men, dụng cụ và đồ khô.',
    },
    aboutHero: {
      image: 'step-shape-bread',
      alt: 'Tủ bánh mì tạo hình ngộ nghĩnh của lò',
      eyebrow: 'TỪ 2003',
      title: 'Một lò bánh mì nhỏ giữa Sài Gòn',
      subtitle: 'Hơn 20 năm thức dậy lúc 3 giờ sáng để kịp mẻ bánh đầu tiên.',
    },
    about:
      '<h2>Câu chuyện của lò</h2><p>Sài Gòn Xưa bắt đầu từ một lò bánh mì gạch trên đường Nguyễn Trãi. Khách quen hỏi mua bột và men để tự nướng ở nhà nhiều đến mức chúng tôi mở luôn một góc bán nguyên liệu.</p><p>Mỗi loại bột, men và dụng cụ trên kệ đều là thứ thợ lò của tiệm dùng hằng ngày. Bạn cần tư vấn công thức, cứ nhắn cho tiệm.</p>',
    gallery: [
      {
        image: 'recipe-banh-mi-hoa-cuc',
        alt: 'Bánh mì hoa cúc',
        title: 'Bánh mì hoa cúc',
        subtitle: 'Bột mì số 13, bơ lạt',
      },
      {
        image: 'recipe-bagel-me',
        alt: 'Bánh bagel rắc mè',
        title: 'Bagel mè',
        subtitle: 'Luộc rồi mới nướng',
      },
      {
        image: 'recipe-banh-mi-nho-kho-oc-cho',
        alt: 'Bánh mì nho khô óc chó',
        title: 'Nho khô óc chó',
        subtitle: 'Men tươi ủ lạnh',
      },
    ],
    contact: contact('Mở cửa 5:00 – 20:00 mỗi ngày', '128 Nguyễn Trãi, Phường Bến Thành, TP.HCM'),
  },

  'vendor.maisonrose@example.com': {
    announcement:
      '<strong>Bơ lá Pháp đã về hàng</strong> · Miễn phí túi giữ lạnh cho đơn có bơ và kem',
    features: [
      photo(
        'recipe-croissant-bo-phap',
        'Bơ lá Pháp',
        'Bơ 82% béo cho croissant nhiều lớp.',
        'Bánh croissant vàng giòn',
      ),
      photo(
        'recipe-opera-cake',
        'Chocolate couverture',
        'Cacao 54–70% cho ganache bóng mịn.',
        'Bánh opera nhiều lớp chocolate',
      ),
      photo('recipe-tart-chanh-meringue', 'Khuôn tart', 'Đế rời, chống dính.', 'Bánh tart chanh'),
      photo(
        'product-entremet-vai-hoa-hong',
        'Gelatin lá',
        'Cho mousse đứng form.',
        'Bánh mousse vải hoa hồng',
      ),
    ],
    story: {
      image: 'recipe-pain-au-chocolat',
      alt: 'Bánh pain au chocolat',
      title: 'Pain au chocolat',
      subtitle: '27 lớp bơ, 2 thỏi chocolate',
      label: 'Mua bơ lá',
      url: '/products',
      html: '<p><strong>LA RECETTE</strong></p><h2>Cán bột ba lần gấp</h2><p>Giữ bột và bơ cùng ở 4°C, gấp ba ba lần, mỗi lần nghỉ lạnh 30 phút. Bơ không chảy là lớp vỏ sẽ tách tầng rõ như ở tiệm bánh Paris.</p><p><strong>1.</strong> Bơ lá 82% béo, để lạnh 4°C</p><p><strong>2.</strong> Gấp ba, ba lần, nghỉ 30 phút mỗi lần</p><p><strong>3.</strong> Ủ bánh ở 26°C đến khi nở gấp đôi</p><p><em>Mẹo: phết một lớp trứng mỏng, nướng 190°C trong 18 phút.</em></p>',
    },
    secondFeed: {
      eyebrow: 'NOUVEAUTÉS',
      title: 'Hàng mới về',
      preset: 'new_arrivals',
    },
    perks: [
      { title: 'Giữ lạnh 2–8°C', text: 'Bơ, kem giao kèm đá gel.' },
      { title: 'Nhập khẩu chính ngạch', text: 'Có hoá đơn, hạn dùng rõ.' },
      { title: 'Công thức tặng kèm', text: 'Mỗi đơn một thẻ công thức.' },
    ],
    closing: {
      image: 'product-canele-bordeaux-maison-rose',
      alt: 'Bánh canelé Bordeaux',
      title: 'Một góc Paris trong bếp nhà bạn',
      subtitle: 'Nguyên liệu chuẩn, công thức rõ ràng.',
      label: 'Khám phá La Collection',
    },
    collectionHero: {
      image: 'product-mille-feuille-vani',
      alt: 'Bánh mille-feuille vani',
      title: 'Tiệm bánh Pháp tại gia',
      subtitle: 'Bơ, chocolate, khuôn và gelatin cho bánh Pháp.',
    },
    aboutHero: {
      image: 'product-croissant-bo-maison-rose',
      alt: 'Mẻ croissant bơ vừa ra lò',
      eyebrow: 'DEPUIS 2016',
      title: 'Maison Rose Pâtisserie',
      subtitle: 'Từ một lớp học bánh Pháp nhỏ trên phố Hàng Bài.',
    },
    about:
      '<h2>Niềm yêu bánh Pháp</h2><p>Maison Rose ra đời sau những năm học bánh ở Lyon. Về nước, chúng tôi khó tìm được bơ lá và chocolate couverture đúng chuẩn, nên tự nhập về rồi chia sẻ cho học viên.</p><p>Nay tiệm gửi nguyên liệu đi khắp cả nước, kèm công thức và mẹo để bạn tự tin làm croissant, tart và macaron tại nhà.</p>',
    gallery: [
      {
        image: 'recipe-eclair-chocolate',
        alt: 'Bánh éclair chocolate',
        title: 'Éclair chocolate',
        subtitle: 'Choux giòn, kem mịn',
      },
      {
        image: 'recipe-tart-trai-cay-custard',
        alt: 'Tart trái cây custard',
        title: 'Tart framboise',
        subtitle: 'Custard vani',
      },
      {
        image: 'recipe-financier-hanh-nhan',
        alt: 'Bánh financier hạnh nhân',
        title: 'Financier',
        subtitle: 'Bơ nâu, bột hạnh nhân',
      },
    ],
    contact: contact('Mở cửa 8:00 – 21:00, nghỉ thứ Hai', '45 Hàng Bài, Phường Hoàn Kiếm, Hà Nội'),
  },

  'vendor.quehuong@example.com': {
    announcement: '<strong>Lá dứa tươi hái mỗi sáng</strong> · Giao trong ngày tại Cần Thơ',
    features: [
      photo('ing-rice-flour', 'Bột gạo xay', 'Xay mịn, không pha tạp.', 'Bột gạo trắng mịn'),
      photo('ing-coconut-milk', 'Nước cốt dừa', 'Béo thơm, đóng hộp tiện dùng.', 'Nước cốt dừa'),
      photo('ing-pandan', 'Lá dứa tươi', 'Xanh thơm, giao trong ngày.', 'Lá dứa tươi'),
      photo('ing-banana-leaf', 'Lá chuối', 'Gói bánh, lót khuôn hấp.', 'Lá chuối xanh'),
    ],
    story: {
      image: 'recipe-banh-da-lon',
      alt: 'Bánh da lợn nhiều lớp',
      title: 'Bánh da lợn chín lớp',
      subtitle: 'Món bánh tuổi thơ',
      label: 'Mua bột năng',
      url: '/products',
      html: '<p><strong>CÔNG THỨC CÔ HẠNH</strong></p><h2>Hấp từng lớp, đừng vội</h2><p>Mỗi lớp bột chỉ đổ mỏng chừng nửa phân, hấp 5 phút cho mặt se lại rồi mới đổ lớp tiếp theo. Nhờ vậy bánh tách lớp đẹp, cắt ra không dính.</p><p><strong>1.</strong> Bột năng và bột gạo theo tỉ lệ 3:1</p><p><strong>2.</strong> Nước cốt dừa pha loãng cho lớp trắng</p><p><strong>3.</strong> Lá dứa xay lọc cho lớp xanh</p><p><em>Mẹo: thoa chút dầu lên dao trước khi cắt.</em></p>',
    },
    secondFeed: {
      eyebrow: 'KHÁCH QUEN HAY MUA',
      title: 'Bán chạy ở chợ quê',
      preset: 'best_sellers',
    },
    perks: [
      { title: 'Bột xay mới', text: 'Xay theo mẻ, không để lâu.' },
      { title: 'Công thức miền Tây', text: 'In kèm theo mỗi gói bột.' },
      { title: 'Giao trong ngày', text: 'Nội thành Cần Thơ.' },
    ],
    closing: {
      image: 'recipe-banh-it-tran',
      alt: 'Bánh ít trần nhân đậu xanh',
      title: 'Giữ hương vị bánh quê',
      subtitle: 'Bột gạo, bột nếp, đậu xanh và lá dứa – đủ cho một mâm bánh.',
      label: 'Đi chợ quê online',
    },
    collectionHero: {
      image: 'recipe-banh-khoai-mi-nuong',
      alt: 'Bánh khoai mì nướng',
      title: 'Nguyên liệu bánh quê',
      subtitle: 'Nguyên liệu bánh truyền thống Việt Nam.',
    },
    aboutHero: {
      image: 'recipe-banh-cam-dau-xanh',
      alt: 'Bánh cam nhân đậu xanh',
      eyebrow: 'BẾP CÔ HẠNH',
      title: 'Hương vị bánh quê miền Tây',
      subtitle: 'Ba thế hệ làm bánh ở Cần Thơ.',
    },
    about:
      '<h2>Gian bếp của cô Hạnh</h2><p>Cô Hạnh lớn lên bên lò bánh của bà ngoại ở Cần Thơ: bánh bò, bánh da lợn, bánh ít mỗi dịp giỗ chạp. Cô mở tiệm ngay tại Cần Thơ để giữ lại những món bánh ấy.</p><p>Mỗi gói bột trên kệ đều được cô làm thử trước khi bán, để bánh bò nở rễ tre và bánh da lợn mềm dẻo như ở quê.</p>',
    gallery: [
      {
        image: 'product-banh-tieu-me-que-huong',
        alt: 'Bánh tiêu rắc mè',
        title: 'Bánh tiêu mè',
        subtitle: 'Chiên phồng, rắc mè',
      },
      {
        image: 'recipe-banh-chuoi-nuong',
        alt: 'Bánh chuối nướng',
        title: 'Bánh chuối nướng',
        subtitle: 'Chuối xiêm chín cây',
      },
      {
        image: 'product-banh-pia-sau-rieng-trung-muoi-que-huong',
        alt: 'Bánh pía sầu riêng trứng muối',
        title: 'Bánh pía',
        subtitle: 'Sầu riêng, trứng muối',
      },
    ],
    contact: contact('Mở cửa 6:00 – 19:00 mỗi ngày', '56 Mậu Thân, Phường Ninh Kiều, Cần Thơ'),
  },

  'vendor.greenleaf@example.com': {
    announcement: '<strong>Tuần lễ yến mạch</strong> · Giảm 10% các loại hạt khi mua kèm yến mạch',
    features: [
      photo(
        'ing-whole-wheat-flour',
        'Bột nguyên cám',
        'Giữ nguyên lớp cám giàu chất xơ.',
        'Bột mì nguyên cám',
      ),
      photo('ing-oats', 'Yến mạch cán dẹt', 'Cho granola và bánh quy.', 'Yến mạch cán dẹt'),
      photo('ing-honey', 'Mật ong rừng', 'Nguyên chất, thay đường tinh luyện.', 'Hũ mật ong'),
      photo('ing-walnut', 'Hạt dinh dưỡng', 'Óc chó, hạnh nhân, hạt điều.', 'Hạt óc chó'),
    ],
    story: {
      image: 'product-granola-hat-mix-mat-ong',
      alt: 'Granola hạt mix mật ong',
      title: 'Granola tự làm',
      subtitle: 'Bữa sáng cả tuần trong 20 phút',
      label: 'Mua yến mạch',
      url: '/products',
      html: '<p><strong>CÔNG THỨC CỦA GREEN LEAF</strong></p><h2>Nướng một lần, ăn cả tuần</h2><p>Trộn 300g yến mạch với 150g hạt các loại, 80g mật ong và 40ml dầu dừa. Trải mỏng ra khay, nướng 160°C trong 20 phút, đảo một lần ở phút thứ 10.</p><p><strong>1.</strong> Yến mạch cán dẹt, không dùng loại ăn liền</p><p><strong>2.</strong> Mật ong thay cho đường cát</p><p><strong>3.</strong> Hạt rang sơ trước để thơm hơn</p><p><em>Để nguội hẳn rồi mới cho vào hũ để giữ độ giòn.</em></p>',
    },
    secondFeed: {
      eyebrow: 'MỚI LÊN KỆ',
      title: 'Hàng mới về',
      preset: 'new_arrivals',
    },
    perks: [
      { title: 'Ít qua chế biến', text: 'Ưu tiên nguyên cám, nguyên hạt.' },
      { title: 'Nhãn dinh dưỡng rõ', text: 'Ghi calo, chất xơ, đường.' },
      { title: 'Bao bì giấy', text: 'Hạn chế nhựa dùng một lần.' },
    ],
    closing: {
      image: 'recipe-banh-quy-yen-mach',
      alt: 'Bánh quy yến mạch',
      title: 'Bánh ngon mà vẫn nhẹ bụng',
      subtitle: 'Nguyên liệu healthy cho mẻ bánh tuần này.',
      label: 'Xem kệ hàng healthy',
    },
    collectionHero: {
      image: 'product-banh-mi-hat-chia-hat-lanh',
      alt: 'Bánh mì hạt chia hạt lanh',
      title: 'Nguyên liệu lành mạnh',
      subtitle: 'Bột nguyên cám, yến mạch, hạt và mật ong.',
    },
    aboutHero: {
      image: 'recipe-banana-bread',
      alt: 'Bánh chuối nướng cắt lát',
      eyebrow: 'ĐÀ NẴNG · 2019',
      title: 'Bánh healthy từ Đà Nẵng',
      subtitle: 'Một tiệm bánh healthy nhỏ ở Đà Nẵng.',
    },
    about:
      '<h2>Câu chuyện Green Leaf</h2><p>Green Leaf bắt đầu từ căn bếp của hai bạn trẻ muốn ăn bánh mà không lo đường. Những ổ bánh mì nguyên cám, bánh chuối yến mạch dần có khách quen khắp Đà Nẵng.</p><p>Nay tiệm chia sẻ đúng những nguyên liệu mình dùng: bột nguyên cám, yến mạch, hạt và mật ong nguyên chất.</p>',
    gallery: [
      {
        image: 'recipe-muffin-viet-quat',
        alt: 'Bánh muffin việt quất',
        title: 'Muffin việt quất',
        subtitle: 'Ít đường, nhiều quả',
      },
      {
        image: 'recipe-carrot-cake',
        alt: 'Bánh cà rốt',
        title: 'Carrot cake',
        subtitle: 'Óc chó, quế',
      },
      {
        image: 'ing-blueberry',
        alt: 'Quả việt quất',
        title: 'Việt quất tươi',
        subtitle: 'Về hàng mỗi tuần',
      },
    ],
    contact: contact(
      'Mở cửa 7:00 – 20:00 mỗi ngày',
      '210 Nguyễn Văn Linh, Phường Thanh Khê, Đà Nẵng',
    ),
  },

  'vendor.matchahouse@example.com': {
    announcement: '<strong>Matcha vụ xuân 2026</strong> · Tặng gói trà thử cho đơn từ 300.000đ',
    features: [
      photo(
        'product-bot-matcha-da-lat-nguyen-chat',
        'Matcha làm bánh',
        'Giữ màu xanh tươi sau khi nướng.',
        'Bột matcha pha xanh',
      ),
      photo('ing-red-bean', 'Đậu đỏ Hokkaido', 'Hạt to, nấu nhanh mềm.', 'Đậu đỏ'),
      photo(
        'ing-white-chocolate',
        'Chocolate trắng',
        'Kết hợp hoàn hảo với matcha.',
        'Chocolate trắng',
      ),
      photo('ing-coffee', 'Cà phê Cầu Đất', 'Rang mộc cho gato cà phê.', 'Hạt cà phê rang'),
    ],
    story: {
      image: 'ing-matcha',
      alt: 'Cối đá xay matcha',
      title: 'Matcha xay cối đá',
      subtitle: 'Mịn và xanh cho mọi loại bánh',
      label: 'Chọn matcha',
      url: '/products',
      html: '<p><strong>BÍ QUYẾT MÀU XANH</strong></p><h2>Rây matcha hai lần</h2><p>Matcha dễ vón cục: rây chung với bột mì hai lần rồi mới trộn vào lòng đỏ. Nướng ở 160°C, không quá 35 phút để bánh giữ màu xanh, không bị ngả vàng.</p><p><strong>1.</strong> Matcha làm bánh, không dùng loại pha uống</p><p><strong>2.</strong> Rây chung với bột mì hai lần</p><p><strong>3.</strong> Nướng 160°C, không quá 35 phút</p><p><em>Mẹo: 8g matcha cho khuôn chiffon 20cm.</em></p>',
    },
    secondFeed: {
      eyebrow: 'ĐƯỢC YÊU THÍCH',
      title: 'Khách quen hay chọn',
      preset: 'best_sellers',
    },
    perks: [
      { title: 'Đóng gói kín sáng', text: 'Túi nhôm giữ màu matcha.' },
      { title: 'Thử trước khi mua', text: 'Gói 10g cho người mới.' },
      { title: 'Ghép vị gợi ý', text: 'Matcha, đậu đỏ, chocolate trắng.' },
    ],
    closing: {
      image: 'product-mousse-matcha-16cm-matcha-house',
      alt: 'Mousse matcha với đậu đỏ',
      title: 'Matcha gặp đậu đỏ',
      subtitle: 'Mang hương matcha Đà Lạt về căn bếp của bạn.',
      label: 'Vào góc matcha',
    },
    collectionHero: {
      image: 'recipe-matcha-roll-dau-do',
      alt: 'Bánh cuộn matcha đậu đỏ',
      title: 'Thế giới matcha',
      subtitle: 'Bột matcha, đậu đỏ, chocolate trắng và cà phê.',
    },
    aboutHero: {
      image: 'product-tiramisu-matcha-hu',
      alt: 'Tiramisu matcha trong hũ',
      eyebrow: 'BÊN HỒ XUÂN HƯƠNG',
      title: 'Matcha House Đà Lạt',
      subtitle: 'Quán trà nhỏ, nay gửi hương matcha đi khắp nơi.',
    },
    about:
      '<h2>Từ một quán trà nhỏ</h2><p>Matcha House mở cửa năm 2018 bên hồ Xuân Hương, với vài loại bánh matcha nướng mỗi sáng. Khách du lịch mua bột về làm thử, rồi nhắn hỏi mua thêm.</p><p>Chúng tôi chọn matcha theo độ xanh và vị chát cho từng loại bánh, kèm đậu đỏ nấu sẵn và chocolate trắng để ghép vị.</p>',
    gallery: [
      {
        image: 'product-macaron-matcha-hop-6',
        alt: 'Macaron matcha',
        title: 'Macaron matcha',
        subtitle: 'Nhân chocolate trắng',
      },
      {
        image: 'product-basque-cheesecake-matcha',
        alt: 'Basque cheesecake matcha',
        title: 'Basque matcha',
        subtitle: 'Cháy mặt, mềm lòng',
      },
      {
        image: 'product-financier-matcha-hop-6',
        alt: 'Financier matcha',
        title: 'Financier matcha',
        subtitle: 'Bơ nâu thơm',
      },
    ],
    contact: contact(
      'Mở cửa 7:30 – 21:30 mỗi ngày',
      '18 Trần Hưng Đạo, Phường Xuân Hương - Đà Lạt',
    ),
  },

  'vendor.cookiejar@example.com': {
    announcement:
      '<strong>Mua 3 gói chocolate chip, tặng 1 khuôn cắt</strong> · Áp dụng đến hết tháng',
    features: [
      photo(
        'ing-chocolate-chips',
        'Chocolate chip',
        'Giữ hình khi nướng, chảy khi còn ấm.',
        'Chocolate chip đen',
      ),
      photo('ing-butter', 'Bơ lạt', 'Thơm sữa, cho cookies giòn rìa.', 'Khối bơ lạt'),
      photo('ing-almond-flour', 'Bột hạnh nhân', 'Cho macaron, financier.', 'Hạt hạnh nhân'),
      photo(
        'tool-cookie-cutter',
        'Khuôn cắt cookies',
        'Hơn 20 hình ngộ nghĩnh.',
        'Bộ khuôn cắt cookies nhiều màu',
      ),
    ],
    story: {
      image: 'step-scoop-dough',
      alt: 'Viên bột cookies chocolate chip',
      title: 'Bột cookies ủ lạnh',
      subtitle: 'Bí quyết là để bột nghỉ lạnh',
      label: 'Mua chocolate chip',
      url: '/products',
      html: '<p><strong>BÍ QUYẾT CỦA JAR</strong></p><h2>Ủ bột một đêm</h2><p>Viên bột cookies để ngăn mát 12–24 tiếng: đường tan hết, bột ngấm bơ, bánh nướng ra có vị caramel và rìa giòn hơn hẳn.</p><p><strong>1.</strong> Bơ đun nâu cho vị caramel</p><p><strong>2.</strong> Chocolate chip giữ hình khi nướng</p><p><strong>3.</strong> Ủ lạnh viên bột 12–24 tiếng</p><p><em>Nướng 180°C trong 11 phút, lấy ra khi giữa bánh còn hơi ướt.</em></p>',
    },
    secondFeed: {
      eyebrow: 'VỪA RA LÒ',
      title: 'Hàng mới về',
      preset: 'new_arrivals',
    },
    perks: [
      { title: 'Chocolate thật', text: 'Không dùng chocolate thực vật.' },
      { title: 'Hũ quà tặng', text: 'Gói quà miễn phí theo yêu cầu.' },
      { title: 'Đổi trả 7 ngày', text: 'Hàng lỗi đổi ngay.' },
    ],
    closing: {
      image: 'product-hop-qua-cookies-giang-sinh',
      alt: 'Hộp quà cookies Giáng sinh',
      title: 'Mẻ cookies tiếp theo bắt đầu từ đây',
      subtitle: 'Chocolate, bơ và khuôn cắt cho mọi mẻ cookies.',
      label: 'Mua ngay',
    },
    collectionHero: {
      image: 'recipe-banh-quy-bo-dan-mach',
      alt: 'Hộp bánh quy bơ Đan Mạch',
      title: 'Mọi thứ cho mẻ cookies',
      subtitle: 'Mọi thứ cho cookies và brownies.',
    },
    aboutHero: {
      image: 'recipe-brownies-fudgy',
      alt: 'Bánh brownies fudgy',
      eyebrow: 'SÀI GÒN · 2020',
      title: 'Chuyện của The Cookie Jar',
      subtitle: 'Bắt đầu từ một lọ bánh quy tặng bạn bè.',
    },
    about:
      '<h2>Từ một lọ bánh quy</h2><p>Mùa dịch năm 2020, chúng tôi nướng cookies tặng bạn bè cho đỡ buồn. Lọ bánh được chia sẻ khắp nhóm chat, rồi đơn đặt bánh đến nhiều hơn cả sức một chiếc lò nhỏ.</p><p>Thay vì bán bánh, chúng tôi chọn bán nguyên liệu và công thức, để ai cũng có lọ bánh quy của riêng mình.</p>',
    gallery: [
      {
        image: 'product-cookies-double-chocolate-cookiejar',
        alt: 'Cookies double chocolate',
        title: 'Double chocolate',
        subtitle: 'Cacao đậm',
      },
      {
        image: 'product-snickerdoodle-que',
        alt: 'Bánh snickerdoodle quế',
        title: 'Snickerdoodle',
        subtitle: 'Đường quế',
      },
      {
        image: 'product-blondies-socola-trang-macca',
        alt: 'Blondies chocolate trắng mắc ca',
        title: 'Blondies',
        subtitle: 'Chocolate trắng, mắc ca',
      },
    ],
    contact: contact('Mở cửa 9:00 – 21:00 mỗi ngày', '72 Phan Xích Long, Phường Cầu Kiệu, TP.HCM'),
  },

  'vendor.ngocmai@example.com': {
    announcement:
      '<strong>Lớp trang trí bánh kem cuối tuần</strong> · Mua từ 500.000đ tặng một suất học',
    features: [
      photo('ing-heavy-cream', 'Kem tươi', 'Đánh bông nhanh, giữ form lâu.', 'Kem tươi whipping'),
      photo('ing-mascarpone', 'Cream cheese', 'Cho cheesecake và kem phô mai.', 'Cream cheese'),
      photo(
        'tool-offset-spatula',
        'Bay chà láng',
        'Láng kem mặt bánh phẳng mịn.',
        'Bộ bay chà láng kem',
      ),
      photo('tool-piping-bag', 'Túi & đui bắt kem', 'Bộ 24 đui inox.', 'Túi và đui bắt kem'),
    ],
    story: {
      image: 'step-pipe-cream',
      alt: 'Bắt bột cupcake bằng túi bắt kem',
      title: 'Túi bắt kem đa năng',
      subtitle: 'Bắt kem, bắt bột cupcake gọn gàng',
      label: 'Xem dụng cụ',
      url: '/products',
      html: '<p><strong>MẸO TỪ CÔ MAI</strong></p><h2>Kem lạnh, tay ấm vừa</h2><p>Đánh kem tươi khi kem và âu đều lạnh, dừng ngay khi kem đứng chóp. Khi bắt hoa, cầm túi ở phần trên để hơi ấm của tay không làm kem chảy.</p><p><strong>1.</strong> Kem tươi và âu để lạnh trước 30 phút</p><p><strong>2.</strong> Dừng đánh khi kem vừa đứng chóp</p><p><strong>3.</strong> Đui 1M cho hoa hồng, đui 2D cho hoa cúc</p><p><em>Xoay bàn đều tay, bắt từ giữa ra ngoài.</em></p>',
    },
    secondFeed: {
      eyebrow: 'ĐƯỢC CHỌN NHIỀU',
      title: 'Bán chạy tuần này',
      preset: 'best_sellers',
    },
    perks: [
      { title: 'Kem giữ lạnh', text: 'Giao kèm túi đá gel.' },
      { title: 'Dụng cụ bảo hành', text: 'Bàn xoay, đui inox 12 tháng.' },
      { title: 'Video hướng dẫn', text: 'Gửi kèm theo mỗi bộ dụng cụ.' },
    ],
    closing: {
      image: 'product-banh-kem-trai-cay-nhiet-doi-16cm',
      alt: 'Bánh kem trái cây nhiệt đới',
      title: 'Trang trí chiếc bánh của riêng bạn',
      subtitle: 'Kem, cream cheese và dụng cụ trang trí trong một giỏ.',
      label: 'Chọn dụng cụ',
    },
    collectionHero: {
      image: 'recipe-black-forest',
      alt: 'Bánh kem rừng đen',
      title: 'Trang trí bánh kem',
      subtitle: 'Chọn theo món bạn định làm.',
    },
    aboutHero: {
      image: 'product-banh-cuoi-mini-2-tang',
      alt: 'Bánh cưới mini hai tầng',
      eyebrow: 'HUẾ · 2012',
      title: 'Ngọc Mai Cake',
      subtitle: 'Hơn 10 năm làm bánh sinh nhật cho người Huế.',
    },
    about:
      '<h2>Tiệm bánh kem gia đình</h2><p>Cô Mai bắt đầu làm bánh sinh nhật cho hàng xóm trong căn nhà nhỏ gần cầu Trường Tiền. Mười năm sau, tiệm vẫn nhận bánh đặt mỗi ngày và mở lớp trang trí cuối tuần.</p><p>Những dụng cụ và loại kem trên kệ là đúng thứ tiệm dùng hằng ngày, đã thử qua hàng nghìn chiếc bánh.</p>',
    gallery: [
      {
        image: 'recipe-red-velvet',
        alt: 'Bánh red velvet',
        title: 'Red velvet',
        subtitle: 'Kem phô mai',
      },
      {
        image: 'recipe-cupcake-vani-kem-bo',
        alt: 'Cupcake vani kem bơ',
        title: 'Cupcake vani',
        subtitle: 'Kem bơ dâu',
      },
      {
        image: 'product-bento-cake-mini-10cm',
        alt: 'Bánh bento mini',
        title: 'Bento cake',
        subtitle: 'Bánh nhỏ 10cm',
      },
    ],
    contact: contact('Mở cửa 8:00 – 20:30 mỗi ngày', '27 Lê Lợi, Phường Thuận Hóa, Huế'),
  },

  'vendor.bepbanh@example.com': {
    announcement:
      '<strong>Bảo hành 12 tháng mọi thiết bị</strong> · Miễn phí giao máy trong nội thành',
    features: [
      photo(
        'product-may-danh-trung-cam-tay-5-toc-do',
        'Máy đánh trứng',
        'Công suất 600W, 5 tốc độ.',
        'Máy đánh trứng cầm tay',
      ),
      photo('tool-scale', 'Cân điện tử', 'Chính xác đến 1g.', 'Cân nhà bếp'),
      photo('tool-oven', 'Lò nướng', 'Đối lưu, 40 lít.', 'Lò nướng'),
      photo('tool-muffin-tin', 'Khay & khuôn', 'Chống dính, dễ rửa.', 'Khay nướng muffin'),
    ],
    story: {
      image: 'tool-hand-mixer',
      alt: 'Máy đánh trứng cầm tay',
      title: 'Đánh bơ đường đúng cách',
      subtitle: 'Tốc độ vừa, đến khi bơ bông trắng',
      label: 'Xem máy đánh trứng',
      url: '/products',
      html: '<p><strong>CHỌN MÁY THẾ NÀO?</strong></p><h2>Cầm tay hay để bàn</h2><p>Làm bánh vài lần mỗi tháng, máy cầm tay 300–600W là đủ. Hay nhồi bột bánh mì hoặc làm mẻ lớn, chọn máy để bàn có móc nhồi và âu từ 4,5 lít.</p><p><strong>1.</strong> Làm ít: máy cầm tay 300–600W</p><p><strong>2.</strong> Làm bánh mì: máy để bàn có móc nhồi</p><p><strong>3.</strong> Mẻ lớn: âu từ 4,5 lít trở lên</p><p><em>Tiệm tư vấn miễn phí theo đúng nhu cầu của bạn.</em></p>',
    },
    secondFeed: {
      eyebrow: 'ĐƯỢC TIN DÙNG',
      title: 'Thiết bị bán chạy',
      preset: 'best_sellers',
    },
    perks: [
      { title: 'Bảo hành 12 tháng', text: 'Lỗi do nhà sản xuất đổi mới.' },
      { title: 'Hướng dẫn sử dụng', text: 'Video tiếng Việt cho từng máy.' },
      { title: 'Giao lắp tận nơi', text: 'Lò nướng giao kèm kiểm tra.' },
    ],
    closing: {
      image: 'step-bake-cake',
      alt: 'Bánh đang nướng trong lò',
      title: 'Sẵn sàng cho mẻ bánh tiếp theo',
      subtitle: 'Từ chiếc cân đầu tiên đến chiếc lò cho tiệm nhỏ.',
      label: 'Xem thiết bị',
    },
    collectionHero: {
      image: 'product-khuon-tron-de-roi-18cm',
      alt: 'Khuôn tròn đế rời',
      title: 'Thiết bị cho bếp bánh',
      subtitle: 'Sắp xếp theo giá hoặc hàng mới.',
    },
    aboutHero: {
      image: 'step-weigh-ingredients',
      alt: 'Cân nguyên liệu làm bánh',
      eyebrow: 'TỪ 2015',
      title: 'Bếp Bánh Supply',
      subtitle: 'Nhà cung cấp dụng cụ cho người làm bánh tại nhà và tiệm nhỏ.',
    },
    about:
      '<h2>Từ một cửa hàng đồ bếp nhỏ</h2><p>Bếp Bánh Supply bắt đầu là một cửa hàng đồ bếp nhỏ ở Thủ Đức. Thấy nhiều khách mua sai máy rồi để không, chúng tôi chuyển hẳn sang thiết bị làm bánh và tư vấn theo nhu cầu.</p><p>Mọi thiết bị đều được bảo hành 12 tháng và có video hướng dẫn tiếng Việt.</p>',
    gallery: [
      {
        image: 'tool-chiffon-pan',
        alt: 'Khuôn chiffon',
        title: 'Khuôn chiffon',
        subtitle: 'Nhôm anode',
      },
      {
        image: 'tool-measuring-cups',
        alt: 'Bộ cốc đong',
        title: 'Cốc đong',
        subtitle: 'Bộ 4 cỡ',
      },
      {
        image: 'tool-whisk',
        alt: 'Phới lồng inox',
        title: 'Phới lồng',
        subtitle: 'Inox 304',
      },
    ],
    contact: contact(
      'Mở cửa 8:00 – 19:00, thứ Hai – thứ Bảy',
      '15 Võ Văn Ngân, Phường Thủ Đức, TP.HCM',
    ),
  },
};

export const STOREFRONT_THEMES: Record<string, StorefrontSeed> = Object.fromEntries(
  Object.entries(BASE_THEMES).map(([email, theme]) => [
    email,
    { ...theme, ...SHOP_EXTRAS[email], featureLayout: 'UNIFORM' as const },
  ]),
);

/** Sunrise Patisserie (base seed): its old home page was an English text mosaic with no pictures. */
export const SUNRISE_THEME: StorefrontSeed = {
  releaseName: 'v1.0.0',
  palette: {
    background: '#fffbf5',
    surface: '#fff1e2',
    border: '#f1e6d0',
    textPrimary: '#1c1917',
    textSecondary: '#78716c',
    primary: '#ea580c',
    primaryForeground: '#ffffff',
    secondary: '#9a3412',
    secondaryForeground: '#ffffff',
    accent: '#fdba74',
    accentForeground: '#1c1917',
  },
  typography: typo('Fraunces', 'Plus Jakarta Sans'),
  hero: {
    image: 'recipe-castella-dai-loan',
    alt: 'Bánh bông lan castella',
    eyebrow: 'SUNRISE PATISSERIE',
    title: 'Mẻ bông lan đầu tiên, nở thật đều',
    subtitle:
      'Bột mì số 8, bơ, kem tươi và đường – nguyên liệu cơ bản cho bánh bông lan và bánh ngọt.',
    position: 'middle-left',
    contentSize: 'large',
    aspect: '21:9',
    textColor: '#ffffff',
    overlay: { type: 'gradient', color: '#431407', opacity: 85 },
    primaryLabel: 'Mua nguyên liệu',
    secondaryLabel: 'Về tiệm',
  },
  intro:
    '<h2 style="text-align: center;">Bắt đầu từ những thứ cơ bản</h2><p style="text-align: center;">Bột, đường, bơ và trứng – làm đúng bốn thứ này là bánh nào cũng ngon. Sunrise chọn sẵn loại hợp với bánh bông lan cho bạn.</p>',
  featureLayout: 'UNIFORM',
  features: [
    photo(
      'ing-cake-flour',
      'Bột mì số 8',
      'Ít gluten, cho ruột bánh mềm mịn.',
      'Bột mì làm bánh bông lan',
    ),
    photo(
      'step-whip-egg-whites',
      'Đánh bông chuẩn',
      'Phới lồng inox và máy đánh trứng.',
      'Lòng trắng trứng đánh bông',
    ),
    photo(
      'recipe-japanese-cheesecake',
      'Bơ & kem tươi',
      'Nhập khẩu, giữ lạnh khi giao.',
      'Bánh phô mai Nhật',
    ),
  ],
  homeFeed: { title: 'Nguyên liệu bán chạy', preset: 'best_sellers' },
  card: card('1:1', 12, { backgroundColor: 'colorSurface' }),
  collectionIntro: '<h2>Tất cả nguyên liệu</h2><p>Bột, đường, bơ, sữa, kem và dụng cụ cơ bản.</p>',
  about:
    '<h2>Tiệm bánh mở cửa lúc bình minh</h2><p>Sunrise Patisserie là tiệm bánh nhỏ mở cửa từ 6:30 mỗi sáng. Ngoài bánh bày tủ, tiệm bán luôn những nguyên liệu mình dùng để khách tự làm ở nhà.</p><p>Chúng tôi chọn sẵn loại bột, bơ và kem hợp với từng loại bánh, để mẻ bông lan đầu tiên của bạn đã nở đều.</p>',
  announcement:
    '<strong>Mở cửa từ 6:30 mỗi sáng</strong> · Giao nguyên liệu trong 2 giờ tại TP.HCM',
  story: {
    image: 'recipe-bong-lan-cuon-dau',
    alt: 'Bánh bông lan cuộn',
    title: 'Bông lan cuộn',
    subtitle: 'Không nứt khi cuộn',
    label: 'Mua bột mì số 8',
    url: '/products',
    html: '<p><strong>MẸO CỦA SUNRISE</strong></p><h2>Cuộn khi bánh còn ấm</h2><p>Lấy bánh ra lò, lật lên giấy nến và cuộn nhẹ ngay khi còn ấm để bánh “nhớ” dáng cuộn. Để nguội rồi mở ra phết kem, cuộn lại sẽ không bị nứt.</p><p><strong>1.</strong> Bột mì số 8 rây hai lần</p><p><strong>2.</strong> Lòng trắng đánh đến chóp mềm</p><p><strong>3.</strong> Cuộn khi bánh còn ấm, mở ra khi nguội</p><p><em>Nướng 170°C trong 12 phút cho khay 30 x 40cm.</em></p>',
  },
  secondFeed: {
    eyebrow: 'MỚI VỀ',
    title: 'Hàng mới của tiệm',
    preset: 'new_arrivals',
  },
  perks: [
    { title: 'Giao trong 2 giờ', text: 'Nội thành TP.HCM.' },
    { title: 'Giữ lạnh bơ, kem', text: 'Túi đá gel miễn phí.' },
    { title: 'Hỏi thợ bánh', text: 'Tư vấn công thức qua tin nhắn.' },
  ],
  closing: {
    image: 'recipe-souffle-pancake',
    alt: 'Bánh pancake souffle',
    title: 'Làm bánh ngon từ sáng sớm',
    subtitle: 'Nguyên liệu cơ bản, giao nhanh trong ngày.',
    label: 'Xem tất cả sản phẩm',
  },
  collectionHero: {
    image: 'step-bake-cake',
    alt: 'Bánh đang nướng trong lò',
    title: 'Nguyên liệu cơ bản',
    subtitle: 'Mọi thứ cho mẻ bánh ngọt tại nhà.',
  },
  aboutHero: {
    image: 'recipe-bong-lan-trung-muoi',
    alt: 'Bánh bông lan',
    eyebrow: 'TỪ 2014',
    title: 'Sunrise Patisserie',
    subtitle: 'Tiệm bánh nhỏ mở cửa lúc bình minh.',
  },
  gallery: [
    {
      image: 'recipe-chiffon-la-dua-cot-dua',
      alt: 'Bánh chiffon lá dứa',
      title: 'Chiffon lá dứa',
      subtitle: 'Bột mì số 8',
    },
    {
      image: 'recipe-banh-flan-caramel',
      alt: 'Bánh flan caramel',
      title: 'Flan caramel',
      subtitle: 'Sữa tươi, trứng',
    },
    {
      image: 'recipe-waffle-gion',
      alt: 'Bánh waffle giòn',
      title: 'Waffle giòn',
      subtitle: 'Bơ lạt, vani',
    },
  ],
  contact: contact('Mở cửa 6:30 – 21:00 mỗi ngày', '456 Đường Mặt Trời, Quận 3, TP.HCM'),
};

/** Pages added to the base seed's Sunrise Patisserie store (it only had a home page). */
export const SUNRISE_EXTRA_PAGES: StorefrontSeed = {
  releaseName: 'v1.0.0',
  palette: {
    background: '#fffbf5',
    surface: '#ffffff',
    border: '#f1e6d0',
    textPrimary: '#1c1917',
    textSecondary: '#78716c',
    primary: '#ea580c',
    primaryForeground: '#ffffff',
    secondary: '#9a3412',
    secondaryForeground: '#ffffff',
    accent: '#f97316',
    accentForeground: '#ffffff',
  },
  typography: typo('Fraunces', 'Plus Jakarta Sans'),
  hero: {
    image: 'recipe-croissant-bo-phap',
    alt: 'Croissant',
    eyebrow: '',
    title: '',
    subtitle: '',
    position: 'middle-center',
    contentSize: 'large',
    aspect: '16:9',
    textColor: 'colorTextPrimary',
    overlay: { type: 'none' },
    primaryLabel: 'Mua ngay',
  },
  intro: '',
  featureLayout: 'UNIFORM',
  features: [],
  homeFeed: { title: '', preset: 'new_arrivals' },
  card: card('1:1', 12, { backgroundColor: 'colorSurface' }),
  collectionIntro: '<h2>Sunrise Patisserie</h2><p>Nguyên liệu và dụng cụ làm bánh mỗi sáng.</p>',
  about:
    '<h2>Sunrise Patisserie</h2><p>Tiệm bánh mở cửa từ 6:30 mỗi sáng, chia sẻ nguyên liệu mình dùng.</p>',
};

/** About page for the base seed's Hoa Sen store (home, collection and product pages exist). */
export const HOASEN_ABOUT =
  '<h2>Hoa Sen Bakery</h2><p>Tiệm bánh gia đình với những ổ bánh mì men tự nhiên và bánh ngọt nướng mỗi sáng.</p>';
