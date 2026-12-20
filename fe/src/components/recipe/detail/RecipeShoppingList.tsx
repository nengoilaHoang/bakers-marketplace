import { useTranslations } from 'next-intl';
import { useEffect, useMemo, useState } from 'react';

import Mascot from '@/components/mascot/Mascot';
import { ShoppingCart } from '@/components/recipe/mascot/holdings';
import Icon from '@/components/ui/Icon';
import ProductCard, { ProductCardSkeleton } from '@/components/ui/ProductCard';
import SectionHeading from '@/components/ui/SectionHeading';
import { cn } from '@/lib/cn';
import { getRecipeSuggestedProducts } from '@/services/recipes';
import type { RecipeSuggestedProduct } from '@/types/recipe';
import { productImageUrl } from '@/utils/shop';

const GRID_CLASSES =
  'grid grid-cols-2 gap-x-4 gap-y-6 sm:grid-cols-3 sm:gap-x-5 lg:grid-cols-4';

// Lưới chỉ hiện tối đa chừng này thẻ (2 hàng trên máy tính), còn lại gập sau nút "Xem thêm".
const OVERVIEW_LIMIT = 8;

type Kind = RecipeSuggestedProduct['kind'];

const KINDS: Array<{ kind: Kind; titleKey: 'ingredients' | 'tools' }> = [
  { kind: 'INGREDIENT', titleKey: 'ingredients' },
  { kind: 'TOOL', titleKey: 'tools' },
];

type ItemGroup = { name: string; entries: RecipeSuggestedProduct[] };

type LoadResult = { recipeId: string; items: RecipeSuggestedProduct[] | null };

type RecipeShoppingListProps = Readonly<{ recipeId: string }>;

// Gom sản phẩm theo nguyên liệu/dụng cụ khớp nhất, giữ thứ tự xuất hiện.
function groupByItem(
  entries: RecipeSuggestedProduct[],
  fallbackName: string,
): ItemGroup[] {
  const byItem = new Map<string, RecipeSuggestedProduct[]>();
  for (const entry of entries) {
    const name = entry.matchedItems[0] ?? fallbackName;
    const list = byItem.get(name);
    if (list) list.push(entry);
    else byItem.set(name, [entry]);
  }
  return Array.from(byItem, ([name, list]) => ({ name, entries: list }));
}

// Sản phẩm đại diện cho một nguyên liệu: ưu tiên món còn hàng.
function pickTop(group: ItemGroup): RecipeSuggestedProduct {
  return (
    group.entries.find((entry) => (entry.product.stock?.stock ?? 0) > 0) ??
    group.entries[0]
  );
}

function FilterButton({
  active,
  onClick,
  children,
  count,
}: Readonly<{
  active: boolean;
  onClick: () => void;
  children: React.ReactNode;
  count?: number;
}>) {
  return (
    <button
      type='button'
      aria-pressed={active}
      onClick={onClick}
      className={cn(
        'text-body-sm focus-visible:ring-accent inline-flex shrink-0 items-center gap-1.5 rounded-full border px-4 py-1.5 whitespace-nowrap transition-colors outline-none focus-visible:ring-2',
        active
          ? 'border-secondary bg-secondary text-on-secondary font-medium'
          : 'border-border-soft bg-page text-ink-muted hover:border-accent hover:text-ink',
      )}
    >
      {children}
      {count !== undefined && (
        <span
          className={cn(
            'text-caption',
            active ? 'text-on-secondary' : 'text-ink-subtle',
          )}
        >
          {count}
        </span>
      )}
    </button>
  );
}

