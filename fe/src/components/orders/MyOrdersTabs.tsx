import { useTranslations } from 'next-intl';

import PillTabs from '@/components/ui/PillTabs';
import useAuth from '@/hooks/user/useAuthContext';

type MyOrdersTabsProps = Readonly<{
  active: 'single' | 'recurring';
  className?: string;
}>;

// Chỉ Baker mới đặt định kỳ: tách "Đơn hàng của tôi" thành đơn mua lẻ và đặt định kỳ.
export default function MyOrdersTabs({ active, className }: MyOrdersTabsProps) {
  const t = useTranslations('shop.myOrdersTabs');
  const { account } = useAuth();
  if (account?.role !== 'BAKER') return null;

  return (
    <PillTabs
      label={t('label')}
      className={className}
      items={[
        { label: t('single'), href: '/orders', active: active === 'single' },
        { label: t('recurring'), href: '/pre-orders', active: active === 'recurring' },
      ]}
    />
  );
}
