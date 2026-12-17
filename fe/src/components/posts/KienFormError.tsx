import type { ReactNode } from 'react';

import Mascot from '@/components/mascot/Mascot';
import Alert from '@/components/ui/Alert';

type KienFormErrorProps = Readonly<{
  children: ReactNode;
  // Tăng mỗi lần có lỗi mới để Kiến lắc đầu lại (state chỉ phục vụ animation).
  shakeKey: number;
}>;

// Lỗi của form bài viết: Kiến nhỏ lo lắng lắc đầu cạnh thông báo lỗi. Câu lỗi vẫn nằm trong Alert.
export default function KienFormError({ children, shakeKey }: KienFormErrorProps) {
  return (
    <div className='flex items-end gap-2'>
      <Mascot
        size={56}
        expression='worried'
        reaction='shake'
        reactionKey={shakeKey}
        className='hidden h-auto w-14 shrink-0 sm:block'
      />
      <Alert tone='danger' className='min-w-0 flex-1'>
        {children}
      </Alert>
    </div>
  );
}
