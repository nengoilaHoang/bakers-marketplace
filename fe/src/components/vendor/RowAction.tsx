import type { ReactNode } from 'react';

import { ButtonLink } from '@/components/ui/Button';
import Icon from '@/components/ui/Icon';

type RowActionProps = Readonly<{
  href: string;
  children: ReactNode;
}>;

// Nút "Chi tiết / Duyệt" ở cuối mỗi hàng của bảng `stack`:
// từ lg là nút ghost nhỏ như cũ; dưới lg (hàng thành thẻ) là nút viền rộng hết thẻ cho dễ bấm.
export default function RowAction({ href, children }: RowActionProps) {
  return (
    <>
      <div className='max-lg:hidden'>
        <ButtonLink href={href} variant='ghost' size='sm'>
          {children}
          <Icon name='chevron-right' className='size-4' />
        </ButtonLink>
      </div>
      <div className='pt-1 lg:hidden'>
        <ButtonLink href={href} variant='outline' block>
          {children}
          <Icon name='chevron-right' className='size-4' />
        </ButtonLink>
      </div>
    </>
  );
}
