import { useTranslations } from 'next-intl';

import { cn } from '@/lib/cn';

import Button from './Button';
import Icon, { type IconName } from './Icon';

type ShareAction = 'share' | 'link' | 'mail';

const ACTIONS: Record<ShareAction, { icon: IconName; labelKey: ShareAction }> = {
  share: { icon: 'share', labelKey: 'share' },
  link: { icon: 'link', labelKey: 'link' },
  mail: { icon: 'mail', labelKey: 'mail' },
};

const DEFAULT_ACTIONS: ShareAction[] = ['share', 'link', 'mail'];

type ShareButtonsProps = Readonly<{
  actions?: ShareAction[];
  size?: 'sm' | 'md';
  className?: string;
}>;

// Hàng nút chia sẻ dạng viên thuốc: icon Lucide + chữ.
export default function ShareButtons({
  actions = DEFAULT_ACTIONS,
  size = 'sm',
  className,
}: ShareButtonsProps) {
  const t = useTranslations('community.shareButtons');
  return (
    <ul className={cn('flex flex-wrap items-center gap-3', className)}>
      {actions.map((action) => (
        <li key={action}>
          <Button variant='outline' size={size}>
            <Icon name={ACTIONS[action].icon} className={size === 'sm' ? 'size-4' : 'size-5'} />
            {t(ACTIONS[action].labelKey)}
          </Button>
        </li>
      ))}
    </ul>
  );
}
