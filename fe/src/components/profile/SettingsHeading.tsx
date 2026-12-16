import type { ReactNode } from 'react';

import Icon, { type IconName } from '@/components/ui/Icon';

type SettingsHeadingProps = Readonly<{
  id: string;
  icon: IconName;
  children: ReactNode;
}>;

// Tiêu đề khối trong trang Cài đặt: icon tròn nền peach + chữ Playfair.
export default function SettingsHeading({ id, icon, children }: SettingsHeadingProps) {
  return (
    <div className='flex items-center gap-3'>
      <span aria-hidden className='grid size-10 shrink-0 place-items-center rounded-full bg-highlight-soft text-primary-strong'>
        <Icon name={icon} className='size-5' />
      </span>
      <h2 id={id} className='font-heading text-h3 font-semibold text-primary-deep'>
        {children}
      </h2>
    </div>
  );
}
