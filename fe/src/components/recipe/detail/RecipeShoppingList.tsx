import { useEffect, useState } from 'react';

import ProductCard, { ProductCardSkeleton } from '@/components/ui/ProductCard';
import SectionHeading from '@/components/ui/SectionHeading';
import { getRecipeSuggestedProducts } from '@/services/recipes';
import type { RecipeSuggestedProduct } from '@/types/recipe';
import { productImageUrl } from '@/utils/shop';

const GRID_CLASSES = 'grid grid-cols-2 gap-x-5 gap-y-8 lg:grid-cols-4';

const GROUPS: Array<{ kind: RecipeSuggestedProduct['kind']; title: string }> = [
  { kind: 'INGREDIENT', title: 'Nguyên liệu' },
  { kind: 'TOOL', title: 'Dụng cụ' },
];

type LoadResult = { recipeId: string; items: RecipeSuggestedProduct[] | null };

type RecipeShoppingListProps = Readonly<{ recipeId: string }>;

// "Mua nguyên liệu & dụng cụ": sản phẩm đang bán hợp với nguyên liệu, dụng cụ của công thức.
// Không có gợi ý nào (hoặc tải lỗi) thì ẩn cả mục, vì đây là phần phụ của trang.
export default function RecipeShoppingList({ recipeId }: RecipeShoppingListProps) {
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
    <section aria-labelledby='recipe-shopping-title' className='mt-16'>
      <SectionHeading
        title={<span id='recipe-shopping-title'>Mua nguyên liệu &amp; dụng cụ</span>}
        actionHref='/products'
        actionLabel='Xem cửa hàng'
      />
      <p className='mt-3 text-body font-light text-ink-muted'>
        Gợi ý từ các tiệm trên Bakers Marketplace, dựa theo nguyên liệu và dụng cụ của công thức này.
      </p>

      {isLoading ? (
        <ul aria-hidden className={`mt-8 ${GRID_CLASSES}`}>
          {Array.from({ length: 4 }, (_, index) => (
            <li key={index}>
              <ProductCardSkeleton />
            </li>
          ))}
        </ul>
      ) : (
        GROUPS.map(({ kind, title }) => {
          const group = items.filter((item) => item.kind === kind);
          if (group.length === 0) return null;

          return (
            <div key={kind} className='mt-10'>
              <h3 className='text-h4 font-medium text-ink uppercase'>{title}</h3>
              <ul className={`mt-5 ${GRID_CLASSES}`}>
                {group.map(({ product, matchedItems }) => (
                  <li key={product.id}>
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
                        description: `Dùng cho: ${matchedItems.join(', ')}`,
                        brandName: product.brand?.name,
                      }}
                    />
                  </li>
                ))}
              </ul>
            </div>
          );
        })
      )}
    </section>
  );
}
