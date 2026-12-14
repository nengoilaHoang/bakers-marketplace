import { m } from 'motion/react';
import { useTranslations } from 'next-intl';
import { useEffect, useRef, useState, useSyncExternalStore } from 'react';

import { celebrate } from '@/components/mascot/celebrate';
import Mascot from '@/components/mascot/Mascot';
import { SPRINGS } from '@/components/mascot/springs';
import Button from '@/components/ui/Button';
import CoverImage from '@/components/ui/CoverImage';
import CoverMedia from '@/components/ui/CoverMedia';
import Icon, { type IconName } from '@/components/ui/Icon';
import ImagePlaceholder from '@/components/ui/ImagePlaceholder';
import { cn } from '@/lib/cn';
import type { RecipeStep } from '@/types/recipe';
import { isVideoUrl } from '@/utils/media';

// Ảnh trải hết bề rộng khung (trang tối đa 1280px).
const STEP_IMAGE_SIZES = '(min-width: 1280px) 1220px, 100vw';

type ViewMode = 'all' | 'single';

const VIEW_MODES: { value: ViewMode; icon: IconName }[] = [
  { value: 'all', icon: 'list' },
  { value: 'single', icon: 'gallery' },
];

// Kiểu xem người dùng chọn được nhớ trên trình duyệt (chỉ là tiện ích, đọc/ghi lỗi thì bỏ qua).
const VIEW_MODE_KEY = 'recipe-steps-view';

// Giữ trong bộ nhớ để vẫn đổi được kiểu xem khi trình duyệt chặn localStorage.
let currentViewMode: ViewMode | null = null;
const viewModeListeners = new Set<() => void>();

function readViewMode(): ViewMode {
  if (currentViewMode) return currentViewMode;
  try {
    const saved = window.localStorage.getItem(VIEW_MODE_KEY);
    currentViewMode = saved === 'single' ? 'single' : 'all';
  } catch {
    currentViewMode = 'all';
  }
  return currentViewMode;
}

function saveViewMode(mode: ViewMode) {
  currentViewMode = mode;
  try {
    window.localStorage.setItem(VIEW_MODE_KEY, mode);
  } catch {
    // Trình duyệt chặn lưu trữ: vẫn đổi kiểu xem, chỉ là không nhớ.
  }
  viewModeListeners.forEach((listener) => listener());
}

function subscribeViewMode(listener: () => void) {
  viewModeListeners.add(listener);
  return () => {
    viewModeListeners.delete(listener);
  };
}

// Ảnh hoặc video từng bước (S3); bước không có thì không hiện khung.
function stepImage(step: RecipeStep) {
  return step.coverImgUrl ?? null;
}

// Video thì phát tại chỗ (có nút điều khiển), ảnh thì như cũ.
function StepMedia({ src, alt }: { src: string; alt: string }) {
  const className = 'aspect-video w-full rounded-media';
  return isVideoUrl(src) ? (
    <CoverMedia variant='player' src={src} alt={alt} className={className} />
  ) : (
    <CoverImage src={src} alt={alt} sizes={STEP_IMAGE_SIZES} className={className} />
  );
}

// Số bước to (font tiêu đề) + mô tả cỡ lead, dễ đọc khi đứng bếp nhìn từ xa.
function StepText({ step }: { step: RecipeStep }) {
  const t = useTranslations('community.recipeDetail.steps');
  return (
    <div className='flex min-w-0 gap-4'>
      <span
        aria-hidden
        className='inline-flex size-11 shrink-0 items-center justify-center rounded-full bg-primary-tint font-heading text-h4 font-semibold text-primary-deep'
      >
        {step.stepOrder}
      </span>
      <p className='min-w-0 pt-1.5 text-lead wrap-break-word whitespace-pre-wrap text-ink'>
        <span className='sr-only'>{t('stepSr', { number: step.stepOrder })} </span>
        {step.description}
      </p>
    </div>
  );
}

// Ảnh trải hết bề rộng ở trên, chữ ở dưới dài ngang ảnh.
const STEP_LAYOUT = 'flex flex-col gap-5';

