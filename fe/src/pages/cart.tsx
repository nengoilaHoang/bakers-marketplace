import Link from 'next/link';
import { useTranslations } from 'next-intl';
import { useEffect, useState } from 'react';

import AppLayout from '@/components/layout/AppLayout';
import { KIEN_BASKET, ShopEmpty } from '@/components/orders/kienShop';
import OrderTotals from '@/components/orders/OrderTotals';
import Alert from '@/components/ui/Alert';
import Badge from '@/components/ui/Badge';
import Button, { ButtonLink } from '@/components/ui/Button';
import Checkbox from '@/components/ui/Checkbox';
import Container from '@/components/ui/Container';
import CoverImage from '@/components/ui/CoverImage';
import Icon from '@/components/ui/Icon';
import IconButton from '@/components/ui/IconButton';
import Input from '@/components/ui/Input';
import PageTitle from '@/components/ui/PageTitle';
import QuantityStepper from '@/components/ui/QuantityStepper';
import {
  getCartItems,
  groupByBrand,
  removeFromCart,
  setCartSelection,
  updateCartItem,
  useCart,
  type CartItem,
} from '@/hooks/useCart';
import { ApiError } from '@/lib/api';
import { cn } from '@/lib/cn';
import { getProductById } from '@/services/products';
import { useFormat } from '@/utils/format';
import { toCartItem } from '@/utils/shop';

// Các món còn hàng (chọn được) trong một danh sách.
const selectable = (items: CartItem[]) => items.filter((item) => item.stock > 0);
const allSelected = (items: CartItem[]) =>
  selectable(items).length > 0 && selectable(items).every((item) => item.selected);
const ids = (items: CartItem[]) => items.map((item) => item.productId);

function CartItemRow({ item }: { item: CartItem }) {
  const t = useTranslations('shop.cart');
  const { formatMoney } = useFormat();
  const isSoldOut = item.stock <= 0;

  return (
    <li className='flex gap-3 py-5 sm:gap-4'>
      <div className='pt-7 sm:pt-9'>
        <Checkbox
          aria-label={t('item.select', { title: item.title })}
          checked={item.selected}
          disabled={isSoldOut}
          onChange={(event) => setCartSelection([item.productId], event.target.checked)}
        />
      </div>
      <CoverImage
        src={item.imageUrl}
        alt={t('item.imageAlt', { title: item.title })}
        sizes='96px'
        iconSize='sm'
        className={cn('size-18 shrink-0 rounded-box sm:size-24', isSoldOut && 'opacity-60')}
      />
      <div className='flex min-w-0 flex-1 flex-col gap-3'>
        <div className='flex items-start justify-between gap-3'>
          <div className='min-w-0'>
            <Link
              href={`/products/${item.slug}`}
              className='line-clamp-2 font-medium text-ink outline-none hover:underline focus-visible:underline'
            >
              {item.title}
            </Link>
            <p className='mt-0.5 text-body-sm text-ink-muted'>
              {formatMoney(item.unitPrice, item.currency)} / {item.unit}
            </p>
          </div>
          <IconButton
            label={t('item.remove', { title: item.title })}
            variant='ghost'
            size='sm'
            onClick={() => removeFromCart([item.productId])}
          >
            <Icon name='trash' className='size-4' />
          </IconButton>
        </div>

        {isSoldOut ? (
          <span>
            <Badge casing='sentence' tone='neutral'>{t('item.soldOut')}</Badge>
          </span>
        ) : (
          <div className='flex flex-wrap items-center justify-between gap-3'>
            <QuantityStepper
              size='sm'
              label={item.title}
              value={item.quantity}
              max={item.stock}
              onChange={(quantity) => updateCartItem(item.productId, { quantity })}
            />
            <p className='font-bold text-primary-strong'>
              {formatMoney(item.unitPrice * item.quantity, item.currency)}
            </p>
          </div>
        )}

        {!isSoldOut && (
          <Input
            size='sm'
            aria-label={t('item.noteFor', { title: item.title })}
            placeholder={t('item.notePlaceholder')}
            maxLength={500}
            value={item.note ?? ''}
            onChange={(event) => updateCartItem(item.productId, { note: event.target.value })}
          />
        )}
      </div>
    </li>
  );
}

