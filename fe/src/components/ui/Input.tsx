import { useTranslations } from 'next-intl';
import type { ComponentProps } from 'react';
import { useRef, useState } from 'react';

import { cn } from '@/lib/cn';

import Icon from './Icon';

type FieldStyleProps = {
  // accent: viền màu accent (các ô trong danh sách nguyên liệu / bước làm).
  tone?: 'default' | 'accent';
  size?: 'sm' | 'md' | 'lg';
};

const SIZES = {
  sm: 'h-10',
  md: 'h-12',
  lg: 'h-14',
} as const;

export function fieldClasses({ tone = 'default' }: FieldStyleProps = {}) {
  return cn(
    'w-full rounded-field border bg-field px-5 text-body-sm text-ink outline-none transition-colors placeholder:font-light placeholder:text-placeholder',
    'focus-visible:border-accent focus-visible:ring-2 focus-visible:ring-accent/40',
    'aria-invalid:border-danger',
    tone === 'accent' ? 'border-accent' : 'border-border',
  );
}

type InputProps = Omit<ComponentProps<'input'>, 'size'> & FieldStyleProps;

export default function Input({
  tone,
  size = 'md',
  className,
  ...props
}: InputProps) {
  return (
    <input
      className={cn(fieldClasses({ tone }), SIZES[size], className)}
      {...props}
    />
  );
}

type TextareaProps = ComponentProps<'textarea'> &
  Omit<FieldStyleProps, 'size'>;

export function Textarea({ tone, className, rows = 4, ...props }: TextareaProps) {
  return (
    <textarea
      rows={rows}
      className={cn(fieldClasses({ tone }), 'resize-y py-4', className)}
      {...props}
    />
  );
}

type PasswordInputProps = Omit<InputProps, 'type'>;

export function PasswordInput({ className, size = 'md', ...props }: PasswordInputProps) {
  const t = useTranslations('common.password');
  const [visible, setVisible] = useState(false);
  return (
    <div className='relative'>
      <Input
        type={visible ? 'text' : 'password'}
        size={size}
        className={cn('pr-14', className)}
        {...props}
      />
      <button
        type='button'
        onClick={() => setVisible((current) => !current)}
        aria-label={visible ? t('hide') : t('show')}
        aria-pressed={visible}
        className='absolute inset-y-0 right-3 grid place-items-center px-1 text-ink-subtle outline-none hover:text-ink focus-visible:text-ink'
      >
        <Icon name={visible ? 'eye-off' : 'eye'} className='size-5.5' />
      </button>
    </div>
  );
}

type MoneyInputProps = Omit<InputProps, 'type' | 'value' | 'onChange' | 'inputMode'> & {
  // Số tiền dạng chữ số liền (vd "45000"); số có phần lẻ từ API ("45000.00") cũng đọc được.
  value: string;
  onValueChange: (digits: string) => void;
  currency?: string;
};

// "45000" → "45.000"
function groupThousands(digits: string): string {
  return digits.replace(/\B(?=(\d{3})+(?!\d))/g, '.');
}

function toDigits(value: string): string {
  if (value === '') return '';
  const number = Number(value);
  return Number.isFinite(number) ? String(Math.trunc(Math.abs(number))) : value.replace(/\D/g, '');
}

/**
 * Ô nhập tiền: tự thêm dấu chấm mỗi 3 chữ số khi gõ (45.000), kèm đơn vị tiền bên phải.
 * Giá trị trả ra vẫn là chữ số liền để gửi API.
 */
export function MoneyInput({
  value,
  onValueChange,
  currency = 'VND',
  tone = 'default',
  size = 'md',
  className,
  ...props
}: MoneyInputProps) {
  const inputRef = useRef<HTMLInputElement>(null);

  const handleChange = (event: React.ChangeEvent<HTMLInputElement>) => {
    const raw = event.target.value;
    // Giữ con trỏ sau đúng chữ số vừa gõ, dù dấu chấm được thêm/bớt phía trước
    const caret = event.target.selectionStart ?? raw.length;
    const digitsBeforeCaret = raw.slice(0, caret).replace(/\D/g, '').replace(/^0+(?=\d)/, '').length;
    const digits = raw.replace(/\D/g, '').replace(/^0+(?=\d)/, '');
    onValueChange(digits);

    requestAnimationFrame(() => {
      const input = inputRef.current;
      if (!input || document.activeElement !== input) return;
      const formatted = input.value;
      let seen = 0;
      let position = 0;
      while (position < formatted.length && seen < digitsBeforeCaret) {
        if (/\d/.test(formatted[position])) seen += 1;
        position += 1;
      }
      input.setSelectionRange(position, position);
    });
  };

  return (
    <div
      className={cn(
        'flex w-full items-center gap-3 rounded-field border bg-field px-5 transition-colors',
        'focus-within:border-accent focus-within:ring-2 focus-within:ring-accent/40 has-aria-invalid:border-danger',
        tone === 'accent' ? 'border-accent' : 'border-border',
        SIZES[size],
        className,
      )}
    >
      <input
        ref={inputRef}
        type='text'
        inputMode='numeric'
        autoComplete='off'
        className='h-full min-w-0 flex-1 bg-transparent text-body-sm text-ink tabular-nums outline-none placeholder:font-light placeholder:text-placeholder'
        value={groupThousands(toDigits(value))}
        onChange={handleChange}
        {...props}
      />
      <span aria-hidden className='shrink-0 text-caption font-medium text-ink-muted'>
        {currency}
      </span>
    </div>
  );
}