function ViewModeSwitch({ value, onChange }: { value: ViewMode; onChange: (mode: ViewMode) => void }) {
  const t = useTranslations('community.recipeDetail.steps');
  return (
    <div
      role='group'
      aria-label={t('viewModeLabel')}
      className='relative inline-grid grid-cols-2 rounded-full bg-surface-soft/60 p-1'
    >
      {/* Nền trượt dưới nút đang chọn (hai nút rộng bằng nhau nên dịch đúng 100%) */}
      <span aria-hidden className='pointer-events-none absolute inset-1'>
        <m.span
          className='block h-full w-1/2 rounded-full bg-card shadow-rest'
          initial={false}
          animate={{ x: value === 'single' ? '100%' : '0%' }}
          transition={SPRINGS.snappy}
        />
      </span>
      {VIEW_MODES.map((mode) => {
        const active = mode.value === value;
        return (
          <button
            key={mode.value}
            type='button'
            aria-pressed={active}
            onClick={() => onChange(mode.value)}
            className={cn(
              'relative inline-flex h-9 items-center justify-center gap-2 rounded-full px-4 text-body-sm font-medium transition-colors outline-none focus-visible:ring-2 focus-visible:ring-accent',
              active ? 'text-primary-deep' : 'text-ink-muted hover:text-ink',
            )}
          >
            <Icon name={mode.icon} className='size-4' />
            {t(`viewModes.${mode.value}`)}
          </button>
        );
      })}
    </div>
  );
}

// Kiểu 1: hiện hết các bước, mỗi bước ảnh to ở trên, chữ ở dưới.
function AllSteps({ steps }: { steps: RecipeStep[] }) {
  const t = useTranslations('community.recipeDetail.steps');
  return (
    <ol className='mt-6 flex flex-col divide-y divide-line'>
      {steps.map((step) => {
        const imageUrl = stepImage(step);
        return (
          <li key={step.id} className={cn(STEP_LAYOUT, 'py-8 first:pt-0 last:pb-0')}>
            {imageUrl && (
              <StepMedia src={imageUrl} alt={t('imageAlt', { number: step.stepOrder })} />
            )}
            <StepText step={step} />
          </li>
        );
      })}
    </ol>
  );
}

// Đang gõ chữ hoặc đang chỉnh video (phím ←/→ để tua) thì phím mũi tên không đổi bước.
function isTypingTarget(target: EventTarget | null) {
  if (!(target instanceof HTMLElement)) return false;
  return target.isContentEditable || ['INPUT', 'TEXTAREA', 'SELECT', 'VIDEO'].includes(target.tagName);
}

