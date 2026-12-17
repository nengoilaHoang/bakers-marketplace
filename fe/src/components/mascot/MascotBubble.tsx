import { m } from 'motion/react';
import type { ComponentProps, ReactNode } from 'react';

import { cn } from '@/lib/cn';

import { SPRINGS } from './springs';

type MascotBubbleProps = Readonly<
  {
    // Kiến đứng bên nào của bong bóng (đuôi bong bóng chỉ về phía đó).
    side?: 'left' | 'right';
    children: ReactNode;
    className?: string;
  } & Pick<ComponentProps<'div'>, 'onPointerEnter' | 'onPointerLeave' | 'onFocus' | 'onBlur'>
>;

// Bong bóng thoại của Kiến. role='status' để trình đọc màn hình đọc câu nói.
export default function MascotBubble({ side = 'right', children, className, ...handlers }: MascotBubbleProps) {
  return (
    <m.div
      role='status'
      {...handlers}
      initial={{ opacity: 0, scale: 0.7 }}
      animate={{ opacity: 1, scale: 1 }}
      exit={{ opacity: 0, scale: 0.85, transition: { duration: 0.15 } }}
      transition={SPRINGS.pop}
      className={cn(
        'w-max max-w-60 bg-card px-4 py-3 text-body-sm font-medium text-primary-deep shadow-lift',
        side === 'right'
          ? 'origin-bottom-right rounded-t-card rounded-bl-card rounded-br-tick'
          : 'origin-bottom-left rounded-t-card rounded-br-card rounded-bl-tick',
        className,
      )}
    >
      {children}
    </m.div>
  );
}
