import type { ReactNode } from 'react';

// Mã đơn trong tiêu đề: chữ Playfair dùng số kiểu cổ (0 giống o, 3 và 9 thụt xuống) nên khó đọc mã;
// đổi sang font thân bài, số đều cao đều rộng.
export default function OrderCode({ children }: Readonly<{ children: ReactNode }>) {
  return <span className='font-body tracking-wide whitespace-nowrap tabular-nums'>{children}</span>;
}
