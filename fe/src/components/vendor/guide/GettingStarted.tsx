import { useLocale, useTranslations } from 'next-intl';
import Image from 'next/image';
import Link from 'next/link';
import { useSyncExternalStore } from 'react';

import { startTour } from '@/components/tour/tourStore';
import Button, { ButtonLink } from '@/components/ui/Button';
import Icon from '@/components/ui/Icon';
import IconButton from '@/components/ui/IconButton';

import { GUIDE_PATH, vendorGuidesFor } from './vendorGuides';

// Lối tắt tới video "Tạo cửa hàng" ở mục Hướng dẫn.
const GUIDE_ID = 'tao-cua-hang';
const GUIDE_HREF = `${GUIDE_PATH}#${GUIDE_ID}`;

// Người bán đã đóng thẻ gợi ý ở trang Tổng quan thì không hiện lại (lưu theo trình duyệt).
const DISMISS_KEY = 'vendor.storefrontTutorial.dismissed';
const dismissListeners = new Set<() => void>();

function subscribeDismissed(listener: () => void) {
  dismissListeners.add(listener);
  return () => dismissListeners.delete(listener);
}

function readDismissed() {
  return window.localStorage.getItem(DISMISS_KEY) === '1';
}

function dismiss() {
  window.localStorage.setItem(DISMISS_KEY, '1');
  dismissListeners.forEach((listener) => listener());
}

// Nút mở video, đặt ở trang Storefront.
export function StorefrontTutorialButton() {
  const t = useTranslations('vendorHelp.gettingStarted');
  return (
    <ButtonLink href={GUIDE_HREF} variant='outline' size='sm'>
      <Icon name='play' className='size-4' />
      {t('watchVideo')}
    </ButtonLink>
  );
}

// Thẻ gợi ý cho người bán mới ở trang Tổng quan: chạy tour làm quen, xem video. Có nút đóng.
export function GettingStartedCard() {
  const t = useTranslations('vendorHelp.gettingStarted');
  const guide = vendorGuidesFor(useLocale()).find((item) => item.id === GUIDE_ID)!;
  // Trên server coi như đã đóng để không nháy thẻ lúc tải trang.
  const dismissed = useSyncExternalStore(subscribeDismissed, readDismissed, () => true);

  if (dismissed) return null;

  return (
    <section
      aria-labelledby='getting-started-title'
      className='relative grid gap-5 rounded-box border border-line bg-surface p-5 sm:grid-cols-[minmax(0,16rem)_1fr] sm:items-center sm:p-6'
    >
      <Link
        href={GUIDE_HREF}
        aria-label={t('watchVideoLabel')}
        className='group relative overflow-hidden rounded-media outline-none focus-visible:ring-2 focus-visible:ring-accent'
      >
        <Image src={guide.poster} alt='' width={1280} height={720} className='aspect-video w-full object-cover' />
        <span className='absolute inset-0 flex items-center justify-center bg-ink/10 transition-colors group-hover:bg-ink/20 motion-reduce:transition-none'>
          <span className='flex size-12 items-center justify-center rounded-full bg-page text-ink shadow-soft'>
            <Icon name='play' className='size-5' />
          </span>
        </span>
      </Link>

      <div className='flex flex-col items-start gap-3 sm:pr-8'>
        <div>
          <h2 id='getting-started-title' className='text-h5 font-semibold text-ink'>
            {t('title')}
          </h2>
          <p className='mt-1 text-body-sm text-ink-muted'>
            {t('body', { duration: guide.duration })}
          </p>
        </div>
        {/* Điện thoại: hai nút rộng đều hết thẻ */}
        <div className='grid w-full gap-2 sm:flex sm:w-auto sm:flex-wrap'>
          <Button size='sm' onClick={() => startTour('lam-quen')}>
            {t('start')}
            <Icon name='arrow-right' className='size-4' />
          </Button>
          <ButtonLink href={GUIDE_PATH} variant='outline' size='sm'>
            {t('allGuides')}
          </ButtonLink>
        </div>
      </div>

      {/* Điện thoại: nút đóng nằm đè góc ảnh nên có nền sáng cho dễ thấy */}
      <div className='absolute top-3 right-3 rounded-full max-sm:bg-page/90'>
        <IconButton label={t('dismiss')} variant='ghost' size='sm' onClick={dismiss}>
          <Icon name='close' className='size-4' />
        </IconButton>
      </div>
    </section>
  );
}
