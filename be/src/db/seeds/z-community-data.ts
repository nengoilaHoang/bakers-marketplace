import type { Knex } from 'knex';
import { CAKE_RECIPE_DATA } from '../seed-data/recipes-cakes.js';
import { BREAD_RECIPE_DATA } from '../seed-data/recipes-breads.js';
import { VIETNAMESE_RECIPE_DATA } from '../seed-data/recipes-vietnamese.js';
import { COOKIE_DESSERT_RECIPE_DATA } from '../seed-data/recipes-cookies.js';
import { CORE_RECIPE_DATA } from '../seed-data/recipes-core.js';
import { RECIPE_POST_DATA } from '../seed-data/posts-recipes.js';
import { COMMUNITY_POST_DATA } from '../seed-data/posts-community.js';
import { NEW_VENDOR_DATA } from '../seed-data/vendors.js';
import { MEMBERS } from '../seed-data/users.js';
import { NEW_VENDORS } from '../seed-data/catalog.js';
import { HOASEN_ABOUT, STOREFRONT_THEMES, SUNRISE_EXTRA_PAGES, SUNRISE_THEME } from '../seed-data/storefront-themes.js';
import { seedAboutPage, seedCollectionPage, seedHomePage, seedProductPage, seedStorefront } from '../seed-data/storefronts.js';
import { seedHoaSenStorefront } from '../seed-data/storefront-hoasen.js';
import { vendorCollections } from '../seed-data/collections.js';
import type { CommentData, PostData, RecipeData, Review } from '../seed-data/types.js';
import { calculateItemAmounts } from '../../utils/order-amounts.js';
import { appendRecipeToken } from '../../utils/post-content.js';
import {
  fetchSeedEmbeddings,
  productEmbeddingValue,
} from '../seed-data/embed-helpers.js';

// Runs after seed.ts and test-accounts.ts (knex runs seed files alphabetically).
// Adds a lively community on top of the base seed: ~80 more accounts, 8 more vendors with
// 104 products, 80 more recipes (every step, ingredient and tool with a picture), 160 posts with
// comments/likes/saves, recipe ratings, follows, ~300 orders in every status, pre-orders,
// vendor applications and reports, and a storefront (home, collection, product, about pages) per shop.
// Everything is deterministic (seeded random), so every re-seed gives the same data.

const SEED_IMAGE_BASE = `${(process.env.CLOUDFRONT_DOMAIN ?? 'https://d3194pidmwuk3g.cloudfront.net').replace(/\/+$/, '')}/community/seed`;
// Mật khẩu mặc định: "Bakers@123" (bcrypt 12 rounds), same as seed.ts
const SEED_PASSWORD_HASH = '$2b$12$ZN9SBrqZPM3zIS2/JOUkX.8ffdiJ7LDy0O69ZMo.0HOlERB8pDc0K';
const DELIVERY_FEE = 30_000;
const NEW_VENDORS_SPECIALTY: string[] = NEW_VENDORS.map((vendor) => `chuyên ${vendor.specialty}`);
const APPROVAL_HOURS = 24;
const TZ = 'Asia/Ho_Chi_Minh';

const NEW_RECIPES: RecipeData[] = [
  ...CAKE_RECIPE_DATA,
  ...BREAD_RECIPE_DATA,
  ...VIETNAMESE_RECIPE_DATA,
  ...COOKIE_DESSERT_RECIPE_DATA,
];

type Address = { recipientName: string; phone: string; streetAddress: string; ward: string; province: string };
type UserRow = { id: string; email: string; displayname: string; role: string; status: string };
type ProductInfo = {
  id: string;
  slug: string;
  title: string;
  unitPrice: number;
  unitCost: number;
  unit: string;
  stock: number;
  vendorId: string;
  brandName: string;
  reviews: Review[];
};
type Decision = 'PENDING' | 'APPROVED' | 'EXPIRED' | { declined: string };
type ShipmentStatus = 'LABEL_CREATED' | 'PICKED_UP' | 'IN_TRANSIT' | 'OUT_FOR_DELIVERY' | 'DELIVERED';

const TRACKING: Array<{ status: ShipmentStatus; locationName: string; description: string }> = [
  { status: 'LABEL_CREATED', locationName: 'Tiệm bánh', description: 'Đã tạo vận đơn' },
  { status: 'PICKED_UP', locationName: 'Tiệm bánh', description: 'Đơn vị vận chuyển đã lấy hàng' },
  { status: 'IN_TRANSIT', locationName: 'Kho trung chuyển', description: 'Đang trung chuyển' },
  { status: 'OUT_FOR_DELIVERY', locationName: 'Bưu cục gần bạn', description: 'Shipper đang giao hàng' },
  { status: 'DELIVERED', locationName: 'Địa chỉ nhận hàng', description: 'Giao hàng thành công' },
];
const CARRIERS: Array<[name: string, prefix: string]> = [
  ['Giao Hàng Nhanh', 'GHN'],
  ['Giao Hàng Tiết Kiệm', 'GHTK'],
  ['Viettel Post', 'VTP'],
  ['Ahamove', 'AHA'],
];

const DECLINE_REASONS = [
  'Lô hàng này vừa hết, tiệm đang chờ nhà cung cấp giao thêm.',
  'Địa chỉ nằm ngoài khu vực giao hàng của tiệm.',
  'Tiệm nghỉ lễ đến hết tuần, chưa nhận đơn mới.',
  'Số lượng vượt quá hàng tồn trong kho, bạn giảm bớt rồi đặt lại giúp tiệm nhé.',
  'Hàng cần giữ lạnh không giao được tới khu vực này.',
  'Kho đang kiểm hàng, tạm ngưng nhận đơn vài hôm.',
];
const CANCEL_REASONS = [
  'Mình đặt nhầm số lượng, để mình đặt lại.',
  'Đổi địa chỉ nhận hàng nên huỷ đơn này.',
  'Mình đổi công thức nên không cần món này nữa.',
  'Tìm được chỗ bán gần nhà hơn, xin lỗi shop nha.',
  'Muốn đổi sang loại khác nên huỷ đặt lại.',
];
const ORDER_NOTES = [
  'Giao giờ hành chính giúp mình',
  'Gọi trước khi giao 15 phút',
  'Hàng giữ lạnh giúp mình bằng túi đá nha',
  'Kiểm tra hạn sử dụng giúp mình, cảm ơn shop',
  'Để ở bảo vệ chung cư giúp mình',
  'Bọc chống sốc giúp mình, hàng dễ vỡ',
  'Giao trước 10 giờ sáng',
];
const GENERIC_REVIEWS: Record<number, string[]> = {
  5: ['Hàng chuẩn, giao nhanh, đóng gói cẩn thận.', 'Làm bánh lên đẹp lắm, sẽ mua tiếp.', 'Chất lượng ổn định như lần trước.', 'Date còn xa, shop tư vấn nhiệt tình.'],
  4: ['Dùng tốt, giá hơi cao một chút.', 'Hàng ổn, giao trễ hơn hẹn một ngày.', 'Chất lượng tốt nhưng bao bì hơi đơn giản.'],
  3: ['Tạm được, không xuất sắc như kỳ vọng.', 'Hàng ổn nhưng giao hơi lâu.'],
  2: ['Hộp bị móp khi nhận, may hàng bên trong không sao.'],
  1: ['Hàng bị rách bao một góc, shop chưa phản hồi.'],
};
const EXTRA_COMMENTS = [
  'Lưu lại cuối tuần làm thử liền!',
  'Nhìn mê quá bạn ơi.',
  'Cảm ơn bạn chia sẻ chi tiết thế này.',
  'Bạn dùng lò bao nhiêu lít vậy?',
  'Hóng thành quả của mọi người.',
  'Đẹp xuất sắc luôn á.',
  'Mình làm theo rồi, thành công ngay lần đầu.',
];
const REPORT_REASONS = [
  'Nội dung quảng cáo, spam',
  'Thông tin không chính xác',
  'Ngôn từ thiếu văn minh',
  'Đăng lại nội dung của người khác',
];

/** Small deterministic generator, so every seed gives the same data. */
function seededRandom(seed: number) {
  let state = seed;
  return () => {
    state = (state * 1103515245 + 12345) % 2147483648;
    return state / 2147483648;
  };
}

function itemAmounts(unitPrice: number, quantity: number) {
  const amounts = calculateItemAmounts(unitPrice, quantity);
  return {
    gross_amount: amounts.grossAmount,
    commission_rate: amounts.commissionRate,
    commission_amount: amounts.commissionAmount,
    vendor_net_amount: amounts.vendorNetAmount,
  };
}

