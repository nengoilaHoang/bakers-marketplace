import { useTranslations } from 'next-intl';
import { useSyncExternalStore } from 'react';

import { cn } from '@/lib/cn';

import { updateMascotPrefs, useMascotPrefs } from './useMascotPrefs';

const noopSubscribe = () => () => {};

// Nút "Hiện lại Kiến Thợ" — chỉ xuất hiện khi người dùng đã ẩn Kiến.
export default function MascotRestore({ className }: { className?: string }) {
  const t = useTranslations('mascot');
  const isClient = useSyncExternalStore(noopSubscribe, () => true, () => false);
  const prefs = useMascotPrefs();
  if (!isClient || prefs.mode !== 'hidden') return null;
  return (
    <button
      type='button'
      onClick={() => updateMascotPrefs((p) => ({ ...p, mode: 'shown' }))}
      className={cn(
        'rounded-control text-caption text-plum-100 underline-offset-4 outline-none hover:text-on-primary hover:underline focus-visible:ring-2 focus-visible:ring-accent',
        className,
      )}
    >
      {t('restore')}
    </button>
  );
}
