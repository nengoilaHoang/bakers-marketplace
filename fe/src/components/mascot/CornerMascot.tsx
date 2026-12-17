import { AnimatePresence, m } from 'motion/react';
import { useTranslations } from 'next-intl';
import { useRouter } from 'next/router';
import { useEffect, useRef, useState, useSyncExternalStore } from 'react';

import Icon from '@/components/ui/Icon';
import { toastStore } from '@/hooks/toastStore';
import { isQuietPath } from '@/components/site/area';
import { cn } from '@/lib/cn';

import Mascot, { type MascotReaction } from './Mascot';
import MascotBubble from './MascotBubble';
import { SPRINGS } from './springs';
import { pickTip } from './tips';
import { updateMascotPrefs, useMascotPrefs } from './useMascotPrefs';
import { usePageVisible } from './usePageVisible';

const BUBBLE_MS = 4500;
const TRICK_EVERY_MS = 45_000;
const QUIET_MS = 8_000;
const TRICKS: MascotReaction[] = ['hop', 'nod', 'wave-once', 'giggle', 'tilt'];

const noopSubscribe = () => () => {};
const useIsClient = () => useSyncExternalStore(noopSubscribe, () => true, () => false);

// Kiến lui xuống khi có hộp thoại (modal) đang mở, hoặc trang tự đánh dấu cần yên lặng
// bằng thuộc tính data-mascot-quiet (vd đơn bị huỷ / từ chối).
function useDialogOrQuiet(): boolean {
  const [open, setOpen] = useState(false);
  useEffect(() => {
    const check = () => setOpen(!!document.querySelector('dialog[open], [role=dialog]:not([hidden]), [data-mascot-quiet]'));
    const observer = new MutationObserver(check);
    observer.observe(document.body, {
      subtree: true,
      childList: true,
      attributes: true,
      attributeFilter: ['open', 'hidden', 'role', 'data-mascot-quiet'],
    });
    check();
    return () => observer.disconnect();
  }, []);
  return open;
}

const NO_TOASTS: never[] = [];

// Ngày theo giờ máy người dùng (không theo UTC) để đếm "3 mẹo mỗi ngày".
const today = () => {
  const d = new Date();
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
};