export async function seed(knex: Knex): Promise<void> {
  await knex.transaction(async (trx) => {
    const random = seededRandom(20261206);
    const int = (min: number, max: number) => min + Math.floor(random() * (max - min + 1));
    const pick = <T>(items: readonly T[]): T => items[Math.floor(random() * items.length)];
    const shuffle = <T>(items: readonly T[]): T[] => {
      const copy = [...items];
      for (let i = copy.length - 1; i > 0; i -= 1) {
        const j = Math.floor(random() * (i + 1));
        [copy[i], copy[j]] = [copy[j], copy[i]];
      }
      return copy;
    };
    /** `count` distinct items, none of them in `exclude`. */
    const pickDistinct = <T>(items: readonly T[], count: number, exclude: (item: T) => boolean = () => false): T[] =>
      shuffle(items.filter((item) => !exclude(item))).slice(0, count);
    const hoursAgo = (hours: number) => trx.raw(`NOW() - (? * INTERVAL '1 hour')`, [hours]);

    // Old activity must not flood the inboxes: notification triggers stay off until the recent activity at the end.
    await trx.raw("SELECT set_config('notifications.muted', 'on', true)");
    // The community triggers (likes, comments, follows, ratings, posts) do not read that flag:
    // their outbox rows written by this seed are dropped before the recent activity below.
    const startedAt: Date = (await trx.raw('SELECT clock_timestamp() AS at')).rows[0].at;

    // ---------------------------------------------------------------------
    // Pictures: one files + images row per S3 object (shared rows are fine: the app never deletes
    // community/seed/ objects, see FileService.deleteS3FilesByIds).
    // ---------------------------------------------------------------------
    const imageIds = new Map<string, string>();
    const image = async (name: string, width: number, height: number, label = name): Promise<string> => {
      const cached = imageIds.get(name);
      if (cached) return cached;
      const [file] = await trx('files')
        .insert({
          display_name: label,
          original_name: `${name}.jpg`,
          url: `${SEED_IMAGE_BASE}/${name}.jpg`,
          content_type: 'image/jpeg',
          ext_name: 'jpg',
        })
        .returning(['id']);
      await trx('images').insert({ id: file.id, width, height });
      imageIds.set(name, file.id);
      return file.id;
    };

    // ---------------------------------------------------------------------
    // 1. MEMBERS (customers, bakers, one more admin)
    // ---------------------------------------------------------------------
    for (let index = 0; index < MEMBERS.length; index += 1) {
      const member = MEMBERS[index];
      const avatarId = await image(`avatar-${member.avatar}`, 256, 256, `${member.displayname} avatar`);
      const joinedDaysAgo = 20 + ((index * 53) % 300);
      await trx('users').insert({
        email: member.email,
        displayname: member.displayname,
        hashed_password: SEED_PASSWORD_HASH,
        role: member.role,
        avatar_img_id: avatarId,
        created_at: hoursAgo(joinedDaysAgo * 24),
        updated_at: hoursAgo(joinedDaysAgo * 24),
      });
    }

    // ---------------------------------------------------------------------
    // 2. VENDORS, BRANDS, STOREFRONTS & PRODUCTS
    // ---------------------------------------------------------------------
    // Each vendor gets its own copy of the collections its products use
    const collectionIdFor = vendorCollections(trx);

    for (let vendorIndex = 0; vendorIndex < NEW_VENDOR_DATA.length; vendorIndex += 1) {
      const vendor = NEW_VENDOR_DATA[vendorIndex];
      const brandKey = `logo-${vendor.email.split('@')[0].replace(/^vendor\./, '')}`;
      const logoId = await image(brandKey, 200, 200, `${vendor.brand.name} logo`);
      const registeredDaysAgo = 200 - vendorIndex * 12;

      const [user] = await trx('users')
        .insert({
          email: vendor.email,
          displayname: vendor.displayname,
          hashed_password: SEED_PASSWORD_HASH,
          role: 'VENDOR',
          avatar_img_id: logoId,
          created_at: hoursAgo(registeredDaysAgo * 24 + 48),
          updated_at: hoursAgo(registeredDaysAgo * 24 + 48),
        })
        .returning(['id']);
      await trx('vendors').insert({
        id: user.id,
        business_type: vendor.businessType,
        tax_code: vendor.taxCode,
        registered_at: hoursAgo(registeredDaysAgo * 24),
      });
      const [brand] = await trx('brands')
        .insert({
          name: vendor.brand.name,
          domain: vendor.brand.domain,
          logo: logoId,
          favicon: logoId,
          vendor_id: user.id,
          created_at: hoursAgo(registeredDaysAgo * 24),
          updated_at: hoursAgo(registeredDaysAgo * 24),
        })
        .returning(['id']);
      await trx('vendor_contact_infos').insert({
        id: user.id,
        representative_name: vendor.contact.representativeName,
        representative_role: vendor.contact.representativeRole,
        business_address: vendor.contact.businessAddress,
        business_phone: vendor.contact.businessPhone,
        business_email: vendor.contact.businessEmail,
      });
      await trx.raw('INSERT INTO vendor_wallets (vendor_id) VALUES (?) ON CONFLICT (vendor_id) DO NOTHING', [user.id]);
      const storefrontTheme = STOREFRONT_THEMES[vendor.email];
      if (storefrontTheme) {
        await seedStorefront(trx, brand.id, storefrontTheme, (key) => `${SEED_IMAGE_BASE}/${key}.jpg`);
      } else {
        // Stores without a theme get a plain one-page storefront (themed stores already have one)
        const [storefront] = await trx('storefronts')
          .insert({
            brand_id: brand.id,
          })
          .returning(['id']);

        const [release] = await trx('storefront_releases')
          .insert({
            storefront_id: storefront.id,
            version: 1,
            display_name: 'v1.0.0 Initial Release',
            is_active: true,
          })
          .returning(['id']);

        await trx('theme_settings').insert({ id: release.id });
        await trx('color_palettes').insert({
          id: release.id,
          color_background: '#ffffff',
          color_surface: '#f8fafc',
          color_border: '#e2e8f0',
          color_text_primary: '#0f172a',
          color_text_secondary: '#64748b',
          color_primary: '#d97706',
          color_primary_foreground: '#ffffff',
          color_secondary: '#78350f',
          color_secondary_foreground: '#ffffff',
          color_accent: '#f59e0b',
          color_accent_foreground: '#000000',
        });
        await trx('typography').insert({
          id: release.id,
          heading_font: 'Playfair Display',
          body_font: 'Inter',
          heading_weight: 700,
          body_weight: 400,
          heading_line_height: 1.25,
          body_line_height: 1.6,
          heading_letter_spacing: -0.02,
          body_letter_spacing: 0.0,
        });

        const [homeRootGrid] = await trx('layout_components')
          .insert({
            name: `${vendor.brand.name} Home Grid`,
            description: 'Root container for the storefront homepage',
            config: JSON.stringify({
              h: 'auto',
              w: 'full',
              alignSelfX: 'center',
              alignSelfY: 'top',
              padding: { top: 'md', bottom: 'md', left: 'md', right: 'md' },
              surfaceTheme: {},
              layout: 'UNIFORM',
              rows: { mobile: 1, tablet: 1, desktop: 1 },
              cols: { mobile: 1, tablet: 1, desktop: 1 },
              rowHeight: {
                desktop: { mode: 'auto', minHeightPx: 120 },
                tablet: { mode: 'auto', minHeightPx: 120 },
                mobile: { mode: 'auto', minHeightPx: 120 },
              },
              densePacking: false,
              gap: { mobile: 16, tablet: 24, desktop: 32 },
              border: 'none',
              borderRadius: 0,
            }),
          })
          .returning(['id']);

        await trx('composite_components').insert({
          id: homeRootGrid.id,
          component_type: 'GRID',
        });

        await trx('page_layouts').insert({
          storefront_release_id: release.id,
          type: 'HOME',
          name: 'Home Page',
          slug: 'home',
          root_component_id: homeRootGrid.id,
        });
      }

      const productEmbeddings = await fetchSeedEmbeddings(
        vendor.products.map((p) => `${p.title} ${p.description ?? ''}`.trim()),
      );

      for (let productIndex = 0; productIndex < vendor.products.length; productIndex += 1) {
        const product = vendor.products[productIndex];
        // Product photos reuse the ingredient / tool pictures (ing-*, tool-*)
        const imageId = await image(product.image, 600, 600, `${product.title} media`);
        // Newest products last in the list; the shop's first products are as old as the shop
        const createdDaysAgo = Math.max(1, registeredDaysAgo - productIndex * Math.floor(registeredDaysAgo / 14));
        const [row] = await trx('products')
          .insert({
            brand_id: brand.id,
            vendor_id: user.id,
            title: product.title,
            description: product.description,
            slug: product.slug,
            unit_price: product.unitPrice,
            unit_cost: product.unitCost,
            currency: 'VND',
            unit: product.unit,
            embedding: productEmbeddingValue(trx, productEmbeddings[productIndex]),
            created_at: hoursAgo(createdDaysAgo * 24 + productIndex),
          })
          .returning(['id']);
        await trx('product_stocks').insert({ id: row.id, stock: product.stock });
        await trx('product_images').insert({ product_id: row.id, image_id: imageId, sort_order: 1 });
        await trx('stock_alerts').insert([
          { product_stock_id: row.id, alert_type: 'MINIMUM', threshold: 10 },
          ...(productIndex % 3 === 0 ? [{ product_stock_id: row.id, alert_type: 'REORDER', threshold: 30 }] : []),
        ]);
        if (product.tags.length > 0) {
          await trx('product_tags').insert([...new Set(product.tags)].map((name) => ({ product_id: row.id, name })));
        }
        if (product.notes.length > 0) {
          await trx('product_notes').insert(product.notes.map((content) => ({ product_id: row.id, content })));
        }
        const collectionIds: string[] = [];
        for (const slug of product.collections) {
          const id = await collectionIdFor(user.id, slug);
          if (id) collectionIds.push(id);
        }
        if (collectionIds.length > 0) {
          await trx('product_collections').insert(
            collectionIds.map((id) => ({ product_id: row.id, collection_id: id })),
          );
        }
      }
    }

    // Base seed stores: Sunrise only had an English text-only home page, Hoa Sen had no about page
    const baseReleases: Array<{ id: string; domain: string }> = await trx('storefront_releases as sr')
      .join('storefronts as s', 's.id', 'sr.storefrontId')
      .join('brands as b', 'b.id', 's.brandId')
      .where('sr.isActive', true)
      .whereIn('b.domain', ['hoasen-bakery.vn', 'sunrise-patisserie.vn'])
      .select('sr.id', 'b.domain');
    for (const release of baseReleases) {
      if (release.domain === 'sunrise-patisserie.vn') {
        // Replace the base home page with a full Vietnamese one, in the same colours and fonts
        const imageUrl = (key: string) => `${SEED_IMAGE_BASE}/${key}.jpg`;
        await trx('page_layouts').where({ storefrontReleaseId: release.id, type: 'HOME' }).del();
        await trx('color_palettes').where('id', release.id).update({
          colorSurface: SUNRISE_THEME.palette.surface,
          colorAccent: SUNRISE_THEME.palette.accent,
          colorAccentForeground: SUNRISE_THEME.palette.accentForeground,
        });
        await seedHomePage(trx, release.id, SUNRISE_THEME, imageUrl);
        await seedCollectionPage(trx, release.id, SUNRISE_THEME, imageUrl);
        await seedProductPage(trx, release.id, SUNRISE_THEME);
        await seedAboutPage(trx, release.id, SUNRISE_THEME, imageUrl);
      } else {
        await seedAboutPage(trx, release.id, { ...SUNRISE_EXTRA_PAGES, about: HOASEN_ABOUT });
        // Showcase store: a live "Mùa Trung Thu 2026" release and a "Tết 2027" draft on top
        const { storefrontId } = await trx('storefront_releases').where('id', release.id).first('storefrontId');
        await seedHoaSenStorefront(trx, storefrontId, (key) => `${SEED_IMAGE_BASE}/${key}.jpg`);
      }
    }

    // Every user and product, base seed included
    const users: UserRow[] = await trx('users').select('id', 'email', 'displayname', 'role', 'status');
    const userByEmail = new Map(users.map((user) => [user.email, user]));
    const userId = (email: string) => {
      const user = userByEmail.get(email);
      if (!user) throw new Error(`Seed user ${email} not found`);
      return user.id;
    };
    const admin = userByEmail.get('admin@example.com')!;
    const active = users.filter((user) => user.status === 'ACTIVE');
    // Community members: everyone who is not an admin or a vendor
    const community = active.filter((user) => user.role === 'CUSTOMER' || user.role === 'BAKER');
    const reviewsBySlug = new Map(
      NEW_VENDOR_DATA.flatMap((vendor) => vendor.products.map((product) => [product.slug, product.reviews] as const)),
    );
    const productRows: Array<{
      id: string;
      slug: string;
      title: string;
      unitPrice: string;
      unitCost: string;
      unit: string;
      vendorId: string;
      brandName: string;
      stock: number;
    }> = await trx('products as p')
      .join('brands as b', 'b.id', 'p.brandId')
      .join('productStocks as s', 's.id', 'p.id')
      .select('p.id', 'p.slug', 'p.title', 'p.unitPrice', 'p.unitCost', 'p.unit', 'p.vendorId', 'b.name as brandName', 's.stock');
    const products: ProductInfo[] = productRows.map((row) => ({
      ...row,
      unitPrice: Number(row.unitPrice),
      unitCost: Number(row.unitCost),
      reviews: reviewsBySlug.get(row.slug) ?? [],
    }));
    const productsByVendor = new Map<string, ProductInfo[]>();
    for (const product of products) {
      productsByVendor.set(product.vendorId, [...(productsByVendor.get(product.vendorId) ?? []), product]);
    }
    const vendorIds = [...productsByVendor.keys()];

    // Shipping address of every buyer: the member's own, else one made from the user's name
    const memberByEmail = new Map(MEMBERS.map((member) => [member.email, member]));
    const BASE_ADDRESSES: Record<string, Omit<Address, 'recipientName'>> = {
      'minhanh@example.com': { phone: '0901234567', streetAddress: '12 Lê Lợi', ward: 'Phường Sài Gòn', province: 'Thành phố Hồ Chí Minh' },
      'baongoc@example.com': { phone: '0912345678', streetAddress: '45 Hàng Bài', ward: 'Phường Hoàn Kiếm', province: 'Thành phố Hà Nội' },
      'hoangnam@example.com': { phone: '0987654321', streetAddress: '88 Nguyễn Văn Linh', ward: 'Phường Hải Châu', province: 'Thành phố Đà Nẵng' },
      'lananh.baker@example.com': { phone: '0934567890', streetAddress: '27 Phan Đình Phùng', ward: 'Phường Đức Nhuận', province: 'Thành phố Hồ Chí Minh' },
    };
    const addressOf = (user: UserRow): Address => {
      const member = memberByEmail.get(user.email);
      if (member) return { recipientName: user.displayname, phone: member.phone, ...member.address };
      const base = BASE_ADDRESSES[user.email];
      if (base) return { recipientName: user.displayname, ...base };
      const n = [...user.email].reduce((sum, char) => sum + char.charCodeAt(0), 0);
      return {
        recipientName: user.displayname,
        phone: `090${String(1000000 + n * 7919).slice(0, 7)}`,
        streetAddress: `${n % 200} Nguyễn Huệ`,
        ward: 'Phường Sài Gòn',
        province: 'Thành phố Hồ Chí Minh',
      };
    };

    // ---------------------------------------------------------------------
    // 3. RECIPES (80 more; the 7 core recipes come from seed.ts)
    // ---------------------------------------------------------------------
    // Authors: the key accounts write a few each, then bakers and a part of the customers
    const authorPool: UserRow[] = [];
    const addAuthor = (email: string, times: number) => {
      const user = userByEmail.get(email);
      if (user) for (let i = 0; i < times; i += 1) authorPool.push(user);
    };
    addAuthor('minhanh@example.com', 4);
    addAuthor('lananh.baker@example.com', 4);
    for (const email of ['baongoc@example.com', 'thaovy@example.com', 'hoangnam@example.com', 'quochuy@example.com']) addAuthor(email, 2);
    for (const member of MEMBERS.filter((m) => m.role === 'BAKER')) addAuthor(member.email, 3);
    const customerAuthors = MEMBERS.filter((m) => m.role === 'CUSTOMER');
    for (let i = 0; authorPool.length < NEW_RECIPES.length; i += 1) {
      addAuthor(customerAuthors[(i * 3) % customerAuthors.length].email, 1);
    }
    const authors = shuffle(authorPool);

    const stepImage = (key: string) => image(`step-${key}`, 800, 600);
    const ingredientImage = (key: string) => image(`ing-${key}`, 400, 400);
    const toolImage = (key: string) => image(`tool-${key}`, 400, 400);

    type SeededRecipe = { id: string; slug: string; title: string; ownerId: string; createdHoursAgo: number; data: RecipeData };
    const recipes: SeededRecipe[] = [];
    for (let index = 0; index < NEW_RECIPES.length; index += 1) {
      const data = NEW_RECIPES[index];
      const owner = authors[index];
      const createdHoursAgo = int(3, 200) * 24 + int(0, 23);
      const coverId = await image(`recipe-${data.slug}`, 800, 600, `${data.title} cover`);
      const [row] = await trx('recipes')
        .insert({
          cover_img_id: coverId,
          user_id: owner.id,
          title: data.title,
          description: data.description,
          portion: data.portion,
          is_public: true,
          is_snapshot: false,
          created_at: hoursAgo(createdHoursAgo),
          updated_at: hoursAgo(createdHoursAgo),
          first_published_at: hoursAgo(createdHoursAgo),
        })
        .returning(['id']);
      await insertRecipeParts(row.id, data);
      recipes.push({ id: row.id, slug: data.slug, title: data.title, ownerId: owner.id, createdHoursAgo, data });
    }

    async function insertRecipeParts(recipeId: string, data: RecipeData) {
      // One after the other: image() caches the shared step/ingredient/tool pictures
      const ingredients = [];
      for (const [name, amount, unit, key] of data.ingredients) {
        ingredients.push({ recipe_id: recipeId, cover_img_id: await ingredientImage(key), name, amount, unit });
      }
      await trx('recipe_ingredients').insert(ingredients);
      const tools = [];
      for (const [name, amount, key] of data.tools) {
        tools.push({ recipe_id: recipeId, cover_img_id: await toolImage(key), name, amount });
      }
      await trx('recipe_tools').insert(tools);
      const steps = [];
      for (const [stepIndex, [description, key]] of data.steps.entries()) {
        steps.push({ recipe_id: recipeId, cover_img_id: await stepImage(key), step_order: stepIndex + 1, description });
      }
      await trx('recipe_steps').insert(steps);
      if (data.notes.length > 0) {
        await trx('recipe_notes').insert(
          data.notes.map((content, noteIndex) => ({ recipe_id: recipeId, note_order: noteIndex + 1, content })),
        );
      }
      await trx('recipe_tags').insert([...new Set(data.tags)].map((name) => ({ recipe_id: recipeId, name })));
    }

    // The core recipes of seed.ts get ratings too
    const coreRows: Array<{ id: string; title: string; userId: string; createdAt: Date }> = await trx('recipes')
      .select('id', 'title', 'userId', 'createdAt')
      .where({ isSnapshot: false, isPublic: true })
      .whereIn('title', CORE_RECIPE_DATA.map((recipe) => recipe.title));
    const rated: Array<{ id: string; ownerId: string; createdHoursAgo: number; reviews: Review[] }> = [
      ...recipes.map((recipe) => ({ id: recipe.id, ownerId: recipe.ownerId, createdHoursAgo: recipe.createdHoursAgo, reviews: recipe.data.reviews })),
      ...coreRows.map((row) => ({
        id: row.id,
        ownerId: row.userId,
        createdHoursAgo: Math.max(2, Math.floor((Date.now() - new Date(row.createdAt).getTime()) / 3_600_000)),
        reviews: CORE_RECIPE_DATA.find((recipe) => recipe.title === row.title)?.reviews ?? [],
      })),
    ];

    // ---------------------------------------------------------------------
    // 4. RECIPE RATINGS: the written reviews, plus a few stars without a comment
    // ---------------------------------------------------------------------
    for (const recipe of rated) {
      const silent = int(0, 4);
      const raters = pickDistinct(community, recipe.reviews.length + silent, (user) => user.id === recipe.ownerId);
      for (let i = 0; i < raters.length; i += 1) {
        const review = recipe.reviews[i];
        const stars = review ? review[0] : pick([5, 5, 4, 4, 4, 3]);
        const ratedHoursAgo = Math.max(1, Math.floor(recipe.createdHoursAgo * random()));
        const [rating] = await trx('ratings')
          .insert({
            rater_id: raters[i].id,
            rating: stars,
            comment: review ? review[1] : null,
            rated_at: hoursAgo(ratedHoursAgo),
            updated_at: hoursAgo(ratedHoursAgo),
          })
          .returning(['id']);
        await trx('recipe_ratings').insert({ id: rating.id, recipe_id: recipe.id, rater_id: raters[i].id });
      }
    }

    // ---------------------------------------------------------------------
    // 5. FOLLOWS: popular authors get many followers
    // ---------------------------------------------------------------------
    const popular = [
      ...['minhanh@example.com', 'lananh.baker@example.com', 'thaovy@example.com', 'baongoc@example.com'].map((email) => userByEmail.get(email)!),
      ...MEMBERS.filter((m) => m.role === 'BAKER').map((m) => userByEmail.get(m.email)!),
    ];
    const follows = new Set<string>();
    for (const follower of community) {
      const targets = [
        ...pickDistinct(popular, int(2, 6)),
        ...pickDistinct(community, int(1, 8)),
      ];
      for (const target of targets) {
        if (target.id === follower.id) continue;
        follows.add(`${follower.id}|${target.id}`);
      }
    }
    const followRows = [...follows].map((pair) => {
      const [followerId, followingId] = pair.split('|');
      return { follower_id: followerId, following_id: followingId, created_at: hoursAgo(int(24, 150 * 24)) };
    });
    for (let i = 0; i < followRows.length; i += 200) {
      await trx('user_follows').insert(followRows.slice(i, i + 200)).onConflict(['follower_id', 'following_id']).ignore();
    }

    // ---------------------------------------------------------------------
    // 6. POSTS, COMMENTS, LIKES & SAVES
    // ---------------------------------------------------------------------
    const recipeBySlug = new Map(recipes.map((recipe) => [recipe.slug, recipe]));
    const posterPool = [
      ...Array(5).fill(userByEmail.get('minhanh@example.com')!),
      ...Array(3).fill(userByEmail.get('lananh.baker@example.com')!),
      ...community,
    ] as UserRow[];

    type PlannedPost = { data: PostData; authorId: string; hoursAgo: number; recipe?: SeededRecipe };
    const planned: PlannedPost[] = [
      ...RECIPE_POST_DATA.map((data) => {
        const recipe = data.recipeSlug ? recipeBySlug.get(data.recipeSlug) : undefined;
        if (!recipe) throw new Error(`Seed post recipe ${data.recipeSlug} not found`);
        // Shared a little after the recipe was published
        return { data, authorId: recipe.ownerId, hoursAgo: Math.max(2, recipe.createdHoursAgo - int(1, 48)), recipe };
      }),
      ...COMMUNITY_POST_DATA.map((data) => ({ data, authorId: pick(posterPool).id, hoursAgo: int(2, 120 * 24) })),
    ];
    const postIds: Array<{ id: string; authorId: string; hoursAgo: number }> = [];

    for (const post of planned) {
      const snapshotId = post.recipe ? await createRecipeSnapshot(trx, post.recipe.id) : null;
      const [row] = await trx('posts')
        .insert({
          author_id: post.authorId,
          title: post.data.title,
          content: snapshotId ? appendRecipeToken(post.data.content, snapshotId) : post.data.content,
          created_at: hoursAgo(post.hoursAgo),
          updated_at: hoursAgo(post.hoursAgo),
        })
        .returning(['id']);
      postIds.push({ id: row.id, authorId: post.authorId, hoursAgo: post.hoursAgo });
      if (post.data.tags.length > 0) {
        await trx('post_tags').insert([...new Set(post.data.tags)].map((name) => ({ post_id: row.id, name })));
      }

      // Comments arrive within the first days, in order; replies after their comment
      const comments: CommentData[] = [...post.data.comments];
      if (random() < 0.3) comments.push(pick(EXTRA_COMMENTS));
      const commenters = pickDistinct(community, comments.length, (user) => user.id === post.authorId);
      let at = post.hoursAgo;
      const step = () => {
        at = Math.max(0.2, at - Math.min(at / (comments.length * 3 + 2), int(1, 9) + random()));
        return at;
      };
      for (let i = 0; i < comments.length && i < commenters.length; i += 1) {
        const entry = comments[i];
        const [text, replies] = typeof entry === 'string' ? [entry, []] : entry;
        const [comment] = await trx('post_comments')
          .insert({ post_id: row.id, user_id: commenters[i].id, content: text, created_at: hoursAgo(step()) })
          .returning(['id']);
        for (const reply of replies) {
          const byAuthor = reply.startsWith('@author:');
          const replier = byAuthor
            ? post.authorId
            : pick(community.filter((user) => user.id !== post.authorId && user.id !== commenters[i].id)).id;
          await trx('post_comments').insert({
            post_id: row.id,
            user_id: replier,
            parent_comment_id: comment.id,
            content: byAuthor ? reply.slice('@author:'.length).trim() : reply,
            created_at: hoursAgo(step()),
          });
        }
      }

      const likeCount = post.authorId === userId('minhanh@example.com') ? int(15, 35) : int(3, 28);
      const likers = pickDistinct(community, likeCount, (user) => user.id === post.authorId);
      if (likers.length > 0) {
        await trx('post_likes').insert(
          likers.map((user) => ({ post_id: row.id, user_id: user.id, created_at: hoursAgo(post.hoursAgo * random()) })),
        );
      }
      const savers = pickDistinct(community, int(0, post.recipe ? 10 : 4), (user) => user.id === post.authorId);
      if (savers.length > 0) {
        await trx('post_saves').insert(
          savers.map((user) => ({ user_id: user.id, post_id: row.id, created_at: hoursAgo(post.hoursAgo * random()) })),
        );
      }
    }

    // ---------------------------------------------------------------------
    // 7. ORDERS: months of completed sales, then the orders still in progress
    // ---------------------------------------------------------------------
    const buyers = community;
    const ratedSlugs = new Map<string, number>(); // how many written reviews of a product were used
    const nextReview = (product: ProductInfo): Review => {
      const used = ratedSlugs.get(product.slug) ?? 0;
      ratedSlugs.set(product.slug, used + 1);
      if (used < product.reviews.length) return product.reviews[used];
      const stars = pick([5, 5, 5, 4, 4, 3, 5, 4, 2, 5]) as Review[0];
      return [stars, pick(GENERIC_REVIEWS[stars])];
    };
    let trackingSeq = 1000;

    type OrderSpec = {
      buyer: UserRow;
      lines: Array<{ product: ProductInfo; quantity: number; note?: string }>;
      status: 'PENDING' | 'APPROVED' | 'DECLINED' | 'EXPIRED' | 'CANCELLED' | 'COMPLETED';
      decisions: Map<string, Decision>; // per vendor id
      placedHoursAgo: number;
      shipment?: ShipmentStatus;
      closingNote?: string;
      rate?: boolean;
    };

    const createOrder = async (spec: OrderSpec) => {
      const address = addressOf(spec.buyer);
      const placed = spec.placedHoursAgo;
      const decisionOf = (product: ProductInfo) => spec.decisions.get(product.vendorId) ?? 'PENDING';
      const itemStatus = (decision: Decision) => (typeof decision === 'string' ? decision : 'DECLINED');
      const subtotal = spec.lines
        .filter((line) => ['PENDING', 'APPROVED'].includes(itemStatus(decisionOf(line.product))))
        .reduce((sum, line) => sum + line.product.unitPrice * line.quantity, 0);
      const deliveryFee = subtotal > 0 ? DELIVERY_FEE : 0;

      const [order] = await trx('orders')
        .insert({
          order_number: trx.raw(
            `'BM' || to_char((NOW() - (? * INTERVAL '1 hour')) AT TIME ZONE '${TZ}', 'YYMMDD') || lpad(nextval('order_number_seq')::text, 6, '0')`,
            [placed],
          ),
          ordered_by: spec.buyer.id,
          shipping_recipient_name: address.recipientName,
          shipping_phone: address.phone,
          shipping_street_address: address.streetAddress,
          shipping_ward: address.ward,
          shipping_province: address.province,
          subtotal,
          delivery_fee: deliveryFee,
          total_amount: subtotal + deliveryFee,
          currency: 'VND',
          current_status: spec.status,
          approval_deadline: hoursAgo(placed - APPROVAL_HOURS),
          placed_at: hoursAgo(placed),
          updated_at: hoursAgo(placed),
        })
        .returning(['id']);

      const itemRows = await trx('order_items')
        .insert(
          spec.lines.map((line) => {
            const decision = decisionOf(line.product);
            return {
              order_id: order.id,
              product_id: line.product.id,
              product_title: line.product.title,
              unit_price: line.product.unitPrice,
              unit_cost: line.product.unitCost,
              ...itemAmounts(line.product.unitPrice, line.quantity),
              unit: line.product.unit,
              quantity: line.quantity,
              note: line.note ?? null,
              status: itemStatus(decision),
              decline_reason: typeof decision === 'string' ? null : decision.declined,
            };
          }),
        )
        .returning(['id']);

      // History, like the app: each vendor's answer; the one settling the last items settles the order
      const groups = new Map<string, { brand: string; decision: Decision; count: number }>();
      for (const line of spec.lines) {
        const group = groups.get(line.product.vendorId) ?? { brand: line.product.brandName, decision: decisionOf(line.product), count: 0 };
        group.count += 1;
        groups.set(line.product.vendorId, group);
      }
      const all = [...groups.entries()];
      const answered = all.filter(([, group]) => group.decision !== 'PENDING' && group.decision !== 'EXPIRED');
      const expired = all.filter(([, group]) => group.decision === 'EXPIRED');
      const allDecided = all.every(([, group]) => group.decision !== 'PENDING');
      const anyApproved = all.some(([, group]) => group.decision === 'APPROVED');
      const settled = anyApproved ? 'APPROVED' : expired.length > 0 ? 'EXPIRED' : 'DECLINED';
      const expected = !allDecided ? ['PENDING', 'CANCELLED'] : settled === 'APPROVED' ? ['APPROVED', 'COMPLETED'] : [settled];
      if (!expected.includes(spec.status)) {
        throw new Error(`Seed order status ${spec.status} does not match its vendor decisions`);
      }

      const history: Array<{ status: string; actorId: string | null; note?: string; hoursAgo: number }> = [
        { status: 'PENDING', actorId: spec.buyer.id, hoursAgo: placed },
      ];
      const answerGap = Math.min(placed / (answered.length + 2), 3);
      answered.forEach(([vendorId, group], index) => {
        const isLast = allDecided && expired.length === 0 && index === answered.length - 1;
        history.push({
          status: isLast ? settled : 'PENDING',
          actorId: vendorId,
          note:
            group.decision === 'APPROVED'
              ? `${group.brand} đã duyệt ${group.count} món`
              : `${group.brand} từ chối ${group.count} món: ${(group.decision as { declined: string }).declined}`,
          hoursAgo: placed - answerGap * (index + 0.5),
        });
      });
      if (expired.length > 0) {
        history.push({
          status: settled,
          actorId: null,
          note: `Hết hạn duyệt: ${expired.map(([, group]) => group.brand).join(', ')} không phản hồi ${expired.reduce((sum, [, group]) => sum + group.count, 0)} món`,
          hoursAgo: placed - APPROVAL_HOURS,
        });
      }
      if (spec.status === 'CANCELLED') {
        history.push({ status: 'CANCELLED', actorId: spec.buyer.id, note: spec.closingNote, hoursAgo: Math.max(0.1, placed - int(1, 3)) });
      }

      if (spec.shipment) {
        const reached = TRACKING.findIndex((event) => event.status === spec.shipment);
        const settledAt = history[history.length - 1].hoursAgo;
        // Events spread between the approval and now (delivered orders: about a day after approval)
        const span = spec.shipment === 'DELIVERED' ? Math.min(30, settledAt - 0.5) : Math.max(0.5, settledAt - 0.3);
        const eventAt = (index: number) => settledAt - 1 - (index / Math.max(1, TRACKING.length - 1)) * (span - 1);
        const [carrier, prefix] = pick(CARRIERS);
        trackingSeq += 1;
        const [shipment] = await trx('shipments')
          .insert({
            order_id: order.id,
            carrier,
            tracking_number: `${prefix}${String(trackingSeq).padStart(8, '0')}VN`,
            current_status: spec.shipment,
            estimated_delivery: hoursAgo(spec.shipment === 'DELIVERED' ? eventAt(reached) : -int(12, 36)),
            created_at: hoursAgo(eventAt(0)),
            updated_at: hoursAgo(eventAt(reached)),
          })
          .returning(['id']);
        await trx('tracking_events').insert(
          TRACKING.slice(0, reached + 1).map((event, index) => ({
            shipment_id: shipment.id,
            status: event.status,
            location_name: event.locationName,
            description: event.description,
            timestamp: hoursAgo(eventAt(index)),
          })),
        );
        if (spec.status === 'COMPLETED') {
          history.push({ status: 'COMPLETED', actorId: null, note: 'Đã giao hàng thành công', hoursAgo: eventAt(reached) });
        }
      }

      await trx('order_status_histories').insert(
        history.map((entry) => ({
          order_id: order.id,
          status: entry.status,
          actor_id: entry.actorId,
          note: entry.note ?? null,
          timestamp: hoursAgo(entry.hoursAgo),
        })),
      );
      const last = history[history.length - 1];
      await trx('orders').where('id', order.id).update({ updated_at: hoursAgo(last.hoursAgo) });

      if (spec.status === 'COMPLETED' && spec.rate) {
        for (let index = 0; index < spec.lines.length; index += 1) {
          if (random() < 0.4) continue;
          const [stars, comment] = nextReview(spec.lines[index].product);
          const ratedAt = Math.max(0.5, last.hoursAgo - int(2, 30));
          const [rating] = await trx('ratings')
            .insert({
              rater_id: spec.buyer.id,
              rating: stars,
              comment: random() < 0.85 ? comment : null,
              rated_at: hoursAgo(ratedAt),
              updated_at: hoursAgo(ratedAt),
            })
            .returning(['id']);
          await trx('order_ratings').insert({ id: rating.id, order_item_id: itemRows[index].id });
        }
      }
    };

    // Lines from one vendor (sometimes a second one), quantities by price
    const pickLines = (vendorId: string, withSecondVendor: boolean) => {
      const chooseFrom = (id: string, count: number) =>
        pickDistinct(productsByVendor.get(id)!, count, (product) => product.stock === 0).map((product) => ({
          product,
          quantity: product.unitPrice < 30000 ? int(2, 12) : product.unitPrice < 150000 ? int(1, 4) : 1,
          note: random() < 0.15 ? pick(ORDER_NOTES) : undefined,
        }));
      const lines = chooseFrom(vendorId, int(1, 3));
      if (withSecondVendor) {
        const other = pick(vendorIds.filter((id) => id !== vendorId));
        lines.push(...chooseFrom(other, 1));
      }
      return lines;
    };
    const vendorsOf = (lines: Array<{ product: ProductInfo }>) => [...new Set(lines.map((line) => line.product.vendorId))];
    const allVendors = (lines: Array<{ product: ProductInfo }>, decision: Decision) =>
      new Map(vendorsOf(lines).map((id) => [id, decision]));

    const hoasenId = userId('vendor.hoasen@example.com');
    const ngocmaiId = userId('vendor.ngocmai@example.com');
    const minhanh = userByEmail.get('minhanh@example.com')!;
    // New vendors sell more in the history (the base seed already has 40 sales of the two others)
    const historyVendors = [...vendorIds.filter((id) => id !== hoasenId && id !== userId('vendor.mattroi@example.com')), ngocmaiId, ngocmaiId, hoasenId];

    // 7a. Completed sales over the last 180 days
    for (let i = 0; i < 200; i += 1) {
      const lines = pickLines(pick(historyVendors), random() < 0.2);
      await createOrder({
        buyer: i % 25 === 0 ? minhanh : pick(buyers),
        lines,
        status: 'COMPLETED',
        decisions: allVendors(lines, 'APPROVED'),
        placedHoursAgo: int(4, 180) * 24 + int(0, 23),
        shipment: 'DELIVERED',
        rate: true,
      });
    }

    // 7b. Orders in progress, recent ones. Key accounts: minhanh buys, Hoa Sen and Ngọc Mai have orders to approve.
    const focusVendor = (i: number) => (i % 3 === 0 ? hoasenId : i % 3 === 1 ? ngocmaiId : pick(vendorIds));
    for (let i = 0; i < 30; i += 1) {
      // Waiting for approval, within the 24-hour window; some mixed orders have one vendor answered
      const lines = pickLines(focusVendor(i), i % 4 === 0);
      const vendors = vendorsOf(lines);
      const decisions = new Map<string, Decision>(vendors.map((id) => [id, 'PENDING']));
      if (vendors.length > 1) decisions.set(vendors[1], 'APPROVED');
      await createOrder({
        buyer: i % 6 === 0 ? minhanh : pick(buyers),
        lines,
        status: 'PENDING',
        decisions,
        placedHoursAgo: 0.5 + i * 0.7,
      });
    }
    const shipStages: Array<ShipmentStatus | undefined> = [undefined, 'LABEL_CREATED', 'PICKED_UP', 'IN_TRANSIT', 'OUT_FOR_DELIVERY'];
    for (let i = 0; i < 30; i += 1) {
      const lines = pickLines(focusVendor(i), i % 5 === 0);
      await createOrder({
        buyer: i % 6 === 0 ? minhanh : pick(buyers),
        lines,
        status: 'APPROVED',
        decisions: allVendors(lines, 'APPROVED'),
        placedHoursAgo: int(6, 72),
        shipment: shipStages[i % shipStages.length],
      });
    }
    for (let i = 0; i < 20; i += 1) {
      const lines = pickLines(focusVendor(i), i % 4 === 0);
      await createOrder({
        buyer: i % 5 === 0 ? minhanh : pick(buyers),
        lines,
        status: 'COMPLETED',
        decisions: allVendors(lines, 'APPROVED'),
        placedHoursAgo: int(3, 12) * 24,
        shipment: 'DELIVERED',
        rate: i % 5 !== 0, // minhanh still has deliveries to rate
      });
    }
    for (let i = 0; i < 12; i += 1) {
      const lines = pickLines(pick(vendorIds), i % 4 === 0);
      const vendors = vendorsOf(lines);
      const reason = pick(DECLINE_REASONS);
      // Every vendor of the order declined its items
      const decisions = new Map<string, Decision>(vendors.map((id) => [id, { declined: reason }]));
      await createOrder({
        buyer: i % 6 === 0 ? minhanh : pick(buyers),
        lines,
        status: 'DECLINED',
        decisions,
        placedHoursAgo: int(1, 20) * 24,
        closingNote: reason,
      });
    }
    for (let i = 0; i < 12; i += 1) {
      const lines = pickLines(pick(vendorIds), false);
      await createOrder({
        buyer: i % 6 === 0 ? minhanh : pick(buyers),
        lines,
        status: 'CANCELLED',
        decisions: allVendors(lines, 'PENDING'),
        placedHoursAgo: int(1, 25) * 24,
        closingNote: pick(CANCEL_REASONS),
      });
    }
    for (let i = 0; i < 8; i += 1) {
      const lines = pickLines(pick(vendorIds), false);
      await createOrder({
        buyer: pick(buyers),
        lines,
        status: 'EXPIRED',
        decisions: allVendors(lines, 'EXPIRED'),
        placedHoursAgo: int(2, 30) * 24,
      });
    }
    // Mixed: one vendor approved and delivered, the other declined its part
    for (let i = 0; i < 6; i += 1) {
      const lines = pickLines(i % 2 === 0 ? hoasenId : ngocmaiId, true);
      const vendors = vendorsOf(lines);
      const decisions = new Map<string, Decision>([[vendors[0], 'APPROVED']]);
      if (vendors[1]) decisions.set(vendors[1], { declined: pick(DECLINE_REASONS) });
      await createOrder({
        buyer: pick(buyers),
        lines,
        status: 'COMPLETED',
        decisions,
        placedHoursAgo: int(4, 20) * 24,
        shipment: 'DELIVERED',
        rate: true,
      });
    }

    // ---------------------------------------------------------------------
    // 8. PRE-ORDERS: bakers order supplies and bread every month / two weeks
    // ---------------------------------------------------------------------
    const bakers = active.filter((user) => user.role === 'BAKER');
    const supplyVendors = ['vendor.bepbanh@example.com', 'vendor.banhmisaigon@example.com', 'vendor.greenleaf@example.com', 'vendor.maisonrose@example.com'].map(userId);
    const cycleTime = (startInDays: number, months: number, days: number, plusHours = 0) =>
      trx.raw(
        `(((now() AT TIME ZONE '${TZ}')::date + ?::int + make_interval(months => ?, days => ?))::timestamp AT TIME ZONE '${TZ}') + make_interval(hours => ?)`,
        [startInDays, months, days, plusHours],
      );
    const localDay = (startInDays: number, months = 0, minusDays = 0) =>
      trx.raw(
        `((now() AT TIME ZONE '${TZ}')::date + ?::int + make_interval(months => ?) - make_interval(days => ?))::date`,
        [startInDays, months, minusDays],
      );
    type PreOrderPlan = {
      status: 'PENDING' | 'ACTIVE' | 'COMPLETED' | 'DECLINED' | 'CANCELLED';
      frequency: 'MONTHLY' | 'BIWEEKLY';
      durationMonths: number;
      startInDays: number;
      requestedHoursAgo: number;
      skipped?: number[];
    };
    const preOrderPlans: PreOrderPlan[] = [
      { status: 'PENDING', frequency: 'MONTHLY', durationMonths: 3, startInDays: 4, requestedHoursAgo: 3 },
      { status: 'PENDING', frequency: 'BIWEEKLY', durationMonths: 2, startInDays: 6, requestedHoursAgo: 9 },
      { status: 'PENDING', frequency: 'MONTHLY', durationMonths: 6, startInDays: 10, requestedHoursAgo: 15 },
      { status: 'ACTIVE', frequency: 'BIWEEKLY', durationMonths: 3, startInDays: -40, requestedHoursAgo: 43 * 24 },
      { status: 'ACTIVE', frequency: 'MONTHLY', durationMonths: 6, startInDays: -70, requestedHoursAgo: 73 * 24, skipped: [5] },
      { status: 'ACTIVE', frequency: 'BIWEEKLY', durationMonths: 2, startInDays: -16, requestedHoursAgo: 18 * 24, skipped: [3] },
      { status: 'ACTIVE', frequency: 'MONTHLY', durationMonths: 4, startInDays: -5, requestedHoursAgo: 7 * 24 },
      { status: 'COMPLETED', frequency: 'MONTHLY', durationMonths: 2, startInDays: -75, requestedHoursAgo: 78 * 24 },
      { status: 'DECLINED', frequency: 'MONTHLY', durationMonths: 3, startInDays: -2, requestedHoursAgo: 5 * 24 },
      { status: 'CANCELLED', frequency: 'BIWEEKLY', durationMonths: 2, startInDays: 3, requestedHoursAgo: 4 * 24 },
    ];

    for (let planIndex = 0; planIndex < preOrderPlans.length; planIndex += 1) {
      const plan = preOrderPlans[planIndex];
      const baker = bakers[planIndex % bakers.length];
      const address = addressOf(baker);
      const vendorA = supplyVendors[planIndex % supplyVendors.length];
      const vendorB = supplyVendors[(planIndex + 1) % supplyVendors.length];
      const lines = [vendorA, ...(planIndex % 2 === 0 ? [vendorB] : [])].flatMap((vendorId) =>
        pickDistinct(productsByVendor.get(vendorId)!, int(1, 2), (product) => product.stock < 20).map((product) => ({
          product,
          quantity: product.unitPrice < 60000 ? int(10, 40) : int(2, 8),
        })),
      );
      const vendors = vendorsOf(lines);
      // PENDING: the first vendor answered already; DECLINED: every vendor declined
      const decisionOf = (vendorId: string): 'APPROVED' | 'PENDING' | 'DECLINED' =>
        plan.status === 'DECLINED' ? 'DECLINED' : plan.status === 'PENDING' || plan.status === 'CANCELLED' ? (vendorId === vendors[0] && vendors.length > 1 ? 'APPROVED' : 'PENDING') : 'APPROVED';
      const requested = plan.requestedHoursAgo;
      const declineReason = 'Tiệm chưa nhận giao định kỳ cho khu vực này.';

      const [request] = await trx('pre_order_requests')
        .insert({
          issuer_id: baker.id,
          current_status: plan.status,
          duration_months: plan.durationMonths,
          frequency: plan.frequency,
          start_date: localDay(plan.startInDays),
          end_date: localDay(plan.startInDays, plan.durationMonths, 1),
          approval_deadline: hoursAgo(requested - 24),
          shipping_recipient_name: address.recipientName,
          shipping_phone: address.phone,
          shipping_street_address: address.streetAddress,
          shipping_ward: address.ward,
          shipping_province: address.province,
          currency: 'VND',
          requested_at: hoursAgo(requested),
          updated_at: hoursAgo(requested),
        })
        .returning(['id']);
      await trx('pre_order_items').insert(
        lines.map((line) => {
          const decision = decisionOf(line.product.vendorId);
          return {
            pre_order_request_id: request.id,
            product_id: line.product.id,
            product_title: line.product.title,
            unit_price: line.product.unitPrice,
            unit_cost: line.product.unitCost,
            unit: line.product.unit,
            quantity: line.quantity,
            status: decision,
            decline_reason: decision === 'DECLINED' ? declineReason : null,
          };
        }),
      );

      const history: Array<{ status: string; actorId: string | null; note?: string; at: Knex.Raw }> = [
        { status: 'PENDING', actorId: baker.id, at: hoursAgo(requested) },
      ];
      const settles = plan.status === 'ACTIVE' || plan.status === 'COMPLETED' || plan.status === 'DECLINED';
      const answering = vendors.filter((id) => decisionOf(id) !== 'PENDING');
      answering.forEach((vendorId, index) => {
        const isLast = settles && index === answering.length - 1;
        const brand = productsByVendor.get(vendorId)![0].brandName;
        const count = lines.filter((line) => line.product.vendorId === vendorId).length;
        const declined = decisionOf(vendorId) === 'DECLINED';
        history.push({
          status: isLast ? (declined ? 'DECLINED' : 'APPROVED') : 'PENDING',
          actorId: vendorId,
          note: declined ? `${brand} từ chối ${count} món: ${declineReason}` : `${brand} đã duyệt ${count} món`,
          at: hoursAgo(requested - 1 - index * 0.5),
        });
      });
      if (plan.status === 'CANCELLED') {
        history.push({ status: 'CANCELLED', actorId: baker.id, note: 'Tiệm đổi nhà cung cấp, huỷ đặt định kỳ.', at: hoursAgo(requested - 20) });
      }
      if (plan.status === 'ACTIVE' || plan.status === 'COMPLETED') {
        history.push({ status: 'ACTIVE', actorId: null, note: 'Đến ngày bắt đầu, bắt đầu giao định kỳ', at: cycleTime(plan.startInDays, 0, 0) });
      }

      const offsets: Array<{ months: number; days: number }> = [];
      for (let month = 0; month < plan.durationMonths; month += 1) {
        offsets.push({ months: month, days: 0 });
        if (plan.frequency === 'BIWEEKLY') offsets.push({ months: month, days: 14 });
      }
      if (plan.status === 'ACTIVE' || plan.status === 'COMPLETED') {
        for (let index = 0; index < offsets.length; index += 1) {
          const cycleNumber = index + 1;
          const offset = offsets[index];
          const isPast = plan.startInDays + offset.months * 30 + offset.days <= 0;
          const isSkipped = plan.skipped?.includes(cycleNumber) ?? false;
          let orderId: string | null = null;
          if (isPast && !isSkipped) {
            const subtotal = lines.reduce((sum, line) => sum + line.product.unitPrice * line.quantity, 0);
            const at = (hours: number) => cycleTime(plan.startInDays, offset.months, offset.days, hours);
            const [order] = await trx('orders')
              .insert({
                ordered_by: baker.id,
                shipping_recipient_name: address.recipientName,
                shipping_phone: address.phone,
                shipping_street_address: address.streetAddress,
                shipping_ward: address.ward,
                shipping_province: address.province,
                subtotal,
                delivery_fee: DELIVERY_FEE,
                total_amount: subtotal + DELIVERY_FEE,
                currency: 'VND',
                current_status: 'COMPLETED',
                approval_deadline: null,
                placed_at: at(0),
                updated_at: at(32),
              })
              .returning(['id']);
            orderId = order.id;
            await trx('order_items').insert(
              lines.map((line) => ({
                order_id: order.id,
                product_id: line.product.id,
                product_title: line.product.title,
                unit_price: line.product.unitPrice,
                unit_cost: line.product.unitCost,
                ...itemAmounts(line.product.unitPrice, line.quantity),
                unit: line.product.unit,
                quantity: line.quantity,
                status: 'APPROVED',
              })),
            );
            const [carrier, prefix] = pick(CARRIERS);
            trackingSeq += 1;
            const [shipment] = await trx('shipments')
              .insert({
                order_id: order.id,
                carrier,
                tracking_number: `${prefix}${String(trackingSeq).padStart(8, '0')}VN`,
                current_status: 'DELIVERED',
                estimated_delivery: at(32),
                created_at: at(0),
                updated_at: at(32),
              })
              .returning(['id']);
            await trx('tracking_events').insert(
              TRACKING.map((event, step) => ({
                shipment_id: shipment.id,
                status: event.status,
                location_name: event.locationName,
                description: event.description,
                timestamp: at(step * 8),
              })),
            );
            await trx('order_status_histories').insert([
              { order_id: order.id, status: 'APPROVED', actor_id: null, note: `Tạo tự động từ đặt định kỳ, kỳ ${cycleNumber}/${offsets.length}`, timestamp: at(0) },
              { order_id: order.id, status: 'COMPLETED', actor_id: null, note: 'Đã giao hàng thành công', timestamp: at(32) },
            ]);
          }
          await trx('pre_order_cycles').insert({
            pre_order_request_id: request.id,
            cycle_number: cycleNumber,
            current_status: orderId ? 'ORDER_CREATED' : isSkipped ? 'SKIPPED' : 'SCHEDULED',
            generated_order_id: orderId,
            scheduled_at: cycleTime(plan.startInDays, offset.months, offset.days),
            created_at: hoursAgo(requested),
          });
          if (isSkipped) {
            history.push({ status: plan.status, actorId: baker.id, note: `Bỏ qua kỳ ${cycleNumber}`, at: hoursAgo(int(12, 72)) });
          }
        }
      }
      if (plan.status === 'COMPLETED') {
        history.push({ status: 'COMPLETED', actorId: null, note: 'Đã giao đủ các kỳ', at: cycleTime(plan.startInDays, plan.durationMonths, 0) });
      }
      await trx('pre_order_status_histories').insert(
        history.map((entry) => ({
          pre_order_request_id: request.id,
          status: entry.status,
          actor_id: entry.actorId,
          note: entry.note ?? null,
          timestamp: entry.at,
        })),
      );
    }

    // ---------------------------------------------------------------------
    // 9. VENDOR APPLICATIONS (sign-ups): the new vendors' approved ones, plus more waiting / declined
    // ---------------------------------------------------------------------
    const moderator = userByEmail.get('moderator@example.com') ?? admin;
    // Papers of an application: ID card photos (individual) or a business license (household / company)
    let citizenSeq = 0;
    const insertApplicationPapers = async (
      applicationId: string,
      type: 'INDIVIDUAL' | 'HOUSEHOLD' | 'COMPANY',
      createdHoursAgo: number,
      index: number,
      company: { legalName: string; description: string; website?: string },
    ) => {
      const created = hoursAgo(createdHoursAgo);
      if (type === 'INDIVIDUAL') {
        citizenSeq += 1;
        const cards = await trx('files')
          .insert(
            (['front', 'back'] as const).map((side) => ({
              display_name: `CCCD mặt ${side === 'front' ? 'trước' : 'sau'}`,
              original_name: `cccd-${side}.jpg`,
              url: `${SEED_IMAGE_BASE}/cccd-${side}.jpg`,
              content_type: 'image/jpeg',
              ext_name: '.jpg',
              uploaded_at: created,
            })),
          )
          .returning(['id']);
        await trx('images').insert(cards.map((file) => ({ id: file.id, width: 856, height: 540 })));
        await trx('individual_vendor_applications').insert({
          id: applicationId,
          citizen_id: `0792010${String(10000 + citizenSeq * 137)}`,
          identity_card_front_doc_id: cards[0].id,
          identity_card_back_doc_id: cards[1].id,
        });
        return;
      }
      const [license] = await trx('files')
        .insert({
          display_name: 'Giấy phép kinh doanh',
          original_name: `giay-phep-${applicationId.slice(0, 8)}.pdf`,
          url: 'https://www.w3.org/WAI/ER/tests/xhtml/testfiles/resources/pdf/dummy.pdf',
          content_type: 'application/pdf',
          ext_name: '.pdf',
          uploaded_at: created,
        })
        .returning(['id']);
      await trx('documents').insert({ id: license.id, page_count: 1 });
      await trx('company_vendor_applications').insert({
        id: applicationId,
        legal_business_name: company.legalName,
        entity_type: type === 'COMPANY' ? 'LIMITED_LIABILITY_COMPANY' : 'OTHER',
        year_of_establishment: 2016 + (index % 9),
        business_license_doc_id: license.id,
        business_description: company.description,
        business_website_url: company.website ?? null,
      });
    };
    for (let index = 0; index < NEW_VENDOR_DATA.length; index += 1) {
      const vendor = NEW_VENDOR_DATA[index];
      const createdHoursAgo = (200 - index * 12) * 24 + 30;
      const [row] = await trx('vendor_applications')
        .insert({
          // Approved: the account was created from it with this email
          applicant_id: userId(vendor.email),
          email: vendor.email,
          email_verified_at: hoursAgo(createdHoursAgo),
          business_type: vendor.businessType,
          brand_name: vendor.brand.name,
          tax_code: vendor.taxCode,
          status: 'APPROVED',
          reviewed_by: index % 2 === 0 ? admin.id : moderator.id,
          reviewed_at: hoursAgo(createdHoursAgo - 26),
          created_at: hoursAgo(createdHoursAgo),
          updated_at: hoursAgo(createdHoursAgo - 26),
        })
        .returning(['id']);
      await trx('vendor_application_contact_infos').insert({
        id: row.id,
        representative_name: vendor.contact.representativeName,
        representative_role: vendor.contact.representativeRole,
        business_email: vendor.contact.businessEmail,
        business_phone: vendor.contact.businessPhone,
        business_address: vendor.contact.businessAddress,
      });
      await insertApplicationPapers(row.id, vendor.businessType, createdHoursAgo, index, {
        legalName: `Công ty TNHH ${vendor.brand.name}`,
        description: `${vendor.displayname}: ${NEW_VENDORS_SPECIALTY[index] ?? vendor.brand.name}.`,
        website: `https://${vendor.brand.domain}`,
      });
    }
    const applicationPlans: Array<{
      email: string;
      brand: string;
      type: 'INDIVIDUAL' | 'HOUSEHOLD' | 'COMPANY';
      status: 'PENDING' | 'DECLINED';
      hours: number;
      description: string;
      reason?: string;
    }> = [
      { email: 'yen.bakehouse@example.com', brand: 'Yến Bakehouse', type: 'HOUSEHOLD', status: 'PENDING', hours: 4, description: 'Bột mì nhập khẩu, men tự nhiên khô và rổ ủ bột cho người làm bánh mì ở Thủ Đức.' },
      { email: 'hanh.cakestudio@example.com', brand: 'Hạnh Cake Studio', type: 'COMPANY', status: 'PENDING', hours: 11, description: 'Kem tươi, màu thực phẩm và dụng cụ trang trí bánh kem, giao nội thành Hà Nội.' },
      { email: 'tram.sweets@example.com', brand: 'Trâm Sweets', type: 'INDIVIDUAL', status: 'PENDING', hours: 20, description: 'Chocolate chip, bơ lạt và khuôn cắt cookies cho người làm bánh tại nhà.' },
      { email: 'thuha.nguyen@example.com', brand: 'Hà Homemade', type: 'INDIVIDUAL', status: 'PENDING', hours: 30, description: 'Trứng muối, chà bông và khuôn bông lan cho người làm bánh tại nhà.' },
      { email: 'giabao.pham@example.com', brand: 'Bảo Bakery Cần Thơ', type: 'HOUSEHOLD', status: 'PENDING', hours: 50, description: 'Bột mì, bột bánh bao và xửng hấp cho các lò bánh nhỏ ở Cần Thơ.' },
      { email: 'loc.pastry@example.com', brand: 'Lộc Pastry', type: 'COMPANY', status: 'DECLINED', hours: 9 * 24, description: 'Bơ lá, chocolate couverture và khuôn tart cho bếp bánh khách sạn.', reason: 'Mã số thuế không khớp với tên doanh nghiệp trên giấy phép. Vui lòng kiểm tra và gửi lại.' },
      { email: 'minhkhoa.tran@example.com', brand: 'Khoa Bánh Mì Que', type: 'INDIVIDUAL', status: 'DECLINED', hours: 15 * 24, description: 'Bột mì và khay nướng bánh mì que.', reason: 'Ảnh căn cước bị loá, không đọc được số. Bạn chụp lại rõ hơn giúp nhé.' },
      { email: 'ngochan.le@example.com', brand: 'Hân Tiramisu', type: 'INDIVIDUAL', status: 'DECLINED', hours: 20 * 24, description: 'Mascarpone, gelatin và hũ đựng bánh lạnh.', reason: 'Tên thương hiệu trên đơn khác với tên trên căn cước. Bạn kiểm tra lại giúp nhé.' },
    ];
    for (let index = 0; index < applicationPlans.length; index += 1) {
      const plan = applicationPlans[index];
      // Names / addresses are borrowed from a community user; the sign-up itself has no account
      const applicant = userByEmail.get(plan.email);
      if (!applicant) continue;
      const signupEmail = plan.email.replace('@example.com', '.owner@example.com');
      const taxCode = plan.type === 'INDIVIDUAL' ? `8${String(310000000000 + index * 7777771).slice(0, 12)}` : `03${String(17000000 + index * 999331).slice(0, 8)}`;
      const created = hoursAgo(plan.hours);
      const [row] = await trx('vendor_applications')
        .insert({
          applicant_id: null,
          email: signupEmail,
          password_hash: SEED_PASSWORD_HASH,
          email_verified_at: created,
          business_type: plan.type,
          brand_name: plan.brand,
          tax_code: taxCode,
          status: plan.status,
          decline_reason: plan.reason ?? null,
          reviewed_by: plan.status === 'DECLINED' ? moderator.id : null,
          reviewed_at: plan.status === 'DECLINED' ? hoursAgo(plan.hours - 20) : null,
          created_at: created,
          updated_at: plan.status === 'PENDING' ? created : hoursAgo(plan.hours - 20),
        })
        .returning(['id']);
      const address = addressOf(applicant);
      await trx('vendor_application_contact_infos').insert({
        id: row.id,
        representative_name: applicant.displayname,
        representative_role: plan.type === 'COMPANY' ? 'Giám đốc' : 'Chủ tiệm',
        business_email: plan.email.replace('@example.com', '.shop@example.com'),
        business_phone: address.phone,
        business_address: `${address.streetAddress}, ${address.ward}, ${address.province}`,
      });
      await insertApplicationPapers(row.id, plan.type, plan.hours, index, {
        legalName: plan.type === 'COMPANY' ? `Công ty TNHH ${plan.brand}` : `Hộ kinh doanh ${applicant.displayname}`,
        description: plan.description,
      });
    }

    // ---------------------------------------------------------------------
    // 10. REPORTS waiting for the admins (and a few already handled)
    // ---------------------------------------------------------------------
    for (let index = 0; index < 14; index += 1) {
      const post = pick(postIds);
      const reporter = pick(community.filter((user) => user.id !== post.authorId));
      const handled = index % 4 === 3;
      const reportedHoursAgo = Math.max(1, post.hoursAgo * random());
      const [report] = await trx('reports')
        .insert({
          reporter_id: reporter.id,
          reason: pick(REPORT_REASONS),
          status: handled ? 'DISMISSED' : 'PENDING',
          handled_by: handled ? moderator.id : null,
          handled_at: handled ? hoursAgo(reportedHoursAgo * random()) : null,
          note: handled ? 'Bài viết không vi phạm tiêu chuẩn cộng đồng.' : null,
          created_at: hoursAgo(reportedHoursAgo),
        })
        .returning(['id']);
      await trx('post_reports').insert({ id: report.id, target_post_id: post.id });
    }

    // ---------------------------------------------------------------------
    // 11. RECENT ACTIVITY, with notifications: what the key accounts find in their inbox
    // ---------------------------------------------------------------------
    await trx('notification_events').where('occurred_at', '>=', startedAt).del();
    await trx.raw("SELECT set_config('notifications.muted', 'off', true)");
    const minhanhPosts = postIds.filter((post) => post.authorId === minhanh.id);
    const fans = pickDistinct(community, 8, (user) => user.id === minhanh.id || follows.has(`${user.id}|${minhanh.id}`));
    for (const fan of fans.slice(0, 4)) {
      await trx('user_follows').insert({ follower_id: fan.id, following_id: minhanh.id, created_at: hoursAgo(random() * 6) });
    }
    for (const [index, post] of minhanhPosts.slice(0, 3).entries()) {
      const fan = fans[4 + index];
      if (!fan) break;
      await trx('post_likes').insert({ post_id: post.id, user_id: fan.id, created_at: hoursAgo(random() * 3) }).onConflict(['post_id', 'user_id']).ignore();
      await trx('post_comments').insert({
        post_id: post.id,
        user_id: fan.id,
        content: pick(['Mới làm theo bài này xong, cả nhà khen quá trời!', 'Bạn ơi cho mình hỏi dùng bột mì số mấy vậy?', 'Đẹp quá, lưu lại liền!']),
        created_at: hoursAgo(random() * 2),
      });
    }
    // Fresh orders waiting for Hoa Sen's and Ngọc Mai's approval
    for (let i = 0; i < 4; i += 1) {
      const lines = pickLines(i % 2 === 0 ? hoasenId : ngocmaiId, false);
      await createOrder({
        buyer: pick(buyers.filter((user) => user.id !== minhanh.id)),
        lines,
        status: 'PENDING',
        decisions: allVendors(lines, 'PENDING'),
        placedHoursAgo: 0.1 + i * 0.15,
      });
    }
  });
}

/** Copies a recipe as the read-only snapshot a post shows (same as seed.ts). */
export async function createRecipeSnapshot(trx: Knex.Transaction, recipeId: string): Promise<string> {
  const result = await trx.raw(
    `INSERT INTO recipes (cover_img_id, user_id, title, description, portion, is_public, is_snapshot, created_at, updated_at)
      SELECT cover_img_id, user_id, title, description, portion, TRUE, TRUE, created_at, updated_at
      FROM recipes WHERE id = ? RETURNING id`,
    [recipeId],
  );
  const snapshotId: string = result.rows[0].id;
  const copies: Array<[table: string, columns: string]> = [
    ['recipe_ingredients', 'cover_img_id, name, amount, unit'],
    ['recipe_tools', 'cover_img_id, name, amount'],
    ['recipe_steps', 'cover_img_id, step_order, description'],
    ['recipe_notes', 'note_order, content'],
    ['recipe_tags', 'name'],
  ];
  for (const [table, columns] of copies) {
    await trx.raw(`INSERT INTO ${table} (recipe_id, ${columns}) SELECT ?, ${columns} FROM ${table} WHERE recipe_id = ?`, [
      snapshotId,
      recipeId,
    ]);
  }
  return snapshotId;
}
