import Link from 'next/link';
import { useTranslations } from 'next-intl';

import { cn } from '@/lib/cn';

import { useFormat } from '@/utils/format';

import Badge from './Badge';
import CoverImage from './CoverImage';

export type ProductCardData = {
  title: string;
  href: string;
  imageUrl: string | null;
  unitPrice: number;
  currency: string;
  unit: string;
  // null: sản phẩm chưa từng được nhập kho, coi như hết hàng.
  stock: number | null;
  description?: string | null;
  // Tên tiệm bán, hiện dòng nhỏ phía trên tên sản phẩm.
  brandName?: string;
};

type ProductCardProps = Readonly<{
  product: ProductCardData;
  className?: string;
}>;

// Thẻ sản phẩm (khu người dùng, hướng B): thẻ trắng bo `card`, ảnh vuông, tên tiệm dòng nhỏ,
// tên 2 dòng, giá đậm plum / đơn vị; một nhãn "Hết hàng" khi đúng là hết.
export default function ProductCard({ product, className }: ProductCardProps) {
  const t = useTranslations('shop.productCard');
  const { formatMoney } = useFormat();
  const isSoldOut = !product.stock;

  return (
    <article
      className={cn(
        'group relative flex flex-col overflow-hidden rounded-card bg-card shadow-rest transition duration-200 ease-out focus-within:shadow-lift hover:-translate-y-0.5 hover:shadow-lift motion-reduce:transition-none motion-reduce:hover:translate-y-0',
        className,
      )}
    >
      <div className='relative overflow-hidden'>
        <CoverImage
          src={product.imageUrl}
          alt={t('imageAlt', { title: product.title })}
          sizes='(min-width: 1024px) 25vw, (min-width: 640px) 33vw, 50vw'
          className={cn(
            'aspect-square w-full transition-transform duration-500 ease-out group-hover:scale-105 motion-reduce:transition-none motion-reduce:group-hover:scale-100',
            isSoldOut && 'opacity-70',
          )}
        />
        {isSoldOut && (
          <Badge casing='sentence' tone='neutral' className='absolute top-3 left-3 shadow-rest'>
            {t('soldOut')}
          </Badge>
        )}
      </div>

      <div className='flex flex-1 flex-col gap-1 px-3.5 pt-3 pb-4 sm:px-4'>
        {product.brandName && (
          <p className='truncate text-meta font-medium text-ink-muted'>{product.brandName}</p>
        )}
        <h3 className='line-clamp-2 text-body-sm font-semibold text-ink sm:text-body'>
          <Link
            href={product.href}
            className='outline-none after:absolute after:inset-0 after:rounded-card focus-visible:after:ring-2 focus-visible:after:ring-accent'
          >
            {product.title}
          </Link>
        </h3>
        {product.description && (
          <p className='hidden text-caption text-ink-muted sm:line-clamp-2'>{product.description}</p>
        )}
        <p className='mt-auto flex flex-wrap items-baseline gap-x-1 pt-2'>
          <span className='text-lead font-bold text-primary-strong'>
            {formatMoney(product.unitPrice, product.currency)}
          </span>
          <span className='text-meta text-ink-muted'>/ {product.unit}</span>
        </p>
      </div>
    </article>
  );
}

// Khung giữ chỗ khi đang tải, cùng hình khối với thẻ thật.
export function ProductCardSkeleton() {
  return (
    <div aria-hidden className='flex flex-col overflow-hidden rounded-card bg-card shadow-rest'>
      <div className='aspect-square w-full animate-pulse bg-media' />
      <div className='flex flex-col gap-2 px-4 pt-3 pb-4'>
        <div className='h-3 w-1/3 animate-pulse rounded-full bg-surface-soft' />
        <div className='h-5 w-3/4 animate-pulse rounded-full bg-surface-soft' />
        <div className='mt-2 h-5 w-1/2 animate-pulse rounded-full bg-surface-soft' />
      </div>
    </div>
  );
}
