import { useTranslations } from 'next-intl';
import type { ComponentProps } from 'react';

import { cn } from '@/lib/cn';

const PROVIDERS = {
  google: 'Google',
  facebook: 'Facebook',
} as const;

type SocialButtonProps = Omit<ComponentProps<'button'>, 'children'> & {
  provider: keyof typeof PROVIDERS;
  // Động từ đứng trước tên nhà cung cấp, ví dụ "Đăng nhập" → "Đăng nhập với Google".
  action: string;
};

// Nút đăng nhập/đăng ký qua tài khoản mạng xã hội (chỉ chữ, không dùng logo).
// Nút phụ: viền nhạt trên nền thẻ, để nút rose của form luôn là hành động chính.
export default function SocialButton({
  provider,
  action,
  className,
  type = 'button',
  ...props
}: SocialButtonProps) {
  const t = useTranslations('common');
  return (
    <button
      type={type}
      className={cn(
        'inline-flex h-12 w-full items-center justify-center rounded-full border border-border-soft bg-card px-5 text-body-sm font-medium text-ink transition-colors outline-none hover:border-primary-soft hover:bg-primary-tint focus-visible:ring-2 focus-visible:ring-accent focus-visible:ring-offset-2 disabled:pointer-events-none disabled:opacity-50 sm:w-auto sm:flex-1',
        className,
      )}
      {...props}
    >
      {t('socialAction', { action, provider: PROVIDERS[provider] })}
    </button>
  );
}
