import { useLocale, useTranslations } from 'next-intl';
import { useRouter } from 'next/router';
import { useEffect, useId, useLayoutEffect, useRef, useState } from 'react';
import { createPortal } from 'react-dom';

import Button from '@/components/ui/Button';
import Icon from '@/components/ui/Icon';
import IconButton from '@/components/ui/IconButton';
import { cn } from '@/lib/cn';

import { finishTour, goToStep, stopTour, useActiveTour } from './tourStore';
import { findTour, type TourStep } from './vendorTours';

// Khoảng hở quanh vùng được khoanh, khoảng cách thẻ tới vùng đó, lề màn hình.
const PAD = 8;
// Khoảng thụt vào trong khi khoanh vùng lớn, và khoảng chừa với mép màn hình
const INSET = 6;
const GAP = 14;
const EDGE = 16;
const CARD_WIDTH = 360;
// Trang tải dữ liệu xong mới có phần tử: chờ tối đa chừng này rồi hiện thẻ giữa màn hình.
const FIND_TIMEOUT_MS = 5000;

type Box = { top: number; left: number; width: number; height: number };

function currentPath(asPath: string) {
  return asPath.split(/[?#]/)[0] || '/';
}

function isVisible(element: Element) {
  const rect = element.getBoundingClientRect();
  // visibility: menu khu quản lý nằm trong ngăn kéo đang đóng (màn hình hẹp) vẫn có kích thước nhưng bị ẩn.
  return rect.width > 0 && rect.height > 0 && getComputedStyle(element).visibility !== 'hidden';
}

// Màn hình hẹp: phần tử cần chỉ nằm trong ngăn kéo điều hướng đang đóng → khoanh nút mở menu thay vào.
function drawerButtonFor(element: Element): HTMLElement | null {
  const drawer = element.closest<HTMLElement>('[data-tour="dashboard-sidebar"]');
  if (!drawer?.id) return null;
  return (
    Array.from(document.querySelectorAll<HTMLElement>('[aria-controls]')).find(
      (candidate) => candidate.getAttribute('aria-controls') === drawer.id && isVisible(candidate),
    ) ?? null
  );
}

function findTarget(step: TourStep): HTMLElement | null {
  if (!step.target) return null;
  const selectors = typeof step.target === 'string' ? [step.target] : step.target;
  for (const selector of selectors) {
    const matches = Array.from(document.querySelectorAll<HTMLElement>(selector));
    const match = matches.find(isVisible);
    if (match) {
      const area = step.highlight ? match.closest<HTMLElement>(step.highlight) : null;
      return area ?? match;
    }
    for (const hidden of matches) {
      const button = drawerButtonFor(hidden);
      if (button) return button;
    }
  }
  return null;
}

// Cuộn khung chứa gần nhất (dọc: vùng nội dung tự cuộn; ngang: menu cuộn ngang trên mobile) để phần tử
// nằm trong tầm nhìn. Không dùng scrollIntoView: nó cuộn cả khung overflow-hidden và làm lệch bố cục trang.
function scrollableParent(element: HTMLElement, axis: 'x' | 'y') {
  let node = element.parentElement;
  while (node) {
    const style = getComputedStyle(node);
    const overflow = axis === 'y' ? style.overflowY : style.overflowX;
    const scrollable = axis === 'y' ? node.scrollHeight > node.clientHeight : node.scrollWidth > node.clientWidth;
    if ((overflow === 'auto' || overflow === 'scroll') && scrollable) return node;
    node = node.parentElement;
  }
  return null;
}

function scrollIntoFocus(element: HTMLElement) {
  const rect = element.getBoundingClientRect();

  const row = scrollableParent(element, 'x');
  if (row) {
    const view = row.getBoundingClientRect();
    if (rect.left < view.left || rect.right > view.right) {
      row.scrollBy({ left: rect.left + rect.width / 2 - (view.left + view.width / 2), behavior: 'smooth' });
    }
  }

  const column = scrollableParent(element, 'y');
  const view = column
    ? column.getBoundingClientRect()
    : { top: 0, bottom: window.innerHeight, height: window.innerHeight };
  if (rect.top >= view.top + PAD && rect.bottom <= view.bottom - PAD) return;
  const offset =
    rect.height > view.height - 2 * EDGE ? rect.top - view.top - EDGE : rect.top + rect.height / 2 - (view.top + view.height / 2);
  (column ?? window).scrollBy({ top: offset, behavior: 'smooth' });
}

function sameBox(a: Box | null, b: Box | null) {
  return a === b || (!!a && !!b && a.top === b.top && a.left === b.left && a.width === b.width && a.height === b.height);
}

const clamp = (value: number, min: number, max: number) => Math.min(Math.max(value, min), Math.max(min, max));

type Placement = 'top' | 'bottom' | 'left' | 'right' | 'center';

// Đặt thẻ ở phía còn đủ chỗ: dưới, trên, phải, trái; không đủ thì đè lên phần dưới màn hình.
function placeCard(hole: Box | null, card: { width: number; height: number }) {
  const vw = window.innerWidth;
  const vh = window.innerHeight;
  if (!hole) {
    return { placement: 'center' as Placement, top: (vh - card.height) / 2, left: (vw - card.width) / 2, arrow: 0 };
  }
  const bottom = hole.top + hole.height;
  const right = hole.left + hole.width;
  const centerX = hole.left + hole.width / 2;
  const centerY = hole.top + hole.height / 2;
  const left = clamp(centerX - card.width / 2, EDGE, vw - card.width - EDGE);
  const top = clamp(centerY - card.height / 2, EDGE, vh - card.height - EDGE);

  if (vh - bottom >= card.height + GAP + EDGE) {
    return { placement: 'bottom' as Placement, top: bottom + GAP, left, arrow: centerX - left };
  }
  if (hole.top >= card.height + GAP + EDGE) {
    return { placement: 'top' as Placement, top: hole.top - GAP - card.height, left, arrow: centerX - left };
  }
  if (vw - right >= card.width + GAP + EDGE) {
    return { placement: 'right' as Placement, top, left: right + GAP, arrow: centerY - top };
  }
  if (hole.left >= card.width + GAP + EDGE) {
    return { placement: 'left' as Placement, top, left: hole.left - GAP - card.width, arrow: centerY - top };
  }
  return { placement: 'center' as Placement, top: vh - card.height - EDGE, left, arrow: 0 };
}

const ARROW_SIDE: Record<Exclude<Placement, 'center'>, string> = {
  bottom: '-top-1.5',
  top: '-bottom-1.5',
  right: '-left-1.5',
  left: '-right-1.5',
};

// Tour hướng dẫn: phủ tối màn hình, khoanh vùng cần chú ý và hiện thẻ giải thích cạnh đó.
// Gắn một lần ở _app; chỉ hiện khi có tour đang chạy (bắt đầu từ trang Hướng dẫn).
export default function TourOverlay() {
  const locale = useLocale();
  const active = useActiveTour();
  const tour = active ? findTour(active.id, locale) : undefined;
  const step = tour?.steps[active?.step ?? 0];

  if (!active || !tour || !step) return null;
  return createPortal(
    <TourStepView key={`${tour.id}-${active.step}`} index={active.step} total={tour.steps.length} tourTitle={tour.title} step={step} />,
    document.body,
  );
}

function TourStepView({
  index,
  total,
  tourTitle,
  step,
}: Readonly<{ index: number; total: number; tourTitle: string; step: TourStep }>) {
  const t = useTranslations('vendorHelp.tour');
  const router = useRouter();
  const titleId = useId();
  const bodyId = useId();
  const cardRef = useRef<HTMLDivElement>(null);
  const nextRef = useRef<HTMLButtonElement>(null);
  const [target, setTarget] = useState<HTMLElement | null>(null);
  const [searching, setSearching] = useState(Boolean(step.target));
  const [hole, setHole] = useState<Box | null>(null);
  const [cardSize, setCardSize] = useState({ width: CARD_WIDTH, height: 220 });
  const onPage = router.isReady && currentPath(router.asPath) === step.path;
  const isLast = index === total - 1;

  // Bước nằm ở trang khác: chuyển trang trước.
  useEffect(() => {
    if (router.isReady && !onPage) void router.push(step.path);
  }, [onPage, router, step.path]);

  // Đợi phần tử xuất hiện (trang có thể đang tải dữ liệu), rồi cuộn nó vào giữa màn hình.
  useEffect(() => {
    if (!onPage || !step.target) return;
    const startedAt = Date.now();
    let timer: number | undefined;
    const look = () => {
      const found = findTarget(step);
      if (found) {
        scrollIntoFocus(found);
        setTarget(found);
        setSearching(false);
      } else if (Date.now() - startedAt > FIND_TIMEOUT_MS) {
        setSearching(false);
      } else {
        timer = window.setTimeout(look, 150);
      }
    };
    timer = window.setTimeout(look, 0);
    return () => window.clearTimeout(timer);
  }, [onPage, step]);

  // Bám theo vị trí phần tử mỗi khung hình (cuộn, đổi cỡ, khung đang mở ra…).
  useEffect(() => {
    if (!target) return;
    let frame = 0;
    const track = () => {
      if (!target.isConnected) {
        setHole(null);
        return;
      }
      const rect = target.getBoundingClientRect();
      const vw = window.innerWidth;
      const vh = window.innerHeight;
      // Cột cao (thanh menu bên trái) nằm sát mép màn hình và sát ngay dưới header: nới ra ngoài sẽ đè
      // lên logo và bị cắt lệch một bên, nên khoanh thụt vào trong cho đều bốn cạnh. Vùng rộng nhưng thấp
      // (tiêu đề trang) vẫn nới ra ngoài, thụt vào sẽ cắt ngang chữ.
      const pad = rect.height > vh * 0.5 ? -INSET : PAD;
      const top = clamp(rect.top - pad, INSET, vh - INSET);
      const left = clamp(rect.left - pad, INSET, vw - INSET);
      const next = {
        top,
        left,
        width: Math.max(0, Math.min(rect.right + pad, vw - INSET) - left),
        height: Math.max(0, Math.min(rect.bottom + pad, vh - INSET) - top),
      };
      setHole((prev) => (sameBox(prev, next) ? prev : next));
      frame = requestAnimationFrame(track);
    };
    frame = requestAnimationFrame(track);
    return () => cancelAnimationFrame(frame);
  }, [target]);

  // Đo thẻ để đặt vị trí cho vừa màn hình.
  useLayoutEffect(() => {
    const card = cardRef.current;
    if (!card) return;
    const observer = new ResizeObserver(() => {
      const { width, height } = card.getBoundingClientRect();
      setCardSize((prev) => (prev.width === width && prev.height === height ? prev : { width, height }));
    });
    observer.observe(card);
    return () => observer.disconnect();
  }, []);

  const next = () => (isLast ? finishTour() : goToStep(index + 1));
  const back = () => goToStep(index - 1);

  // Bàn phím: mũi tên để chuyển bước, Esc để thoát.
  useEffect(() => {
    const onKey = (event: KeyboardEvent) => {
      if (event.key === 'Escape') stopTour();
      else if (event.key === 'ArrowRight') next();
      else if (event.key === 'ArrowLeft' && index > 0) back();
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  });

  const ready = onPage && !searching;
  useEffect(() => {
    if (ready) nextRef.current?.focus({ preventScroll: true });
  }, [ready]);

  const spotlight = target ? hole : null;
  const cardWidth = Math.min(CARD_WIDTH, window.innerWidth - EDGE * 2);
  const position = placeCard(spotlight, cardSize);

  return (
    <div data-theme='dashboard' className='fixed inset-0 z-60 font-body text-ink'>
      {/* Chặn bấm vào trang phía sau; vùng tối là bóng của khung khoanh, nên khi chưa có khung thì tự phủ tối */}
      <div className={cn('absolute inset-0', !spotlight && 'bg-neutral-950/60')} aria-hidden />

      {spotlight && (
        <div
          aria-hidden
          className='pointer-events-none absolute rounded-box shadow-spotlight ring-2 ring-accent transition-all duration-300 ease-out motion-reduce:transition-none'
          style={spotlight}
        />
      )}

      <div
        ref={cardRef}
        role='dialog'
        aria-modal='true'
        aria-labelledby={titleId}
        aria-describedby={bodyId}
        className={cn(
          'absolute flex flex-col gap-3 rounded-panel bg-surface p-5 shadow-raised transition-[top,left,opacity] duration-300 ease-out motion-reduce:transition-none',
          ready ? 'opacity-100' : 'opacity-0',
        )}
        style={{ top: position.top, left: position.left, width: cardWidth }}
      >
        {position.placement !== 'center' && (
          <span
            aria-hidden
            className={cn('absolute size-3 rotate-45 bg-surface', ARROW_SIDE[position.placement])}
            style={
              position.placement === 'top' || position.placement === 'bottom'
                ? { left: clamp(position.arrow - 6, 18, cardSize.width - 30) }
                : { top: clamp(position.arrow - 6, 18, cardSize.height - 30) }
            }
          />
        )}

        <div className='flex items-start justify-between gap-3'>
          <p className='pt-1 text-caption font-medium tracking-wide text-ink-muted uppercase'>
            {tourTitle} · {index + 1}/{total}
          </p>
          <IconButton label={t('exit')} variant='ghost' size='sm' onClick={stopTour} className='-mt-1 -mr-2'>
            <Icon name='close' className='size-4' />
          </IconButton>
        </div>

        <div>
          <h2 id={titleId} className='font-heading text-h5 font-semibold text-ink'>
            {step.title}
          </h2>
          <p id={bodyId} className='mt-1.5 text-body-sm text-ink-muted'>
            {step.body}
          </p>
        </div>

        <div className='flex gap-1' aria-hidden>
          {Array.from({ length: total }, (_, i) => (
            <span key={i} className={cn('h-1 flex-1 rounded-full', i <= index ? 'bg-accent' : 'bg-line')} />
          ))}
        </div>

        <div className='flex items-center justify-between gap-2 pt-1'>
          {isLast ? (
            <span />
          ) : (
            <Button variant='ghost' size='sm' onClick={stopTour}>
              {t('skip')}
            </Button>
          )}
          <div className='flex gap-2'>
            {index > 0 && (
              <Button variant='outline' size='sm' onClick={back}>
                <Icon name='chevron-left' className='size-4' />
                {t('back')}
              </Button>
            )}
            <Button ref={nextRef} size='sm' onClick={next}>
              {isLast ? t('finish') : t('next')}
              {!isLast && <Icon name='chevron-right' className='size-4' />}
            </Button>
          </div>
        </div>
      </div>
    </div>
  );
}
