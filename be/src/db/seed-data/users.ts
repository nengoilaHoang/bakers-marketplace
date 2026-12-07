// Extra community members of the seed (customers, bakers, one more admin).
// Vendors' accounts are in vendors.ts. Every account gets an avatar (community/seed/avatar-<key>.jpg),
// a photo of food, flowers, animals or places: never a real person.

export type MemberData = {
  email: string;
  displayname: string;
  role: 'CUSTOMER' | 'BAKER' | 'ADMIN';
  /** Avatar file key (avatar-<key>.jpg) and its Commons searches. */
  avatar: string;
  avatarQueries: string[];
  address: { streetAddress: string; ward: string; province: string };
  phone: string;
};

/** [displayname, email local part, avatar searches] */
const CUSTOMERS: Array<[string, string, string[]]> = [
  ['Nguyễn Thị Thu Hà', 'thuha.nguyen', ['pink macarons', 'macaron tower']],
  ['Trần Minh Khoa', 'minhkhoa.tran', ['siberian husky puppy', 'husky dog']],
  ['Lê Ngọc Hân', 'ngochan.le', ['lavender field', 'lavender flowers']],
  ['Phạm Gia Bảo', 'giabao.pham', ['corgi dog', 'pembroke welsh corgi']],
  ['Hoàng Thị Mai', 'mai.hoang', ['apricot blossom yellow', 'ochna integerrima']],
  ['Vũ Đức Anh', 'ducanh.vu', ['espresso cup', 'cappuccino cup']],
  ['Đặng Thùy Linh', 'thuylinh.dang', ['tulip field', 'pink tulips']],
  ['Bùi Quang Vinh', 'quangvinh.bui', ['mount fuji', 'mountain lake sunrise']],
  ['Đỗ Phương Thảo', 'phuongthao.do', ['strawberry tart', 'fruit tart']],
  ['Ngô Thành Đạt', 'thanhdat.ngo', ['shiba inu', 'shiba inu dog']],
  ['Dương Khánh Vy', 'khanhvy.duong', ['hydrangea', 'blue hydrangea']],
  ['Lý Hoàng Long', 'hoanglong.ly', ['ha long bay', 'limestone karst bay']],
  ['Huỳnh Bảo Trân', 'baotran.huynh', ['persian cat', 'white persian cat']],
  ['Phan Nhật Minh', 'nhatminh.phan', ['blueberry muffin', 'muffins']],
  ['Võ Thị Kim Ngân', 'kimngan.vo', ['peony flower', 'pink peony']],
  ['Trương Văn Phúc', 'vanphuc.truong', ['rice terraces', 'mu cang chai terraces']],
  ['Mai Anh Thư', 'anhthu.mai', ['hamster', 'syrian hamster']],
  ['Cao Minh Tuấn', 'minhtuan.cao', ['sourdough loaf', 'artisan bread loaf']],
  ['Lâm Gia Hân', 'giahan.lam', ['daisy flowers', 'white daisies']],
  ['Hà Quốc Trung', 'quoctrung.ha', ['golden retriever', 'golden retriever dog']],
  ['Tạ Thị Hồng Nhung', 'hongnhung.ta', ['red roses', 'rose bouquet']],
  ['Đinh Công Hậu', 'conghau.dinh', ['green tea plantation', 'tea field']],
  ['Lương Mỹ Duyên', 'myduyen.luong', ['cherry cake', 'cherry cheesecake']],
  ['Kiều Tấn Lộc', 'tanloc.kieu', ['red fox', 'fox animal']],
  ['Hồ Thanh Tâm', 'thanhtam.ho', ['lotus pond', 'water lily']],
  ['Châu Ngọc Diệp', 'ngocdiep.chau', ['bougainvillea', 'bougainvillea flowers']],
  ['Tôn Thất Hưng', 'thathung.ton', ['hue citadel', 'imperial city hue']],
  ['Quách Thị Yến', 'thiyen.quach', ['swallow bird', 'barn swallow']],
  ['La Văn Kiên', 'vankien.la', ['penguin', 'emperor penguin']],
  ['Ninh Hải Yến', 'haiyen.ninh', ['seashells beach', 'sea shell']],
  ['Phùng Đức Thịnh', 'ducthinh.phung', ['owl', 'barn owl']],
  ['Thái Bảo Châu', 'baochau.thai', ['pearl necklace', 'pearls']],
  ['Lại Minh Quân', 'minhquan.lai', ['chess pieces', 'chess board']],
  ['Diệp Tuyết Mai', 'tuyetmai.diep', ['plum blossom', 'white plum blossom']],
  ['Viên Hoài Nam', 'hoainam.vien', ['sailing boat', 'sailboat sea']],
  ['Khúc Thị Lan', 'thilan.khuc', ['orchid', 'phalaenopsis orchid']],
  ['Mạc Tuấn Kiệt', 'tuankiet.mac', ['tiger', 'bengal tiger']],
  ['Âu Dương Tú', 'duongtu.au', ['bamboo forest', 'bamboo grove']],
  ['Bạch Ngọc Ánh', 'ngocanh.bach', ['swan', 'white swan']],
  ['Giang Thanh Hải', 'thanhhai.giang', ['lighthouse', 'lighthouse coast']],
  ['Hứa Mỹ Linh', 'mylinh.hua', ['butterfly', 'monarch butterfly']],
  ['Lò Văn Sơn', 'vanson.lo', ['sapa mountains', 'fansipan']],
  ['Ông Thị Ngọc', 'thingoc.ong', ['honeybee', 'bee on flower']],
  ['Phó Đức Hiếu', 'duchieu.pho', ['panda', 'giant panda']],
  ['Sầm Bích Ngọc', 'bichngoc.sam', ['jade', 'green jade']],
  ['Thân Quốc Bảo', 'quocbao.than', ['parrot', 'macaw parrot']],
  ['Ứng Thị Hạnh', 'thihanh.ung', ['chamomile', 'chamomile flowers']],
  ['Văn Đình Toàn', 'dinhtoan.van', ['vintage bicycle', 'bicycle basket']],
  ['Yên Ngọc Bích', 'ngocbich.yen', ['dragon fruit', 'pitaya']],
  ['Kim Thanh Trúc', 'thanhtruc.kim', ['koi fish', 'koi pond']],
  ['Lục Hoàng Phát', 'hoangphat.luc', ['lion', 'lion animal']],
  ['Mẫn Thùy Dung', 'thuydung.man', ['deer', 'fawn deer']],
  ['Nghiêm Xuân Trường', 'xuantruong.nghiem', ['pine forest', 'pine trees dalat']],
  ['Ôn Thị Thu', 'thithu.on', ['maple leaves autumn', 'autumn leaves']],
  ['Quan Bảo Ngọc', 'baongoc.quan', ['rabbit lop', 'lop rabbit']],
  ['Tống Minh Hiền', 'minhhien.tong', ['bonsai', 'bonsai tree']],
  ['Uông Gia Huy', 'giahuy.uong', ['sea turtle', 'green sea turtle']],
  ['Vi Thị Thanh', 'thithanh.vi', ['sunflower field', 'sunflowers']],
  ['Xa Văn Lực', 'vanluc.xa', ['eagle', 'bald eagle']],
  ['Yết Hồng Phấn', 'hongphan.yet', ['flamingo', 'pink flamingo']],
];

