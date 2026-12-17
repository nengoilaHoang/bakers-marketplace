import { m, type Variants } from 'motion/react';
import { useState } from 'react';

import Mascot, { type MascotProps } from '@/components/mascot/Mascot';
import { SPRINGS } from '@/components/mascot/springs';
import { cn } from '@/lib/cn';

type PeekKienProps = Readonly<{
  kien?: Omit<MascotProps, 'size' | 'className' | 'ref' | 'reaction' | 'reactionKey'>;
  size?: number;
  className?: string;
}>;

const RISE: Variants = {
  hidden: { y: '100%' },
  shown: { y: '0%', transition: SPRINGS.gentle },
};

// Kiến nhỏ ló lên từ sau mép một khối khi người dùng cuộn tới, đúng một lần, rồi vẫy tay.
// Khung ngoài cắt phần dưới (overflow-hidden) để Kiến như trồi lên từ sau mép; khung ngoài là thứ
// được theo dõi "vào khung nhìn" (Kiến đang bị cắt thì không tự "thấy" được).
// Giảm chuyển động: MotionConfig bỏ phần trượt, Kiến hiện sẵn tại chỗ.
export default function PeekKien({ kien, size = 88, className }: PeekKienProps) {
  const [waveKey, setWaveKey] = useState(0);

  return (
    <m.div
      aria-hidden
      initial='hidden'
      whileInView='shown'
      viewport={{ once: true, amount: 0.8 }}
      className={cn('pointer-events-none overflow-hidden', className)}
    >
      <m.div
        variants={RISE}
        onAnimationComplete={(definition) => {
          if (definition === 'shown') setWaveKey((value) => (value === 0 ? 1 : value));
        }}
      >
        <Mascot
          pose='wave'
          expression='happy'
          {...kien}
          size={size}
          reaction={waveKey ? 'wave-once' : 'none'}
          reactionKey={waveKey}
          className='h-auto w-full'
        />
      </m.div>
    </m.div>
  );
}
