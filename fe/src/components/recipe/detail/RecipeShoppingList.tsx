import { useTranslations } from 'next-intl';
import { useEffect, useState } from 'react';

import Mascot from '@/components/mascot/Mascot';
import { ShoppingCart } from '@/components/recipe/mascot/holdings';
import ProductCard, { ProductCardSkeleton } from '@/components/ui/ProductCard';
import SectionHeading from '@/components/ui/SectionHeading';
import { getRecipeSuggestedProducts } from '@/services/recipes';
import type { RecipeSuggestedProduct } from '@/types/recipe';
import { productImageUrl } from '@/utils/shop';

const GRID_CLASSES = 'grid grid-cols-2 gap-x-4 gap-y-6 sm:gap-x-5 lg:grid-cols-4';

const GROUPS: Array<{ kind: RecipeSuggestedProduct['kind']; titleKey: 'ingredients' | 'tools' }> = [
  { kind: 'INGREDIENT', titleKey: 'ingredients' },
  { kind: 'TOOL', titleKey: 'tools' },
];

type LoadResult = { recipeId: string; items: RecipeSuggestedProduct[] | null };

type RecipeShoppingListProps = Readonly<{ recipeId: string }>;

// "Mua nguyên liệu & dụng cụ": sản phẩm đang bán hợp với nguyên liệu, dụng cụ của công thức.
// Không có gợi ý nào (hoặc tải lỗi) thì ẩn cả mục, vì đây là phần phụ của trang.
export default function RecipeShoppingList({ recipeId }: RecipeShoppingListProps) {
  const t = useTranslations('community.recipeDetail.shopping');
  const [result, setResult] = useState<LoadResult | null>(null);

  useEffect(() => {
    const controller = new AbortController();

    getRecipeSuggestedProducts(recipeId, { signal: controller.signal })
      .then((items) => {
        if (!controller.signal.aborted) setResult({ recipeId, items });
      })
      .catch(() => {
        if (!controller.signal.aborted) setResult({ recipeId, items: null });
      });

    return () => controller.abort('cleanup');
  }, [recipeId]);

  const isLoading = result?.recipeId !== recipeId;
  const items = isLoading ? [] : (result.items ?? []);

  if (!isLoading && items.length === 0) return null;

  return (
    <section
      aria-labelledby='recipe-shopping-title'
      className='mt-16 rounded-card bg-highlight-soft/70 px-4 pt-6 pb-8 sm:px-8 sm:pt-8 lg:px-10 lg:pb-10'
    >
      <div className='flex items-end gap-3 sm:gap-5'>
        {/* Kiến đẩy xe đi chợ (trang trí) */}
        <div aria-hidden className='-mb-2 shrink-0 pr-6 sm:pr-10'>
          <Mascot holding={<ShoppingCart />} expression='happy' size={112} className='h-auto w-18 sm:w-26' />
        </div>
        <div className='min-w-0 flex-1'>
          <SectionHeading
            title={<span id='recipe-shopping-title'>{t('title')}</span>}
            actionHref='/products'
            actionLabel={t('browse')}
          />
          <p className='mt-2 text-body text-ink-muted'>
            {t('description')}
          </p>
        </div>
      </div>

      {isLoading ? (
        <ul aria-hidden className={`mt-8 ${GRID_CLASSES}`}>
          {Array.from({ length: 4 }, (_, index) => (
            <li key={index}>
              <ProductCardSkeleton />
            </li>
          ))}
        </ul>
      ) : (
        GROUPS.map(({ kind, titleKey }) => {
          const group = items.filter((item) => item.kind === kind);
          if (group.length === 0) return null;

          const byItem = new Map<string, RecipeSuggestedProduct[]>();
          for (const entry of group) {
            const primaryItem = entry.matchedItems[0] ?? t(titleKey);
            const list = byItem.get(primaryItem);
            if (list) {
              list.push(entry);
            } else {
              byItem.set(primaryItem, [entry]);
            }
          }

          return (
            <div key={kind} className='mt-8'>
              <h3 className='font-heading text-h4 font-semibold text-ink'>{t(titleKey)}</h3>
              <div className='mt-5 flex flex-col gap-6'>
                {Array.from(byItem.entries()).map(([itemName, itemProducts]) => (
                  <div key={itemName}>
                    <h4 className='text-body font-semibold text-ink'>
                      {itemName}
                    </h4>
                    <ul className='mt-3 flex gap-4 overflow-x-auto pb-2 sm:gap-5'>
                      {itemProducts.map(({ product, matchedItems }) => (
                        <li
                          key={`${itemName}-${product.id}`}
                          className='w-44 shrink-0 sm:w-56'
                        >
                          <ProductCard
                            className='h-full'
                            product={{
                              title: product.title,
                              href: `/products/${product.slug}`,
                              imageUrl: productImageUrl(product),
                              unitPrice: product.unitPrice,
                              currency: product.currency,
                              unit: product.unit,
                              stock: product.stock?.stock ?? null,
                              description: t('usedFor', {
                                items: matchedItems.join(', '),
                              }),
                              brandName: product.brand?.name,
                            }}
                          />
                        </li>
                      ))}
                    </ul>
                  </div>
                ))}
              </div>
            </div>
          );
        })
      )}
    </section>
  );
}