// Kiến Thợ ở góc phải dưới: chào lần đầu, bấm để nghe mẹo theo trang, thu nhỏ hoặc ẩn hẳn.
export default function CornerMascot() {
  const t = useTranslations('mascot');
  const isClient = useIsClient();
  const { pathname } = useRouter();
  const prefs = useMascotPrefs();
  const dialogOrQuiet = useDialogOrQuiet();
  const visible = usePageVisible();
  const toasts = useSyncExternalStore(toastStore.subscribe, toastStore.getSnapshot, () => NO_TOASTS);

  const [bubble, setBubble] = useState<{ text: string; key: number } | null>(null);
  const [reaction, setReaction] = useState<{ name: MascotReaction; key: number }>({ name: 'none', key: 0 });
  const [hovered, setHovered] = useState(false);
  // Đang trỏ chuột / focus vào bong bóng thì giữ bong bóng (kịp bấm "Ẩn Kiến").
  const [holdBubble, setHoldBubble] = useState(false);
  // Sang trang khác thì bỏ bong bóng của trang cũ (mẫu điều chỉnh state khi prop đổi).
  const [bubblePath, setBubblePath] = useState(pathname);
  if (bubblePath !== pathname) {
    setBubblePath(pathname);
    setBubble(null);
  }
  const lastTrick = useRef(0);
  const lastActivity = useRef(0);

  const react = (name: MascotReaction) => setReaction((r) => ({ name, key: r.key + 1 }));
  const say = (text: string) => setBubble((b) => ({ text, key: (b?.key ?? 0) + 1 }));

  const away = isQuietPath(pathname) || dialogOrQuiet || toasts.length > 0;
  const active = isClient && prefs.mode === 'shown' && !away;

  // Bong bóng tự tắt sau 4.5s
  useEffect(() => {
    if (!bubble || holdBubble) return;
    const timer = setTimeout(() => setBubble(null), BUBBLE_MS);
    return () => clearTimeout(timer);
  }, [bubble, holdBubble]);

  // Lời chào lần đầu (sau 3s)
  useEffect(() => {
    if (!active || prefs.greeted) return;
    const timer = setTimeout(() => {
      say(t('corner.greeting'));
      setReaction((r) => ({ name: 'wave-once', key: r.key + 1 }));
      updateMascotPrefs((p) => ({ ...p, greeted: true }));
    }, 3000);
    return () => clearTimeout(timer);
  }, [active, prefs.greeted, t]);

  // Trò vặt khi người dùng ngồi yên: tối đa 1 lần/45s, chỉ khi không gõ/cuộn ≥ 8s.
  useEffect(() => {
    if (!active || !visible) return;
    const mark = () => {
      lastActivity.current = Date.now();
    };
    mark();
    lastTrick.current = Date.now();
    const events = ['keydown', 'scroll', 'pointerdown', 'wheel'] as const;
    events.forEach((e) => window.addEventListener(e, mark, { passive: true }));
    const timer = setInterval(() => {
      const now = Date.now();
      if (now - lastActivity.current < QUIET_MS || now - lastTrick.current < TRICK_EVERY_MS) return;
      lastTrick.current = now;
      setReaction((r) => ({ name: TRICKS[Math.floor(Math.random() * TRICKS.length)], key: r.key + 1 }));
    }, 2000);
    return () => {
      events.forEach((e) => window.removeEventListener(e, mark));
      clearInterval(timer);
    };
  }, [active, visible]);

  if (!isClient || prefs.mode === 'hidden') return null;

  const onClick = () => {
    react('giggle');
    const { tip, next } = pickTip(pathname, prefs, today());
    if (tip) {
      updateMascotPrefs(() => next);
      say(t(`tips.${tip}`));
    } else {
      // Hết mẹo vẫn hiện bong bóng ngắn để người dùng còn chỗ bấm "Ẩn Kiến".
      say(t('corner.noTip'));
    }
  };

  const minimized = prefs.mode === 'minimized';

  return (
    <div className='pointer-events-none fixed right-3 bottom-0 z-20 flex flex-col items-end sm:right-5'>
      <AnimatePresence>
        {active && bubble && (
          <MascotBubble
            key={bubble.key}
            className='pointer-events-auto mr-2 mb-1'
            onPointerEnter={() => setHoldBubble(true)}
            onPointerLeave={() => setHoldBubble(false)}
            onFocus={() => setHoldBubble(true)}
            onBlur={() => setHoldBubble(false)}
          >
            <p>{bubble.text}</p>
            <button
              type='button'
              onClick={() => {
                setBubble(null);
                updateMascotPrefs((p) => ({ ...p, mode: 'hidden' }));
              }}
              className='mt-1.5 rounded-control text-caption font-semibold text-ink-muted underline-offset-4 outline-none hover:text-ink hover:underline focus-visible:ring-2 focus-visible:ring-accent'
            >
              {t('corner.hide')}
            </button>
          </MascotBubble>
        )}
      </AnimatePresence>

      <m.div
        className='relative'
        inert={away}
        initial={{ y: 140 }}
        animate={{ y: away ? 140 : minimized ? '62%' : 0 }}
        transition={{ ...SPRINGS.pop, delay: active ? 0.6 : 0 }}
      >
        {minimized ? (
          <button
            type='button'
            aria-label={t('corner.show')}
            onClick={() => updateMascotPrefs((p) => ({ ...p, mode: 'shown' }))}
            className='pointer-events-auto block rounded-full outline-none focus-visible:ring-2 focus-visible:ring-accent'
          >
            <Mascot size={64} idle={false} className='h-auto w-16' />
          </button>
        ) : (
          <>
            <button
              type='button'
              aria-label={t('corner.tipButton')}
              onClick={onClick}
              onPointerEnter={() => {
                setHovered(true);
                react('wave-once');
              }}
              onPointerLeave={() => setHovered(false)}
              className='pointer-events-auto block rounded-full pb-2 outline-none focus-visible:ring-2 focus-visible:ring-accent'
            >
              <Mascot
                // Nút bao ngoài đã tự xử lý di chuột/bấm (vẫy tay, mở mẹo).
                interactive={false}
                size={84}
                expression={bubble ? 'happy' : 'smile'}
                track={hovered ? 'pointer' : null}
                reaction={reaction.name}
                reactionKey={reaction.key}
                idle={active}
                // Điện thoại: nhỏ hơn để ít che nội dung (vùng bấm vẫn ≥ 44px nhờ pb-2 của nút)
                className='h-auto w-13 sm:w-21'
              />
            </button>
            <button
              type='button'
              aria-label={t('corner.minimize')}
              onClick={() => {
                setBubble(null);
                updateMascotPrefs((p) => ({ ...p, mode: 'minimized' }));
              }}
              className={cn(
                'pointer-events-auto absolute -top-1 -left-2 grid size-6 place-items-center rounded-full border border-line bg-card text-ink-muted shadow-rest outline-none',
                'hover:text-ink focus-visible:ring-2 focus-visible:ring-accent',
              )}
            >
              <Icon name='minus' className='size-3.5' />
            </button>
          </>
        )}
      </m.div>
    </div>
  );
}
