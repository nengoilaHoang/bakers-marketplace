import { LazyMotion, MotionConfig, domAnimation } from 'motion/react';
import type { ReactNode } from 'react';

// Bọc khu người dùng: tải phần chuyển động gọn (domAnimation) và
// tự tắt chuyển động khi người dùng bật "giảm chuyển động".
export default function MotionProvider({ children }: { children: ReactNode }) {
  return (
    <LazyMotion features={domAnimation} strict>
      <MotionConfig reducedMotion='user'>{children}</MotionConfig>
    </LazyMotion>
  );
}