// Kiểu 2: mỗi lần một bước; bấm vào bước (hoặc "Bước tiếp", phím →) để sang bước sau.
function SingleStep({ steps }: { steps: RecipeStep[] }) {
  const t = useTranslations('community.recipeDetail.steps');
  const [index, setIndex] = useState(0);
  const panelRef = useRef<HTMLDivElement>(null);
  const total = steps.length;
  const step = steps[Math.min(index, total - 1)];
  const isFirst = index === 0;
  const isLast = index === total - 1;
  const imageUrl = stepImage(step);
  const hasAnyImage = steps.some((item) => stepImage(item) !== null);
  const progress = (index + 1) / total;

  const goTo = (next: number) => {
    const clamped = Math.max(0, Math.min(next, total - 1));
    if (clamped === index) return;
    setIndex(clamped);
    // Bước mới ngắn hơn bước cũ mà đầu khung đã cuộn khỏi màn hình thì kéo lên lại.
    const panel = panelRef.current;
    if (panel && panel.getBoundingClientRect().top < 0)
      panel.scrollIntoView({ block: 'start', behavior: 'smooth' });
  };

  // Tới bước cuối: Kiến bưng bánh ra, pháo giấy (tối đa 1 lần mỗi phiên, tắt khi giảm chuyển động).
  useEffect(() => {
    if (isLast) void celebrate('recipe-done');
  }, [isLast]);

  useEffect(() => {
    const onKeyDown = (event: KeyboardEvent) => {
      if (isTypingTarget(event.target) || event.altKey || event.ctrlKey || event.metaKey) return;
      if (event.key === 'ArrowRight') setIndex((current) => Math.min(current + 1, total - 1));
      if (event.key === 'ArrowLeft') setIndex((current) => Math.max(current - 1, 0));
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [total]);

  return (
    <div ref={panelRef} className='mt-5 flex scroll-mt-28 flex-col gap-6'>
      <div className='flex flex-col gap-1'>
        <p className='font-heading text-h4 font-semibold text-primary-deep' aria-live='polite'>
          {t('progress', { current: index + 1, total })}
        </p>
        {/* Thanh tiến độ: Kiến đi trên thanh tới bước hiện tại; bước cuối thì bưng bánh ra. */}
        {/* overflow-x-clip: lớp chạy của Kiến không được làm trang cuộn ngang */}
        <div className='relative overflow-x-clip pt-22'>
          <div className='h-2 overflow-hidden rounded-full bg-line'>
            <m.div
              className='h-full w-full origin-left rounded-full bg-primary'
              initial={false}
              animate={{ scaleX: progress }}
              transition={SPRINGS.travel}
            />
          </div>
          <m.div
            aria-hidden
            className='pointer-events-none absolute inset-x-10 bottom-2'
            initial={false}
            animate={{ x: `${progress * 100}%` }}
            transition={SPRINGS.travel}
          >
            <div className={cn('-translate-x-1/2', isLast ? 'w-20' : 'w-16')}>
              <Mascot
                pose={isLast ? 'cheer' : 'idle'}
                prop={isLast ? 'cake' : 'none'}
                expression={isLast ? 'star' : 'happy'}
                reaction={index > 0 && !isLast ? 'hop' : 'none'}
                reactionKey={index}
                size={isLast ? 80 : 64}
                className={cn('h-auto', isLast ? 'w-20' : 'w-16')}
              />
            </div>
          </m.div>
        </div>
      </div>

      {/* Điều hướng nằm trên ảnh, chữ ở cuối: mô tả dài cỡ nào thì ảnh và nút cũng không dịch chỗ. */}
      <div className='flex flex-wrap items-center justify-between gap-3'>
        <Button variant='outline' disabled={isFirst} onClick={() => goTo(index - 1)} className='max-sm:px-3'>
          <Icon name='chevron-left' className='size-4' />
          {t('previous')}
        </Button>

        <ol className='order-first flex w-full flex-wrap justify-center gap-2'>
          {steps.map((item, itemIndex) => (
            <li key={item.id}>
              <button
                type='button'
                onClick={() => goTo(itemIndex)}
                aria-label={t('goTo', { number: itemIndex + 1 })}
                aria-current={itemIndex === index ? 'step' : undefined}
                className={cn(
                  'inline-flex size-8 items-center justify-center rounded-full text-caption font-medium transition-colors outline-none focus-visible:ring-2 focus-visible:ring-accent',
                  itemIndex === index
                    ? 'bg-primary text-on-primary'
                    : itemIndex < index
                      ? 'bg-primary-tint text-primary-deep'
                      : 'border border-line bg-card text-ink-muted hover:bg-ink/5',
                )}
              >
                {itemIndex + 1}
              </button>
            </li>
          ))}
        </ol>

        {isLast ? (
          <Button variant='outline' onClick={() => goTo(0)} className='max-sm:px-3'>
            {/* Điện thoại: bỏ icon, lề hẹp để hai nút luôn vừa một hàng, ảnh bên dưới không bị đẩy xuống. */}
            <Icon name='rotate-ccw' className='size-4 max-sm:hidden' />
            {t('restart')}
          </Button>
        ) : (
          <Button onClick={() => goTo(index + 1)} className='max-sm:px-3'>
            {t('next')}
            <Icon name='chevron-right' className='size-4' />
          </Button>
        )}
      </div>

      {/* Bấm vào nội dung bước để sang bước sau (bàn phím dùng nút "Bước tiếp" hoặc phím →) */}
      <div onClick={() => goTo(index + 1)} className={cn(STEP_LAYOUT, !isLast && 'cursor-pointer')}>
        {imageUrl ? (
          <StepMedia key={step.id} src={imageUrl} alt={t('imageAlt', { number: step.stepOrder })} />
        ) : (
          // Bước không có ảnh nhưng bước khác có: giữ khung cùng cỡ để chữ luôn bắt đầu cùng một chỗ.
          hasAnyImage && <ImagePlaceholder iconSize='lg' className='aspect-video w-full rounded-media' />
        )}
        <p className='text-lead wrap-break-word whitespace-pre-wrap text-ink lg:text-h5 lg:font-normal'>
          {step.description}
        </p>
      </div>
    </div>
  );
}

type RecipeStepsProps = Readonly<{ steps: RecipeStep[] }>;

// Phần "Cách thực hiện": người xem tự chọn xem hết các bước hoặc từng bước một.
export default function RecipeSteps({ steps }: RecipeStepsProps) {
  const t = useTranslations('community.recipeDetail.steps');
  // Server luôn render "Tất cả bước"; trên trình duyệt đọc kiểu đã chọn lần trước.
  const mode = useSyncExternalStore(subscribeViewMode, readViewMode, () => 'all' as ViewMode);

  return (
    <div className='rounded-card bg-card p-5 shadow-rest sm:p-7'>
      <div className='flex flex-wrap items-center justify-between gap-3'>
        <h3 className='font-heading text-h3 font-semibold text-ink'>{t('title')}</h3>
        {steps.length > 1 && <ViewModeSwitch value={mode} onChange={saveViewMode} />}
      </div>
      {steps.length === 0 ? (
        <p className='mt-4 text-body-sm text-ink-muted'>{t('empty')}</p>
      ) : mode === 'single' && steps.length > 1 ? (
        <SingleStep steps={steps} />
      ) : (
        <AllSteps steps={steps} />
      )}
    </div>
  );
}
