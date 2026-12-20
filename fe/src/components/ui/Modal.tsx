import { useTranslations } from 'next-intl';
import { useEffect, useId, useRef, type ReactNode } from 'react';

import { cn } from '@/lib/cn';

import Icon from './Icon';
import IconButton from './IconButton';

type ModalProps = Readonly<{
  open: boolean;
  onClose: () => void;
  // Tiêu đề hiện ở đầu hộp (font tiêu đề serif); dùng làm tên hộp thoại cho trình đọc màn hình.
  title: ReactNode;
  children: ReactNode;
  // narrow: hồ sơ, xác nhận ngắn. content: form dài hơn.
  size?: 'narrow' | 'content';
}>;

// Hộp thoại nổi giữa màn hình, dùng <dialog> gốc của trình duyệt: khoá cuộn nền,
// giữ focus bên trong, đóng bằng Esc, nút X hoặc bấm ra ngoài.
// Điện thoại: rộng gần hết màn hình (chừa 12px mỗi bên); nội dung cao hơn màn hình thì cuộn trong hộp,
// hàng tiêu đề + nút X dính trên cùng.
export default function Modal({ open, onClose, title, children, size = 'narrow' }: ModalProps) {
  const t = useTranslations('common.actions');
  const dialogRef = useRef<HTMLDialogElement>(null);
  const titleId = useId();

  useEffect(() => {
    const dialog = dialogRef.current;
    if (!dialog) return;

    if (open && !dialog.open) dialog.showModal();
    if (!open && dialog.open) dialog.close();
  }, [open]);

  return (
    <dialog
      ref={dialogRef}
      aria-labelledby={titleId}
      onCancel={(event) => {
        event.preventDefault();
        onClose();
      }}
      onClick={(event) => {
        // Bấm vào nền mờ (chính thẻ dialog, ngoài khung nội dung) thì đóng.
        if (event.target === event.currentTarget) onClose();
      }}
      className={cn(
        'm-auto max-h-[calc(100dvh-2rem)] w-full overflow-y-auto overscroll-contain rounded-modal bg-page p-0 text-ink shadow-raised backdrop:bg-ink/40 max-sm:mx-3 max-sm:w-auto',
        size === 'narrow' ? 'max-w-md' : 'max-w-xl',
      )}
    >
      <div className='flex flex-col gap-5 p-5 sm:p-8'>
        <div className='sticky top-0 z-10 -mx-5 -mt-5 flex items-start justify-between gap-4 bg-page px-5 pt-5 pb-1 sm:static sm:m-0 sm:p-0'>
          <h2 id={titleId} className='font-heading text-h4 font-semibold text-ink'>
            {title}
          </h2>
          <IconButton label={t('close')} variant='ghost' size='sm' onClick={onClose}>
            <Icon name='close' className='size-4' />
          </IconButton>
        </div>
        {children}
      </div>
    </dialog>
  );
}
