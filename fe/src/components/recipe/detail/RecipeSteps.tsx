import { useEffect, useRef, useState, useSyncExternalStore } from 'react';

import Button from '@/components/ui/Button';
import CoverImage from '@/components/ui/CoverImage';
import Icon, { type IconName } from '@/components/ui/Icon';
import { cn } from '@/lib/cn';
import type { RecipeStep } from '@/types/recipe';

// Ảnh mẫu (public/images) để xem trước giao diện ảnh từng bước. Khi BE trả `step.coverImgUrl`
// (ảnh trên S3) thì dùng ảnh thật; bước không có ảnh thì bỏ hằng này để không hiện ảnh.
const STEP_SAMPLE_IMAGE = '/images/recipe-step-sample.jpg';
const STEP_IMAGE_SIZES = '(min-width: 1024px) 860px, 100vw';

type ViewMode = 'all' | 'single';

const VIEW_MODES: { value: ViewMode; label: string; icon: IconName }[] = [
  { value: 'all', label: 'Tất cả bước', icon: 'list' },
  { value: 'single', label: 'Từng bước', icon: 'gallery' },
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

function stepImage(step: RecipeStep) {
  return step.coverImgUrl ?? STEP_SAMPLE_IMAGE;
}

function StepText({ step }: { step: RecipeStep }) {
  return (
    <div className='flex min-w-0 gap-4'>
      <span className='shrink-0 text-h5 font-medium text-ink'>Bước {step.stepOrder}.</span>
      <p className='text-body wrap-break-word whitespace-pre-wrap text-ink-muted'>{step.description}</p>
    </div>
  );
}

function ViewModeSwitch({ value, onChange }: { value: ViewMode; onChange: (mode: ViewMode) => void }) {
  return (
    <div
      role='group'
      aria-label='Kiểu hiển thị các bước'
      className='inline-flex rounded-full border border-line p-1'
    >
      {VIEW_MODES.map((mode) => {
        const active = mode.value === value;
        return (
          <button
            key={mode.value}
            type='button'
            aria-pressed={active}
            onClick={() => onChange(mode.value)}
            className={cn(
              'inline-flex h-9 items-center gap-2 rounded-full px-4 text-body-sm font-medium transition-colors outline-none focus-visible:ring-2 focus-visible:ring-accent',
              active ? 'bg-primary text-on-primary' : 'text-ink-muted hover:bg-ink/5 hover:text-ink',
            )}
          >
            <Icon name={mode.icon} className='size-4' />
            {mode.label}
          </button>
        );
      })}
    </div>
  );
}

// Kiểu 1: hiện hết các bước, ảnh to nằm dưới chữ.
function AllSteps({ steps }: { steps: RecipeStep[] }) {
  return (
    <ol className='mt-4 divide-y divide-line border-b border-line'>
      {steps.map((step) => {
        const imageUrl = stepImage(step);
        return (
          <li key={step.id} className='flex flex-col gap-4 py-5'>
            <StepText step={step} />
            {imageUrl && (
              <CoverImage
                src={imageUrl}
                alt={`Ảnh minh hoạ bước ${step.stepOrder}`}
                sizes={STEP_IMAGE_SIZES}
                className='aspect-video w-full rounded-media'
              />
            )}
          </li>
        );
      })}
    </ol>
  );
}

function isTypingTarget(target: EventTarget | null) {
  if (!(target instanceof HTMLElement)) return false;
  return target.isContentEditable || ['INPUT', 'TEXTAREA', 'SELECT'].includes(target.tagName);
}

// Kiểu 2: mỗi lần một bước; bấm vào bước (hoặc "Bước tiếp", phím →) để sang bước sau.
function SingleStep({ steps }: { steps: RecipeStep[] }) {
  const [index, setIndex] = useState(0);
  const panelRef = useRef<HTMLDivElement>(null);
  const total = steps.length;
  const step = steps[Math.min(index, total - 1)];
  const isFirst = index === 0;
  const isLast = index === total - 1;
  const imageUrl = stepImage(step);

  const goTo = (next: number) => {
    const clamped = Math.max(0, Math.min(next, total - 1));
    if (clamped === index) return;
    setIndex(clamped);
    // Bước mới ngắn hơn bước cũ mà đầu khung đã cuộn khỏi màn hình thì kéo lên lại.
    const panel = panelRef.current;
    if (panel && panel.getBoundingClientRect().top < 0)
      panel.scrollIntoView({ block: 'start', behavior: 'smooth' });
  };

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
    <div ref={panelRef} className='mt-4 flex scroll-mt-24 flex-col gap-5'>
      <div className='flex flex-col gap-2'>
        <p className='text-body-sm font-medium text-ink' aria-live='polite'>
          Bước {index + 1} / {total}
        </p>
        <div className='h-1.5 overflow-hidden rounded-full bg-line'>
          {/* Độ rộng tính lúc chạy (phần trăm tiến độ) */}
          <div
            className='h-full rounded-full bg-primary transition-all'
            style={{ width: `${((index + 1) / total) * 100}%` }}
          />
        </div>
      </div>

      {/* Bấm vào nội dung bước để sang bước sau (bàn phím dùng nút "Bước tiếp" hoặc phím →) */}
      <div
        key={step.id}
        onClick={() => goTo(index + 1)}
        className={cn('flex flex-col gap-4', !isLast && 'cursor-pointer')}
      >
        <StepText step={step} />
        {imageUrl && (
          <CoverImage
            src={imageUrl}
            alt={`Ảnh minh hoạ bước ${step.stepOrder}`}
            sizes={STEP_IMAGE_SIZES}
            className='aspect-video w-full rounded-media'
          />
        )}
      </div>

      <div className='flex flex-wrap items-center justify-between gap-3 border-t border-line pt-5'>
        <Button variant='outline' disabled={isFirst} onClick={() => goTo(index - 1)}>
          <Icon name='chevron-left' className='size-4' />
          Bước trước
        </Button>

        <ol className='order-last flex w-full flex-wrap justify-center gap-2 sm:order-none sm:w-auto'>
          {steps.map((item, itemIndex) => (
            <li key={item.id}>
              <button
                type='button'
                onClick={() => goTo(itemIndex)}
                aria-label={`Đến bước ${itemIndex + 1}`}
                aria-current={itemIndex === index ? 'step' : undefined}
                className={cn(
                  'inline-flex size-8 items-center justify-center rounded-full text-caption font-medium transition-colors outline-none focus-visible:ring-2 focus-visible:ring-accent',
                  itemIndex === index
                    ? 'bg-primary text-on-primary'
                    : itemIndex < index
                      ? 'bg-primary-soft text-ink'
                      : 'border border-line text-ink-muted hover:bg-ink/5',
                )}
              >
                {itemIndex + 1}
              </button>
            </li>
          ))}
        </ol>

        {isLast ? (
          <Button variant='outline' onClick={() => goTo(0)}>
            <Icon name='rotate-ccw' className='size-4' />
            Xem lại từ đầu
          </Button>
        ) : (
          <Button onClick={() => goTo(index + 1)}>
            Bước tiếp
            <Icon name='chevron-right' className='size-4' />
          </Button>
        )}
      </div>
    </div>
  );
}

type RecipeStepsProps = Readonly<{ steps: RecipeStep[] }>;

// Phần "Cách thực hiện": người xem tự chọn xem hết các bước hoặc từng bước một.
export default function RecipeSteps({ steps }: RecipeStepsProps) {
  // Server luôn render "Tất cả bước"; trên trình duyệt đọc kiểu đã chọn lần trước.
  const mode = useSyncExternalStore(subscribeViewMode, readViewMode, () => 'all' as ViewMode);

  return (
    <div>
      <div className='flex flex-wrap items-center justify-between gap-3'>
        <h3 className='text-h3 font-medium text-ink'>Cách thực hiện</h3>
        {steps.length > 1 && <ViewModeSwitch value={mode} onChange={saveViewMode} />}
      </div>
      {steps.length === 0 ? (
        <p className='mt-4 text-body-sm font-light text-ink-muted'>Chưa có hướng dẫn thực hiện.</p>
      ) : mode === 'single' && steps.length > 1 ? (
        <SingleStep steps={steps} />
      ) : (
        <AllSteps steps={steps} />
      )}
    </div>
  );
}
