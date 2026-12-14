import { useState } from 'react';

import { cn } from '@/lib/cn';

import Icon from './Icon';

type SwitchProps = Readonly<{
  defaultChecked?: boolean;
  // Truyền `checked` để cha giữ trạng thái (ví dụ form lưu một lần bằng nút "Lưu").
  checked?: boolean;
  disabled?: boolean;
  onChange?: (checked: boolean) => void;
  className?: string;
}>;

// Công tắc bật/tắt (ví dụ "Chế độ nấu ăn", tuỳ chọn nhận thông báo).
// Bật: rãnh sage, núm trắng có dấu tick; tắt: rãnh xám nhạt. Trạng thái có cả hình (tick) chứ không chỉ màu.
export default function Switch({
  defaultChecked = false,
  checked: controlled,
  disabled = false,
  onChange,
  className,
}: SwitchProps) {
  const [uncontrolled, setUncontrolled] = useState(defaultChecked);
  const checked = controlled ?? uncontrolled;
  return (
    <button
      type='button'
      role='switch'
      aria-checked={checked}
      disabled={disabled}
      onClick={() => {
        if (controlled === undefined) setUncontrolled(!checked);
        onChange?.(!checked);
      }}
      className={cn(
        'group relative inline-flex h-7 w-12 shrink-0 cursor-pointer items-center rounded-full p-0.5 transition-colors duration-200 outline-none focus-visible:ring-2 focus-visible:ring-accent focus-visible:ring-offset-2 disabled:cursor-not-allowed disabled:opacity-50 motion-reduce:transition-none',
        // Rãnh đủ tương phản với nền (≥ 3:1, WCAG 1.4.11): bật sage-700, tắt neutral-500.
        checked ? 'bg-sage-700 hover:bg-sage-800' : 'bg-neutral-500 hover:bg-neutral-600',
        className,
      )}
    >
      <span
        aria-hidden
        className={cn(
          'grid size-6 place-items-center rounded-full bg-card shadow-rest transition-transform duration-200 ease-out group-active:scale-90 motion-reduce:transition-none',
          checked ? 'translate-x-5' : 'translate-x-0',
        )}
      >
        <Icon
          name='check'
          strokeWidth={3}
          className={cn(
            'size-3.5 text-sage-700 transition-opacity duration-150',
            checked ? 'opacity-100' : 'opacity-0',
          )}
        />
      </span>
    </button>
  );
}
