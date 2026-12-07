import { BANH_MI_SAIGON_PRODUCTS } from './products/banh-mi-saigon.js';
import { BEP_BANH_PRODUCTS } from './products/bep-banh.js';
import { COOKIE_JAR_PRODUCTS } from './products/cookie-jar.js';
import { GREEN_LEAF_PRODUCTS } from './products/green-leaf.js';
import { MAISON_ROSE_PRODUCTS } from './products/maison-rose.js';
import { MATCHA_HOUSE_PRODUCTS } from './products/matcha-house.js';
import { NGOC_MAI_PRODUCTS } from './products/ngoc-mai.js';
import { QUE_HUONG_PRODUCTS } from './products/que-huong.js';
import type { VendorData } from './types.js';

export const NEW_VENDOR_DATA: VendorData[] = [
  // ───────────────────────────── 1. Bánh Mì Sài Gòn Xưa ─────────────────────────────
  {
    email: 'vendor.banhmisaigon@example.com',
    displayname: 'Lò Bánh Mì Sài Gòn Xưa',
    businessType: 'COMPANY',
    taxCode: '0315678901',
    brand: {
      name: 'Bánh Mì Sài Gòn Xưa',
      domain: 'banhmisaigonxua.vn',
      logoQueries: ['baguette bread', 'bread loaf'],
    },
    contact: {
      representativeName: 'Trần Văn Hùng',
      representativeRole: 'Giám đốc',
      businessAddress: '128 Nguyễn Trãi, Phường Bến Thành, TP. Hồ Chí Minh',
      businessPhone: '0938215476',
      businessEmail: 'lienhe@banhmisaigonxua.vn',
    },
    products: BANH_MI_SAIGON_PRODUCTS,
  },

  // ───────────────────────────── 2. Maison Rose ─────────────────────────────
  {
    email: 'vendor.maisonrose@example.com',
    displayname: 'Maison Rose Pâtisserie',
    businessType: 'COMPANY',
    taxCode: '0109234567',
    brand: {
      name: 'Maison Rose',
      domain: 'maisonrose-patisserie.vn',
      logoQueries: ['rose flower pink', 'pink rose'],
    },
    contact: {
      representativeName: 'Lê Thị Minh Châu',
      representativeRole: 'Giám đốc kiêm Bếp trưởng',
      businessAddress: '45 Hàng Bài, Phường Hoàn Kiếm, Hà Nội',
      businessPhone: '0912648305',
      businessEmail: 'bonjour@maisonrose-patisserie.vn',
    },
    products: MAISON_ROSE_PRODUCTS,
  },

  // ───────────────────────────── 3. Bánh Quê Hương ─────────────────────────────
  {
    email: 'vendor.quehuong@example.com',
    displayname: 'Bánh Quê Hương - Bếp Cô Hạnh',
    businessType: 'INDIVIDUAL',
    taxCode: '1800734521001',
    brand: {
      name: 'Bánh Quê Hương',
      domain: 'banhquehuong.vn',
      logoQueries: ['lotus flower', 'banana leaf'],
    },
    contact: {
      representativeName: 'Nguyễn Thị Hạnh',
      representativeRole: 'Chủ hộ kinh doanh',
      businessAddress: '56 Mậu Thân, Phường Ninh Kiều, TP. Cần Thơ',
      businessPhone: '0939471825',
      businessEmail: 'dathang@banhquehuong.vn',
    },
    products: QUE_HUONG_PRODUCTS,
  },

  // ───────────────────────────── 4. Green Leaf Bakery ─────────────────────────────
  {
    email: 'vendor.greenleaf@example.com',
    displayname: 'Green Leaf Bakery Đà Nẵng',
    businessType: 'COMPANY',
    taxCode: '0402156789',
    brand: {
      name: 'Green Leaf Bakery',
      domain: 'greenleafbakery.vn',
      logoQueries: ['green leaf', 'wheat ear'],
    },
    contact: {
      representativeName: 'Phạm Quốc Bảo',
      representativeRole: 'Giám đốc',
      businessAddress: '210 Nguyễn Văn Linh, Phường Thanh Khê, TP. Đà Nẵng',
      businessPhone: '0705318642',
      businessEmail: 'hello@greenleafbakery.vn',
    },
    products: GREEN_LEAF_PRODUCTS,
  },

  // ───────────────────────────── 5. Matcha House Đà Lạt ─────────────────────────────
  {
    email: 'vendor.matchahouse@example.com',
    displayname: 'Matcha House Đà Lạt',
    businessType: 'INDIVIDUAL',
    taxCode: '5801263947002',
    brand: {
      name: 'Matcha House Đà Lạt',
      domain: 'matchahousedalat.vn',
      logoQueries: ['matcha powder bowl', 'green tea leaves'],
    },
    contact: {
      representativeName: 'Võ Thị Thanh Trúc',
      representativeRole: 'Chủ hộ kinh doanh',
      businessAddress: '18 Trần Hưng Đạo, Phường Xuân Hương - Đà Lạt, Lâm Đồng',
      businessPhone: '0367824190',
      businessEmail: 'xinchao@matchahousedalat.vn',
    },
    products: MATCHA_HOUSE_PRODUCTS,
  },

  // ───────────────────────────── 6. The Cookie Jar ─────────────────────────────
  {
    email: 'vendor.cookiejar@example.com',
    displayname: 'The Cookie Jar Sài Gòn',
    businessType: 'INDIVIDUAL',
    taxCode: '0317459268001',
    brand: {
      name: 'The Cookie Jar',
      domain: 'cookiejarsaigon.vn',
      logoQueries: ['cookie jar', 'chocolate chip cookie'],
    },
    contact: {
      representativeName: 'Đặng Minh Khoa',
      representativeRole: 'Chủ cửa hàng',
      businessAddress: '72 Phan Xích Long, Phường Cầu Kiệu, TP. Hồ Chí Minh',
      businessPhone: '0862597314',
      businessEmail: 'order@cookiejarsaigon.vn',
    },
    products: COOKIE_JAR_PRODUCTS,
  },

  // ───────────────────────────── 7. Ngọc Mai Cake ─────────────────────────────
  {
    email: 'vendor.ngocmai@example.com',
    displayname: 'Ngọc Mai Cake Huế',
    businessType: 'COMPANY',
    taxCode: '3301587426',
    brand: {
      name: 'Ngọc Mai Cake',
      domain: 'ngocmaicake.vn',
      logoQueries: ['birthday cake candles', 'layer cake'],
    },
    contact: {
      representativeName: 'Trương Thị Ngọc Mai',
      representativeRole: 'Giám đốc',
      businessAddress: '27 Lê Lợi, Phường Thuận Hóa, TP. Huế',
      businessPhone: '0983156720',
      businessEmail: 'datbanh@ngocmaicake.vn',
    },
    products: NGOC_MAI_PRODUCTS,
  },

  // ───────────────────────────── 8. Bếp Bánh Supply ─────────────────────────────
  {
    email: 'vendor.bepbanh@example.com',
    displayname: 'Bếp Bánh Supply - Nguyên Liệu & Dụng Cụ Làm Bánh',
    businessType: 'COMPANY',
    taxCode: '0316542871',
    brand: {
      name: 'Bếp Bánh Supply',
      domain: 'bepbanhsupply.vn',
      logoQueries: ['whisk kitchen utensil', 'rolling pin'],
    },
    contact: {
      representativeName: 'Bùi Thanh Tùng',
      representativeRole: 'Trưởng phòng kinh doanh',
      businessAddress: '15 Võ Văn Ngân, Phường Thủ Đức, TP. Hồ Chí Minh',
      businessPhone: '0779264385',
      businessEmail: 'sales@bepbanhsupply.vn',
    },
    products: BEP_BANH_PRODUCTS,
  },
];
