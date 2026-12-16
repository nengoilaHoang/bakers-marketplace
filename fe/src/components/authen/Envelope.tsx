// Phong thư cho Kiến cầm (prop `holding` của Mascot): gốc toạ độ = bàn tay, vẽ cùng nét với thân Kiến.
import { m } from 'motion/react';

import { LINE, ROSE, tk } from '@/components/mascot/parts';
import { SPRINGS } from '@/components/mascot/springs';

export default function Envelope() {
  return (
    <g transform='rotate(-8)'>
      <rect x={-30} y={-50} width={60} height={42} rx={5} fill={tk('white')} stroke={LINE} strokeWidth={5} strokeLinejoin='round' />
      <path d='M -27,-46 L 0,-26 L 27,-46' fill='none' stroke={LINE} strokeWidth={4.5} strokeLinecap='round' strokeLinejoin='round' />
      <path d='M -26,-12 L -9,-27 M 26,-12 L 9,-27' fill='none' stroke={tk('neutral-300')} strokeWidth={3} strokeLinecap='round' />
      <path d='M 0,-21 C -7,-28 -12,-20 0,-13 C 12,-20 7,-28 0,-21 Z' fill={ROSE} stroke={LINE} strokeWidth={2.5} strokeLinejoin='round' />
    </g>
  );
}

// Phong thư rời tay Kiến bay chéo lên rồi mờ dần (gửi thư đi). Chạy một lần khi gắn vào.
// Giảm chuyển động: không bay, chỉ mờ dần.
export function FlyingEnvelope() {
  return (
    <m.g
      initial={{ x: 0, y: 0, rotate: 0, scale: 1, opacity: 1 }}
      animate={{ x: 150, y: -210, rotate: -24, scale: 0.7, opacity: 0 }}
      transition={{ default: { ...SPRINGS.travel, delay: 0.2 }, opacity: { duration: 0.45, delay: 0.55 } }}
    >
      <Envelope />
    </m.g>
  );
}
