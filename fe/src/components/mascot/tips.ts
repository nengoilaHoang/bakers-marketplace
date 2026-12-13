import type { MessageKeys, NestedKeyOf } from 'next-intl';

import type { Messages } from '@/i18n/messages';

import type { MascotPrefs } from './prefs';

// Mẹo Kiến nói theo trang. Chỉ nhắc tới thứ đang có trên trang đó; ≤ 12 từ, không emoji.
// Câu nằm ở messages/{vi,en}/mascot.json (mascot.tips.*); ở đây chỉ giữ key để dịch lúc hiện.
// Key có "/" ở cuối khớp mọi trang con; key khác chỉ khớp đúng đường dẫn. '*' dùng khi hết mẹo riêng.
type TipMessages = Messages['mascot']['tips'];
export type TipKey = MessageKeys<TipMessages, NestedKeyOf<TipMessages>>;

export const TIPS: Record<string, readonly TipKey[]> = {
  '/': ['home.create', 'home.save', 'home.tag'],
  '/recipes': ['recipes.byIngredient', 'recipes.save', 'recipes.open'],
  '/recipes/': ['recipeDetail.stepByStep', 'recipeDetail.checkIngredients', 'recipeDetail.shop', 'recipeDetail.review'],
  '/recipes/search': ['recipeSearch.pickItems', 'recipeSearch.closeMatch', 'recipeSearch.byName'],
  '/recipes/new': [],
  '/recipes/[id]/edit': [],
  '/products': ['products.open', 'products.loadMore', 'products.oneCart'],
  '/products/': ['productDetail.storefront', 'productDetail.reviews', 'productDetail.addToCart'],
  '/cart': ['cart.checkQuantity', 'cart.savedOnDevice', 'cart.outOfStock'],
  '/orders': ['orders.open', 'orders.rate', 'orders.awaiting'],
  '/pre-orders': ['preOrders.open'],
  '/pre-orders/': ['preOrderDetail.skip'],
  '/spending': ['spending.buyAgain'],
  '/posts/new': [],
  '/posts/[id]/edit': [],
  '/posts/': ['postDetail.save'],
  '/notifications': ['notifications.settings'],
  '*': ['general.sift', 'general.eggs', 'general.preheat', 'general.butter', 'general.weigh'],
};

function routeKey(pathname: string): string | null {
  let best: string | null = null;
  for (const key of Object.keys(TIPS)) {
    if (key === '*') continue;
    const match = key.endsWith('/') && key !== '/' ? pathname.startsWith(key) : pathname === key;
    if (match && (best === null || key.length > best.length)) best = key;
  }
  return best;
}

const MAX_PER_DAY = 3;

// Chọn một mẹo cho trang: ưu tiên mẹo của trang, hết thì mẹo chung; không lặp mẹo đã xem;
// tối đa 3 mẹo mỗi ngày. Trả về key mẹo (dịch bằng mascot.tips) và prefs mới để lưu lại.
export function pickTip(pathname: string, prefs: MascotPrefs, today: string): { tip: TipKey | null; next: MascotPrefs } {
  const sameDay = prefs.tipsDay === today;
  const shownToday = sameDay ? prefs.tipsToday : 0;
  if (shownToday >= MAX_PER_DAY) return { tip: null, next: prefs };

  const key = routeKey(pathname);
  const pool = [...(key ? TIPS[key] : []), ...TIPS['*']];
  const tip = pool.find((t) => !prefs.tipsSeen.includes(t)) ?? null;
  if (!tip) return { tip: null, next: prefs };

  return {
    tip,
    next: { ...prefs, tipsSeen: [...prefs.tipsSeen, tip], tipsDay: today, tipsToday: shownToday + 1 },
  };
}
