import { useTranslations } from 'next-intl';
import { useEffect, useState } from 'react';

import { useCart } from '@/hooks/useCart';
import { cn } from '@/lib/cn';

import Icon from './Icon';
import { IconLink } from './IconButton';

// Sự kiện báo "vừa thêm vào giỏ" (trang sản phẩm phát ra): số trên giỏ nảy một nhịp.
// Không ai phát thì icon giữ nguyên như cũ.
export const CART_BUMP_EVENT = 'bakers:cart-bump';

export function bumpCartLink() {
  window.dispatchEvent(new Event(CART_BUMP_EVENT));
}

// Icon giỏ hàng trên header, kèm số món đang có trong giỏ.
export default function CartLink() {
  const t = useTranslations('shop.cartLink');
  const { count } = useCart();
  const label = count > 0 ? t('withCount', { count }) : t('label');
  // Tăng mỗi lần có sự kiện: đổi key để chạy lại hiệu ứng nảy.
  const [bump, setBump] = useState(0);

  useEffect(() => {
    const onBump = () => setBump((value) => value + 1);
    window.addEventListener(CART_BUMP_EVENT, onBump);
    return () => window.removeEventListener(CART_BUMP_EVENT, onBump);
  }, []);

  return (
    <IconLink href='/cart' label={label} variant='ghost' className='relative'>
      <Icon name='cart' className={cn('size-6.5', bump > 0 && 'animate-cart-wiggle')} key={`icon-${bump}`} />
      {count > 0 && (
        <span
          key={bump}
          aria-hidden
          className={cn(
            'absolute -top-0.5 -right-0.5 grid h-4.5 min-w-4.5 place-items-center rounded-full bg-accent px-1 text-micro font-semibold text-on-accent',
            bump > 0 && 'animate-cart-pop',
          )}
        >
          {count > 99 ? '99+' : count}
        </span>
      )}
    </IconLink>
  );
}
