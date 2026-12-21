import { useTranslations } from 'next-intl';
import { useState, type ReactNode } from 'react';

import Checkbox from '@/components/ui/Checkbox';
import Modal from '@/components/ui/Modal';
import { cn } from '@/lib/cn';

type ChecklistItem =
  | string
  | Readonly<{
      label: string;
      imageUrl?: string | null;
    }>;

type ChecklistCardProps = Readonly<{
  title: string;
  items: ChecklistItem[];
  // Hiện thay cho danh sách khi chưa có mục nào.
  emptyText?: string;
  // Nội dung bên phải tiêu đề (ví dụ chuyển đơn vị).
  aside?: ReactNode;
  // Nội dung cuối thẻ (ví dụ nút thêm vào giỏ).
  footer?: ReactNode;
  // Báo ra ngoài mỗi lần tick / bỏ tick (chỉ để Kiến phản ứng; ô tick vẫn tự giữ trạng thái).
  onToggle?: (checked: boolean) => void;
  // Chia danh sách thành 2 cột từ màn sm (thẻ nằm ngang, rộng).
  columns?: boolean;
}>;

// Thẻ danh sách có ô tick: nguyên liệu, dụng cụ. Tick thì dòng đó gạch ngang và mờ đi.
// Bấm vào ảnh nhỏ của một dòng thì mở ảnh lớn trong hộp thoại.
export default function ChecklistCard({
  title,
  items,
  emptyText,
  aside,
  footer,
  onToggle,
  columns = false,
}: ChecklistCardProps) {
  const t = useTranslations('community.recipeDetail.prep');
  const [zoomed, setZoomed] = useState<{ src: string; label: string } | null>(null);

  return (
    <section className='flex flex-col gap-4 rounded-card bg-card p-5 shadow-rest sm:p-6'>
      <div className='flex items-center justify-between gap-4'>
        <h3 className='font-heading text-h4 font-semibold text-ink'>{title}</h3>
        {aside}
      </div>
      {items.length === 0 && emptyText ? (
        <p className='text-body-sm text-ink-muted'>{emptyText}</p>
      ) : (
        <ul
          className={
            columns
              ? 'grid gap-x-8 sm:grid-cols-2'
              : 'flex flex-col divide-y divide-line'
          }
        >
          {items.map((item, index) => {
            const label = typeof item === 'string' ? item : item.label;
            const imageUrl = typeof item === 'string' ? null : item.imageUrl;

            return (
              <li
                key={`${index}-${label}`}
                className={cn(
                  'flex items-center gap-3 py-2.5 transition-opacity duration-200 has-checked:opacity-55 motion-reduce:transition-none',
                  columns
                    ? 'border-b border-line last:border-b-0 sm:last:border-b'
                    : 'first:pt-0 last:pb-0',
                )}
              >
                <Checkbox
                  label={label}
                  labelClassName='min-w-0 flex-1 select-none text-body text-ink decoration-ink-subtle decoration-2 has-checked:text-ink-muted has-checked:line-through'
                  onChange={(event) => onToggle?.(event.target.checked)}
                />
                {imageUrl && (
                  <button
                    type='button'
                    aria-label={t('zoomImage', { label })}
                    onClick={() => setZoomed({ src: imageUrl, label })}
                    className='shrink-0 cursor-zoom-in rounded-control outline-none transition-transform hover:scale-105 focus-visible:ring-2 focus-visible:ring-accent motion-reduce:transition-none'
                  >
                    {/* eslint-disable-next-line @next/next/no-img-element */}
                    <img src={imageUrl} alt='' className='size-9 rounded-control object-cover' />
                  </button>
                )}
              </li>
            );
          })}
        </ul>
      )}
      {footer}
      <Modal open={zoomed !== null} onClose={() => setZoomed(null)} title={zoomed?.label ?? ''} size='content'>
        {zoomed && (
          // eslint-disable-next-line @next/next/no-img-element
          <img src={zoomed.src} alt={zoomed.label} className='max-h-[70dvh] w-full rounded-media object-contain' />
        )}
      </Modal>
    </section>
  );
}
