import type { ReactNode } from 'react';

import PlusCircle from '@/components/ui/PlusCircle';

// Khung nền nhạt chứa danh sách thêm/xoá dòng (nhãn, nguyên liệu, bước làm…).
export default function ListPanel({ children }: { children: ReactNode }) {
  return (
    <div className='flex flex-col gap-4 rounded-box bg-surface-soft/40 px-3 py-4 sm:px-5 sm:py-5'>
      {children}
    </div>
  );
}

// Dòng thông báo khi danh sách chưa có mục nào.
export function EmptyRows({ children }: { children: ReactNode }) {
  return (
    <p role='status' className='text-body-sm text-ink-muted'>
      {children}
    </p>
  );
}

type AddRowButtonProps = Readonly<{
  label: string;
  onClick: () => void;
  disabled?: boolean;
}>;

// Nút "Thêm …" cuối danh sách: viên thuốc viền nét đứt (vùng "thêm mới").
export function AddRowButton({ label, onClick, disabled }: AddRowButtonProps) {
  return (
    <button
      type='button'
      onClick={onClick}
      disabled={disabled}
      className='inline-flex min-h-10 items-center gap-2 self-start rounded-full border border-dashed border-accent bg-card px-4 text-body-sm font-semibold text-ink outline-none transition-colors hover:bg-accent-soft/60 focus-visible:ring-2 focus-visible:ring-accent disabled:cursor-not-allowed disabled:opacity-50'
    >
      <PlusCircle className='size-5' />
      {label}
    </button>
  );
}
