import { createContext, useContext, type ComponentProps, type ReactNode } from 'react';

import { cn } from '@/lib/cn';

type TableProps = Readonly<{
  // Mô tả bảng cho trình đọc màn hình (ẩn khỏi giao diện).
  caption?: string;
  // Dưới lg: mỗi hàng thành một thẻ, mỗi ô một dòng "nhãn — giá trị" (nhãn lấy từ prop `label` của Td).
  // Không bật thì bảng cuộn ngang trên màn hình hẹp.
  stack?: boolean;
  children: ReactNode;
  className?: string;
}>;

// Bảng có đang xếp thành thẻ trên mobile không: Td đọc để đổi bố cục ô.
const StackContext = createContext(false);

// Bảng dữ liệu cho trang quản trị: khung bo góc, cuộn ngang (hoặc xếp thẻ với `stack`) trên màn hình hẹp.
export default function Table({ caption, stack = false, children, className }: TableProps) {
  return (
    <StackContext.Provider value={stack}>
      <div
        className={cn(
          // relative: chữ sr-only (vd tiêu đề cột thao tác) neo vào khung này, không làm cả trang tràn ngang.
          'relative overflow-x-auto rounded-box border border-line bg-surface',
          className,
        )}
      >
        <table
          className={cn(
            'w-full border-collapse text-left text-body-sm text-ink [&_tbody_tr:last-child>td]:border-b-0',
            stack &&
              'max-lg:block max-lg:[&_tbody]:block max-lg:[&_thead]:hidden max-lg:[&_tbody>tr]:block max-lg:[&_tbody>tr]:border-b max-lg:[&_tbody>tr]:border-line max-lg:[&_tbody>tr]:py-2 max-lg:[&_tbody>tr:last-child]:border-b-0',
          )}
        >
          {caption && <caption className='sr-only'>{caption}</caption>}
          {children}
        </table>
      </div>
    </StackContext.Provider>
  );
}

type CellAlign = 'left' | 'right' | 'center';

const ALIGN: Record<CellAlign, string> = {
  left: 'text-left',
  right: 'text-right',
  center: 'text-center',
};

type ThProps = Omit<ComponentProps<'th'>, 'align'> & { align?: CellAlign };

export function Th({ align = 'left', className, ...props }: ThProps) {
  return (
    <th
      scope='col'
      className={cn(
        'border-b border-line bg-surface-soft px-4 py-3 text-meta font-semibold whitespace-nowrap text-ink-muted uppercase',
        ALIGN[align],
        className,
      )}
      {...props}
    />
  );
}

type TdProps = Omit<ComponentProps<'td'>, 'align'> & {
  align?: CellAlign;
  // Nhãn hiện trước giá trị khi bảng `stack` xếp thành thẻ (thường trùng chữ của Th cột đó).
  // Ô không có nhãn chiếm cả dòng (ô tiêu đề, ô nút hành động).
  label?: string;
};

export function Td({ align = 'left', label, className, ...props }: TdProps) {
  const stack = useContext(StackContext);
  return (
    <td
      data-label={stack ? label : undefined}
      className={cn(
        'border-b border-line px-4 py-3 align-middle',
        ALIGN[align],
        stack && 'max-lg:border-b-0 max-lg:py-1.5',
        stack && label &&
          'max-lg:flex max-lg:items-baseline max-lg:justify-between max-lg:gap-4 max-lg:text-right max-lg:before:shrink-0 max-lg:before:text-left max-lg:before:text-meta max-lg:before:font-semibold max-lg:before:text-ink-muted max-lg:before:uppercase max-lg:before:content-[attr(data-label)]',
        stack && !label && 'max-lg:block max-lg:text-left',
        className,
      )}
      {...props}
    />
  );
}