export default function CartPage() {
  const t = useTranslations('shop.cart');
  const { formatMoney } = useFormat();
  const { items, selectedItems, selectedSubtotal } = useCart();
  const [removedTitles, setRemovedTitles] = useState<string[]>([]);
  const [isRefreshing, setIsRefreshing] = useState(true);

  // Mở trang giỏ: tải lại giá, tồn kho, tiệm từ API; sản phẩm đã bị xoá thì bỏ khỏi giỏ.
  useEffect(() => {
    let isActive = true;
    // Đọc thẳng từ localStorage: lúc hydrate, `items` của lần render đầu vẫn là giỏ rỗng.
    const snapshot = getCartItems();

    void Promise.all(
      snapshot.map((item) =>
        getProductById(item.productId)
          .then(({ data }) => ({ item, product: data }))
          .catch((error) => ({
            item,
            product: null,
            missing: error instanceof ApiError && error.status === 404,
          })),
      ),
    ).then((results) => {
      if (!isActive) return;

      const missing = results.filter((result) => 'missing' in result && result.missing);
      for (const { item, product } of results) {
        if (product) {
          const { quantity, ...fresh } = toCartItem(product, item.quantity);
          // Hết hàng thì bỏ chọn để không lọt vào đơn
          updateCartItem(item.productId, {
            ...fresh,
            quantity,
            ...(fresh.stock <= 0 ? { selected: false } : {}),
          });
        }
      }
      removeFromCart(missing.map(({ item }) => item.productId));
      setRemovedTitles(missing.map(({ item }) => item.title));
      setIsRefreshing(false);
    });

    return () => {
      isActive = false;
    };
  }, []);

  const groups = groupByBrand(items);
  const selectedCount = selectedItems.length;
  const currency = selectedItems[0]?.currency ?? items[0]?.currency ?? 'VND';

  return (
    <>
      <PageTitle title={t('title')} />

      <Container size='content' className='pt-10 pb-20 sm:pt-14'>
        <h1 className='font-heading text-h1 font-semibold text-primary-deep'>{t('title')}</h1>

        {removedTitles.length > 0 && (
          <Alert tone='warning' className='mt-6'>
            {t('removed', { titles: removedTitles.join(', ') })}
          </Alert>
        )}

        {items.length === 0 ? (
          <ShopEmpty
            className='mt-8'
            title={t('empty.title')}
            description={t('empty.description')}
            kien={{ holding: KIEN_BASKET, expression: 'surprised', reaction: 'tilt' }}
            action={<ButtonLink href='/products'>{t('empty.action')}</ButtonLink>}
          />
        ) : (
          <div className='mt-8 grid items-start gap-5 lg:grid-cols-3 lg:gap-8'>
            <div className='flex flex-col gap-5 lg:col-span-2'>
              <div className='flex flex-wrap items-center justify-between gap-3 rounded-card bg-card px-5 py-3 shadow-rest sm:px-6'>
                <Checkbox
                  label={t('selectAll', { count: selectable(items).length })}
                  checked={allSelected(items)}
                  disabled={selectable(items).length === 0}
                  onChange={(event) => setCartSelection(ids(items), event.target.checked)}
                />
                {selectedCount > 0 && (
                  <Button variant='ghost' size='sm' onClick={() => removeFromCart(ids(selectedItems))}>
                    <Icon name='trash' className='size-4' />
                    {t('removeSelected', { count: selectedCount })}
                  </Button>
                )}
              </div>

              {groups.map((group) => (
                <section
                  key={group.brandId ?? 'unknown'}
                  aria-label={group.brandName ?? t('otherShop')}
                  className='rounded-card bg-card px-5 shadow-rest sm:px-6'
                >
                  <div className='flex items-center gap-3 border-b border-line py-4'>
                    <Checkbox
                      aria-label={
                        group.brandName
                          ? t('selectShop', { shop: group.brandName })
                          : t('selectThisShop')
                      }
                      checked={allSelected(group.items)}
                      disabled={selectable(group.items).length === 0}
                      onChange={(event) => setCartSelection(ids(group.items), event.target.checked)}
                    />
                    <span className='grid size-8 place-items-center rounded-full bg-highlight-soft text-primary-deep'>
                      <Icon name='store' className='size-4' />
                    </span>
                    <h2 className='font-semibold text-ink'>{group.brandName ?? t('otherShop')}</h2>
                  </div>
                  <ul className='flex flex-col divide-y divide-line'>
                    {group.items.map((item) => (
                      <CartItemRow key={item.productId} item={item} />
                    ))}
                  </ul>
                </section>
              ))}
            </div>

            {/* Điện thoại: các mục bên dưới nằm thẳng trong lưới (contents) để thanh "Đặt hàng" dính đáy màn hình
                suốt lúc cuộn danh sách. Desktop: cả cột tóm tắt dính bên phải. */}
            <div className='contents lg:sticky lg:top-28 lg:flex lg:flex-col lg:gap-4'>
              <OrderTotals
                subtotal={selectedSubtotal}
                deliveryFee={0}
                totalAmount={selectedSubtotal}
                currency={currency}
              />

              {/* Chừa góc phải cho Kiến trên điện thoại để không đè nút */}
              <div data-sticky-bar='' className='sticky bottom-3 z-10 mr-24 flex flex-col gap-1.5 rounded-card bg-card px-4 py-3 shadow-lift sm:mr-28 lg:static lg:mr-0 lg:bg-transparent lg:p-0 lg:shadow-none'>
                <p aria-hidden className='flex items-baseline justify-between gap-3 text-body-sm text-ink-muted lg:hidden'>
                  <span>{t('total')}</span>
                  <span className='text-lead font-bold text-primary-strong'>{formatMoney(selectedSubtotal, currency)}</span>
                </p>
                {selectedCount === 0 || isRefreshing ? (
                  <Button size='lg' block disabled>
                    {isRefreshing ? t('refreshing') : t('selectToOrder')}
                  </Button>
                ) : (
                  <ButtonLink href='/checkout' size='lg' block>
                    {t('placeOrder', { count: selectedCount })}
                  </ButtonLink>
                )}
              </div>

              <ButtonLink href='/products' variant='ghost' className='justify-self-start lg:self-center'>
                <Icon name='chevron-left' className='size-4' />
                {t('continueShopping')}
              </ButtonLink>
            </div>
          </div>
        )}
      </Container>
    </>
  );
}

CartPage.getLayout = function getLayout(page: React.ReactElement) {
  return <AppLayout>{page}</AppLayout>;
};
