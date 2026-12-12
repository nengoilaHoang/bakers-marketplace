import PillTabs from '@/components/ui/PillTabs';
import useAuth from '@/hooks/user/useAuthContext';

type MyOrdersTabsProps = Readonly<{
  active: 'single' | 'recurring';
  className?: string;
}>;

// Chỉ Baker mới đặt định kỳ: tách "Đơn hàng của tôi" thành đơn mua lẻ và đặt định kỳ.
export default function MyOrdersTabs({ active, className }: MyOrdersTabsProps) {
  const { account } = useAuth();
  if (account?.role !== 'BAKER') return null;

  return (
    <PillTabs
      label='Loại đơn'
      className={className}
      items={[
        { label: 'Đơn mua lẻ', href: '/orders', active: active === 'single' },
        { label: 'Đặt định kỳ', href: '/pre-orders', active: active === 'recurring' },
      ]}
    />
  );
}
