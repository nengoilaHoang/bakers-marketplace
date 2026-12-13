import { useTranslations } from 'next-intl';
import { useState, type FormEvent } from 'react';

import Mascot from '@/components/mascot/Mascot';
import Alert from '@/components/ui/Alert';
import Button from '@/components/ui/Button';
import Field from '@/components/ui/Field';
import { Textarea } from '@/components/ui/Input';
import Modal from '@/components/ui/Modal';
import { RatingInput } from '@/components/ui/RatingStars';
import { ApiError } from '@/lib/api';
import { rateOrderItem, type OrderDetail, type OrderItem } from '@/services/orders';

import { expressionForStars } from './shopMood';

type RateItemModalProps = Readonly<{
  orderId: string;
  // null: hộp đang đóng.
  item: OrderItem | null;
  onClose: () => void;
  onRated: (order: OrderDetail) => void;
}>;

// Chấm sao (1–5) và nhận xét một món trong đơn đã hoàn thành; mỗi món chỉ đánh giá một lần.
export default function RateItemModal({ orderId, item, onClose, onRated }: RateItemModalProps) {
  const t = useTranslations('shop.rateItem');
  const [error, setError] = useState<string | null>(null);
  const [isSending, setIsSending] = useState(false);
  // Chỉ cho mặt Kiến: số sao đang chọn và số sao đang rê chuột (0 = không rê).
  const [picked, setPicked] = useState(0);
  const [hovered, setHovered] = useState(0);
  // Mở cho món khác thì mặt Kiến về lại ban đầu (mẫu điều chỉnh state khi prop đổi).
  const [shownItemId, setShownItemId] = useState(item?.id);
  if (item?.id !== shownItemId) {
    setShownItemId(item?.id);
    setPicked(0);
    setHovered(0);
  }

  // Đọc số sao từ ô radio của RatingInput (rê chuột lên nhãn của sao nào thì lấy sao đó).
  function starOf(target: EventTarget): number {
    const label = target instanceof Element ? target.closest('label') : null;
    return Number(label?.querySelector<HTMLInputElement>('input[name="rating"]')?.value ?? 0);
  }

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!item) return;

    const form = new FormData(event.currentTarget);
    const rating = Number(form.get('rating'));
    const comment = String(form.get('comment') ?? '').trim();

    if (!rating) {
      setError(t('errors.noStars'));
      return;
    }

    setIsSending(true);
    setError(null);

    try {
      const { data } = await rateOrderItem(orderId, item.id, {
        rating,
        ...(comment ? { comment } : {}),
      });
      onRated(data);
    } catch (requestError) {
      setError(
        requestError instanceof ApiError && requestError.code === 'ALREADY_RATED'
          ? t('errors.alreadyRated')
          : t('errors.generic'),
      );
    } finally {
      setIsSending(false);
    }
  }

  return (
    <Modal open={item !== null} onClose={onClose} title={t('title')}>
      {item && (
        // key: mở cho món khác thì form trống lại
        <form
          key={item.id}
          onSubmit={(event) => void handleSubmit(event)}
          onChange={(event) => {
            const input = event.target;
            if (input instanceof HTMLInputElement && input.name === 'rating') setPicked(Number(input.value));
          }}
          className='flex flex-col gap-5'
        >
          <p className='text-body text-ink'>{item.productTitle}</p>
          <div className='flex items-center gap-4 rounded-card bg-highlight-soft px-4 py-3'>
            <Mascot
              framing='head'
              size={64}
              expression={expressionForStars(hovered || picked)}
              reaction='nod'
              reactionKey={hovered || picked}
              className='h-auto w-14 shrink-0'
            />
            <div onPointerOver={(event) => setHovered(starOf(event.target))} onPointerLeave={() => setHovered(0)}>
              <Field label={t('starsLabel')} size='sm'>
                <RatingInput name='rating' label={t('starsFor', { title: item.productTitle })} />
              </Field>
            </div>
          </div>
          <Field label={t('commentLabel')} htmlFor='rate-comment' size='sm'>
            <Textarea
              id='rate-comment'
              name='comment'
              rows={4}
              maxLength={1000}
              placeholder={t('commentPlaceholder')}
            />
          </Field>
          {error && <Alert tone='danger'>{error}</Alert>}
          <div className='flex justify-end gap-3'>
            <Button variant='ghost' onClick={onClose} disabled={isSending}>
              {t('later')}
            </Button>
            <Button type='submit' disabled={isSending}>
              {isSending ? t('sending') : t('submit')}
            </Button>
          </div>
        </form>
      )}
    </Modal>
  );
}
