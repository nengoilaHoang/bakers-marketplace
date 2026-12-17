import type { Transition } from 'motion/react';

// 5 kiểu lò xo dùng chung cho mọi chuyển động của Kiến.
export const SPRINGS = {
  snappy: { type: 'spring', visualDuration: 0.22, bounce: 0.2 },
  pop: { type: 'spring', visualDuration: 0.35, bounce: 0.45 },
  gentle: { type: 'spring', visualDuration: 0.6, bounce: 0.1 },
  travel: { type: 'spring', visualDuration: 0.8, bounce: 0.15 },
  jelly: { type: 'spring', stiffness: 260, damping: 9, mass: 0.6 },
} as const satisfies Record<string, Transition>;

export type SpringName = keyof typeof SPRINGS;
