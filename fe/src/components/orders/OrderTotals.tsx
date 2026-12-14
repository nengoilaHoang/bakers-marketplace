import { useTranslations } from 'next-intl';

import { cn } from '@/lib/cn';
import { useFormat } from '@/utils/format';

type OrderTotalsProps = Readonly<{
  subtotal: number;
  deliveryFee: number;
  totalAmount: number;
  currency: string;
  // card: thẻ trắng đứng riêng (mặc định). plain: không khung, nằm trong một thẻ khác.
  surface?: 'card' | 'plain';
  className?: string;
}>;

// Hộp tổng tiền (giỏ hàng, đặt hàng, chi tiết đơn). Phí giao hàng chưa tính nên hiện 0 kèm ghi chú.
export default function OrderTotals({
  subtotal,
  deliveryFee,
  totalAmount,
  currency,
  surface = 'card',
  className,
}: OrderTotalsProps) {
  const t = useTranslations('shop.orderTotals');
  const { formatMoney } = useFormat();
  return (
    <dl
      className={cn(
        'flex flex-col gap-2.5 text-body-sm',
        surface === 'card' && 'rounded-card bg-card px-6 py-5 shadow-rest',
        className,
      )}
    >
      <div className='flex justify-between gap-4'>
        <dt className='text-ink-muted'>{t('subtotal')}</dt>
        <dd className='text-ink'>{formatMoney(subtotal, currency)}</dd>
      </div>
      <div className='flex justify-between gap-4'>
        <dt className='text-ink-muted'>{t('deliveryFee')}</dt>
        <dd className='text-ink'>{deliveryFee > 0 ? formatMoney(deliveryFee, currency) : t('notCalculated')}</dd>
      </div>
      <div className='mt-1 flex items-baseline justify-between gap-4 border-t border-dashed border-border-soft pt-3.5'>
        <dt className='font-semibold text-ink'>{t('total')}</dt>
        <dd className='text-h4 font-bold text-primary-strong tabular-nums'>{formatMoney(totalAmount, currency)}</dd>
      </div>
    </dl>
  );
}
