import { useTranslations } from 'next-intl';
import Link from 'next/link';

import { useDropdown } from '@/hooks/useDropdown';

import { buttonClasses, type ButtonVariant } from './Button';
import Icon from './Icon';

const CREATE_ACTIONS = [
  { labelKey: 'newPost', href: '/posts/new' },
  { labelKey: 'newRecipe', href: '/recipes/new' },
] as const;

// Nút "+ Tạo" trên header: chọn tạo bài viết hoặc công thức.
// variant: header khu người dùng truyền 'outline' cho khách để chỉ còn một nút hồng (Đăng nhập).
export default function CreateMenu({ variant = 'primary' }: Readonly<{ variant?: ButtonVariant }>) {
  const t = useTranslations('community.createMenu');
  const { ref, isOpen, toggle, close } = useDropdown();

  return (
    <div ref={ref} className='relative'>
      <button
        type='button'
        onClick={toggle}
        aria-expanded={isOpen}
        aria-haspopup='menu'
        aria-label={t('label')}
        className={buttonClasses({ variant, size: 'sm' })}
      >
        <Icon name='plus' className='size-4' />
        <span className='max-sm:sr-only'>{t('button')}</span>
      </button>

      {isOpen && (
        <div
          role='menu'
          aria-label={t('label')}
          className='absolute top-full right-0 z-30 mt-2 w-48 overflow-hidden rounded-box bg-page py-1 shadow-soft'
        >
          {CREATE_ACTIONS.map((action) => (
            <Link
              key={action.href}
              href={action.href}
              role='menuitem'
              onClick={close}
              className='block px-4 py-2 text-body-sm text-ink outline-none hover:bg-highlight-soft focus-visible:bg-highlight-soft'
            >
              {t(action.labelKey)}
            </Link>
          ))}
        </div>
      )}
    </div>
  );
}
