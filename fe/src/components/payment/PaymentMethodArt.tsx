import Image from 'next/image';

import { cn } from '@/lib/cn';

export type PaymentArtKind = 'international' | 'domestic';

// Ảnh minh hoạ cho từng phương thức thanh toán: ảnh thẻ Visa/Mastercard lấp đầy khung,
// logo VNPAY nằm gọn giữa nền sáng.
const ART: Record<PaymentArtKind, { src: string; alt: string; fit: 'cover' | 'contain' }> = {
  international: {
    src: '/images/payments/international-cards.png',
    alt: 'Thẻ Visa và Mastercard',
    fit: 'cover',
  },
  domestic: { src: '/images/payments/vnpay.png', alt: 'Logo VNPAY', fit: 'contain' },
};

type PaymentMethodArtProps = Readonly<{
  kind: PaymentArtKind;
  size?: 'sm' | 'md';
}>;

export default function PaymentMethodArt({ kind, size = 'md' }: PaymentMethodArtProps) {
  const art = ART[kind];

  return (
    <span
      className={cn(
        'relative block shrink-0 overflow-hidden rounded-box border border-line bg-page',
        size === 'md' ? 'h-14 w-20' : 'h-11 w-16',
      )}
    >
      <Image
        src={art.src}
        alt={art.alt}
        fill
        sizes={size === 'md' ? '80px' : '64px'}
        className={art.fit === 'cover' ? 'object-cover' : 'object-contain p-1'}
      />
    </span>
  );
}