const BAKERS: Array<[string, string, string[]]> = [
  ['Yến Bakehouse', 'yen.bakehouse', ['bread oven loaves', 'baguettes basket']],
  ['Lò Bánh Quốc Việt', 'viet.lobanh', ['croissants tray', 'croissant pastry']],
  ['Bếp Bánh Thảo Nguyên', 'nguyen.kitchen', ['cupcakes frosting', 'decorated cupcakes']],
  ['Lộc Pastry', 'loc.pastry', ['eclairs', 'eclair pastry']],
  ['Hạnh Cake Studio', 'hanh.cakestudio', ['wedding cake', 'tiered cake']],
  ['Bánh Mì Thanh Bình', 'binh.banhmi', ['banh mi', 'vietnamese baguette']],
  ['Trâm Sweets', 'tram.sweets', ['cookies plate', 'christmas cookies']],
  ['Thắng Café & Bakery', 'thang.cafe', ['coffee beans roasted', 'coffee roaster']],
];

const STREETS = [
  'Nguyễn Trãi', 'Lê Văn Sỹ', 'Pasteur', 'Hai Bà Trưng', 'Trần Hưng Đạo', 'Võ Văn Tần', 'Cách Mạng Tháng Tám',
  'Điện Biên Phủ', 'Nguyễn Thị Minh Khai', 'Phan Xích Long', 'Hoàng Diệu', 'Lý Thường Kiệt', 'Bạch Đằng',
  'Nguyễn Văn Cừ', 'Lê Duẩn', 'Trần Phú', 'Hùng Vương', 'Quang Trung', 'Ngô Quyền', 'Phan Chu Trinh',
];
const PLACES: Array<{ ward: string; province: string }> = [
  { ward: 'Phường Bến Thành', province: 'Thành phố Hồ Chí Minh' },
  { ward: 'Phường Xuân Hòa', province: 'Thành phố Hồ Chí Minh' },
  { ward: 'Phường Tân Định', province: 'Thành phố Hồ Chí Minh' },
  { ward: 'Phường Phú Nhuận', province: 'Thành phố Hồ Chí Minh' },
  { ward: 'Phường Thủ Đức', province: 'Thành phố Hồ Chí Minh' },
  { ward: 'Phường Gia Định', province: 'Thành phố Hồ Chí Minh' },
  { ward: 'Phường Ba Đình', province: 'Thành phố Hà Nội' },
  { ward: 'Phường Cửa Nam', province: 'Thành phố Hà Nội' },
  { ward: 'Phường Cầu Giấy', province: 'Thành phố Hà Nội' },
  { ward: 'Phường Đống Đa', province: 'Thành phố Hà Nội' },
  { ward: 'Phường Hải Châu', province: 'Thành phố Đà Nẵng' },
  { ward: 'Phường An Hải', province: 'Thành phố Đà Nẵng' },
  { ward: 'Phường Xuân Hương - Đà Lạt', province: 'Tỉnh Lâm Đồng' },
  { ward: 'Phường Ninh Kiều', province: 'Thành phố Cần Thơ' },
  { ward: 'Phường Thuận Hóa', province: 'Thành phố Huế' },
  { ward: 'Phường Hồng Bàng', province: 'Thành phố Hải Phòng' },
];

function member(
  [displayname, local, avatarQueries]: [string, string, string[]],
  role: MemberData['role'],
  index: number,
): MemberData {
  const place = PLACES[(index * 7) % PLACES.length];
  return {
    email: `${local}@example.com`,
    displayname,
    role,
    avatar: local,
    avatarQueries,
    address: {
      streetAddress: `${10 + ((index * 37) % 290)} ${STREETS[(index * 3) % STREETS.length]}`,
      ward: place.ward,
      province: place.province,
    },
    phone: `09${String(31000000 + index * 104729).slice(0, 8)}`,
  };
}

export const MEMBERS: MemberData[] = [
  ...CUSTOMERS.map((entry, index) => member(entry, 'CUSTOMER', index)),
  ...BAKERS.map((entry, index) => member(entry, 'BAKER', CUSTOMERS.length + index)),
  member(['Kiểm Duyệt Viên', 'moderator', ['scales of justice', 'balance scale']], 'ADMIN', 99),
];