// "Mua nguyên liệu & dụng cụ": sản phẩm đang bán hợp với nguyên liệu, dụng cụ của công thức.
// Gọn trong một khung: chọn loại (nguyên liệu / dụng cụ) → chọn từng món hoặc "Tất cả"
// (mỗi món một sản phẩm tiêu biểu) → một lưới thẻ duy nhất, thay vì mỗi món một hàng.
// Không có gợi ý nào (hoặc tải lỗi) thì ẩn cả mục, vì đây là phần phụ của trang.
export default function RecipeShoppingList({
  recipeId,
}: RecipeShoppingListProps) {
  const t = useTranslations('community.recipeDetail.shopping');
  const [result, setResult] = useState<LoadResult | null>(null);
  const [kindChoice, setKindChoice] = useState<Kind | null>(null);
  // null = "Tất cả"
  const [selectedItem, setSelectedItem] = useState<string | null>(null);
  const [expanded, setExpanded] = useState(false);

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
  const items = useMemo(
    () => (isLoading ? [] : (result?.items ?? [])),
    [isLoading, result],
  );

  const groupsByKind = useMemo(() => {
    const map = new Map<Kind, ItemGroup[]>();
    for (const { kind, titleKey } of KINDS) {
      const groups = groupByItem(
        items.filter((item) => item.kind === kind),
        t(titleKey),
      );
      if (groups.length > 0) map.set(kind, groups);
    }
    return map;
  }, [items, t]);

  if (!isLoading && items.length === 0) return null;

  const availableKinds = KINDS.filter(({ kind }) => groupsByKind.has(kind));
  const kind =
    kindChoice && groupsByKind.has(kindChoice)
      ? kindChoice
      : availableKinds[0]?.kind;
  const groups = (kind && groupsByKind.get(kind)) || [];
  const activeGroup =
    groups.find((group) => group.name === selectedItem) ?? null;

  const chooseKind = (next: Kind) => {
    setKindChoice(next);
    setSelectedItem(null);
    setExpanded(false);
  };

  const chooseItem = (name: string | null) => {
    setSelectedItem(name);
    setExpanded(false);
  };

  // "Tất cả": mỗi món một thẻ tiêu biểu; chọn một món: mọi lựa chọn của món đó.
  const cards = activeGroup
    ? activeGroup.entries.map((entry) => ({ entry, group: activeGroup }))
    : groups.map((group) => ({ entry: pickTop(group), group }));
  const hiddenCount = expanded ? 0 : Math.max(0, cards.length - OVERVIEW_LIMIT);
  const visibleCards = hiddenCount > 0 ? cards.slice(0, OVERVIEW_LIMIT) : cards;

  return (
    <section
      aria-labelledby='recipe-shopping-title'
      className='rounded-card bg-highlight-soft/70 mt-16 px-4 pt-6 pb-8 sm:px-8 sm:pt-8 lg:px-10 lg:pb-10'
    >
      {/* Điện thoại: tiêu đề trải hết dòng, Kiến xuống cạnh lời mô tả (khối chữ dùng max-sm:contents
          để tiêu đề và mô tả thành hai ô lưới riêng). Từ sm: Kiến bên trái như cũ. */}
      <div className='grid grid-cols-[minmax(0,1fr)_auto] items-end gap-x-3 gap-y-1 sm:flex sm:gap-5'>
        {/* Kiến đẩy xe đi chợ (trang trí) */}
        <div aria-hidden className='-mb-2 shrink-0 max-sm:col-start-2 max-sm:row-start-2 sm:pr-10'>
          <Mascot
            holding={<ShoppingCart />}
            expression='happy'
            size={112}
            className='h-auto w-18 sm:w-26'
          />
        </div>
        <div className='min-w-0 flex-1 max-sm:contents'>
          <SectionHeading
            title={<span id='recipe-shopping-title'>{t('title')}</span>}
            actionHref='/products'
            actionLabel={t('browse')}
            className='max-sm:col-span-2'
          />
          <p className='text-body text-ink-muted mt-2 max-sm:col-start-1 max-sm:row-start-2 max-sm:self-center'>{t('description')}</p>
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
        <>
          {/* Bộ lọc: loại (khi có cả hai) + từng món */}
          <div className='border-border-soft mt-8 flex flex-col gap-4 border-b pb-5'>
            {availableKinds.length > 1 && (
              <div
                role='group'
                aria-label={t('kindLabel')}
                className='bg-surface-soft/60 inline-flex w-fit rounded-full p-1'
              >
                {availableKinds.map(({ kind: option, titleKey }) => {
                  const active = option === kind;
                  return (
                    <button
                      key={option}
                      type='button'
                      aria-pressed={active}
                      onClick={() => chooseKind(option)}
                      className={cn(
                        'text-body-sm focus-visible:ring-accent inline-flex h-9 items-center gap-2 rounded-full px-4 font-medium transition-colors outline-none focus-visible:ring-2',
                        active
                          ? 'bg-card text-primary-deep shadow-rest'
                          : 'text-ink-muted hover:text-ink',
                      )}
                    >
                      {t(titleKey)}
                      <span className='text-caption text-ink-subtle'>
                        {groupsByKind.get(option)?.length}
                      </span>
                    </button>
                  );
                })}
              </div>
            )}

            <div
              role='group'
              aria-label={t('itemFilterLabel')}
              className='-mx-4 flex [scrollbar-width:none] gap-2 overflow-x-auto px-4 pb-1 sm:mx-0 sm:flex-wrap sm:overflow-visible sm:px-0 sm:pb-0'
            >
              <FilterButton
                active={activeGroup === null}
                onClick={() => chooseItem(null)}
              >
                {t('all')}
              </FilterButton>
              {groups.map((group) => (
                <FilterButton
                  key={group.name}
                  active={activeGroup?.name === group.name}
                  onClick={() => chooseItem(group.name)}
                  count={group.entries.length}
                >
                  {group.name}
                </FilterButton>
              ))}
            </div>
          </div>

          <p className='text-body-sm text-ink-muted mt-5' aria-live='polite'>
            {activeGroup
              ? t('optionsFor', {
                  count: activeGroup.entries.length,
                  item: activeGroup.name,
                })
              : t('overviewHint')}
          </p>

          <ul className={`mt-4 ${GRID_CLASSES}`}>
            {visibleCards.map(({ entry: { product, matchedItems }, group }) => {
              const otherCount = group.entries.length - 1;
              return (
                <li
                  key={`${group.name}-${product.id}`}
                  className='flex flex-col gap-2'
                >
                  <ProductCard
                    className='flex-1'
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
                  {/* Dòng "+N lựa chọn" luôn giữ chỗ để các thẻ trong hàng cao bằng nhau */}
                  {!activeGroup && (
                    <div className='h-5'>
                      {otherCount > 0 && (
                        <button
                          type='button'
                          onClick={() => chooseItem(group.name)}
                          className='text-caption text-primary-deep focus-visible:ring-accent inline-flex w-fit items-center gap-1 rounded-full font-medium outline-none hover:underline focus-visible:ring-2'
                        >
                          {t('moreOptions', { count: otherCount })}
                          <Icon name='chevron-right' className='size-3.5' />
                        </button>
                      )}
                    </div>
                  )}
                </li>
              );
            })}
          </ul>

          {(hiddenCount > 0 || (expanded && cards.length > OVERVIEW_LIMIT)) && (
            <div className='mt-6 flex justify-center'>
              <button
                type='button'
                onClick={() => setExpanded((value) => !value)}
                className='border-border-soft bg-page text-body-sm text-ink hover:border-accent focus-visible:ring-accent inline-flex items-center gap-1.5 rounded-full border px-5 py-2 font-medium transition-colors outline-none focus-visible:ring-2'
              >
                {hiddenCount > 0
                  ? t('showMore', { count: hiddenCount })
                  : t('showLess')}
                <Icon
                  name={hiddenCount > 0 ? 'chevron-down' : 'chevron-up'}
                  className='size-4'
                />
              </button>
            </div>
          )}
        </>
      )}
    </section>
  );
}
