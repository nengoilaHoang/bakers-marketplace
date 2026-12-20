import Mascot from '@/components/mascot/Mascot';
import MotionProvider from '@/components/mascot/MotionProvider';
import { SPRINGS } from '@/components/mascot/springs';
import type { MascotExpression } from '@/components/mascot/types';
import { isCustomerArea } from '@/components/site/area';
import { toastStore } from '@/hooks/toastStore';
import { m } from 'motion/react';
import { useTranslations } from 'next-intl';
import { useRouter } from 'next/router';
import { cn } from '@/lib/cn';
import { memo, useEffect, useRef, useState, useSyncExternalStore } from 'react';
import { createPortal } from 'react-dom';
import Icon from './Icon';

export type Toast = {
  id: string;
  type: 'warning' | 'error' | 'success' | 'info';
  message: string;
};

// Stable snapshot reference for SSR / hydration
const EMPTY_TOASTS: Toast[] = [];
const getServerSnapshot = () => EMPTY_TOASTS;

// Mặt Kiến theo loại toast (chỉ ở khu người dùng).
const MASCOT_FACE: Record<Toast['type'], MascotExpression> = {
  success: 'happy',
  info: 'smile',
  warning: 'worried',
  error: 'sad',
};

const ToastContainer = () => {
  const { pathname } = useRouter();
  const withMascot = isCustomerArea(pathname);
  const [mounted, setMounted] = useState(false);
  const containerRef = useRef<HTMLDivElement>(null);
  const toasts = useSyncExternalStore(
    toastStore.subscribe,
    toastStore.getSnapshot,
    getServerSnapshot,
  );

  useEffect(() => {
    queueMicrotask(() => setMounted(true));
  }, []);

  useEffect(() => {
    const el = containerRef.current;
    if (!el || typeof el.showPopover !== 'function') return;

    if (toasts.length > 0) {
      // Re-promote to the top of the browser's Top Layer (above <dialog>.showModal())
      if (el.matches(':popover-open')) {
        el.hidePopover();
      }
      el.showPopover();
    } else if (el.matches(':popover-open')) {
      el.hidePopover();
    }
  }, [mounted, toasts]);

  if (!mounted || typeof document === 'undefined') return null;

  // Điện thoại: toast rộng gần hết màn hình (w-100 bị chặn bởi max-w-full), sát đáy hơn.
  return createPortal(
    <div
      ref={containerRef}
      popover='manual'
      className='fixed inset-auto bottom-10 right-10 m-0 flex flex-col gap-5 border-0 bg-transparent p-0 max-w-[calc(100vw-2rem)] z-9999 overflow-visible max-sm:right-4 max-sm:bottom-4 max-sm:gap-3'
    >
      {toasts.map((toast) => (
        <ToastItem key={toast.id} toast={toast} withMascot={withMascot}></ToastItem>
      ))}
    </div>,
    document.body,
  );
};
interface ToastItemProps {
  toast: Toast;
  // Khu người dùng: đầu Kiến thay cho icon.
  withMascot: boolean;
}

const ToastItem = memo(function ToastItem({ toast, withMascot }: ToastItemProps) {
  const t = useTranslations('common.toast');
  const [mounted, setMounted] = useState(false);
  const itemRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const frame = requestAnimationFrame(() => setMounted(true));
    const timer = setTimeout(() => {
      setMounted(false);
    }, 5000);
    return () => {
      cancelAnimationFrame(frame);
      clearTimeout(timer);
    };
  }, []);

  useEffect(() => {
    const timer = setTimeout(() => {
      toastStore.removeToast(toast.id);
    }, 5300);
    return () => clearTimeout(timer);
  }, [toast.id]);

  const iconName = {
    error: 'circle-alert',
    success: 'check',
    info: 'info',
    warning: 'triangle-alert',
  } as const;

  const toastBgColor = {
    error: 'bg-danger',
    success: 'bg-success',
    info: 'bg-info',
    warning: 'bg-warning',
  } as const;

  const toastBorderColor = {
    error: 'border-danger-border',
    success: 'border-success-border',
    info: 'border-info-border',
    warning: 'border-warning-border',
  } as const;

  const toastTextColor = {
    error: 'text-danger',
    success: 'text-success',
    info: 'text-info',
    warning: 'text-warning',
  } as const;

  return (
    <div
      ref={itemRef}
      className={cn(
        'relative flex flex-row items-center justify-center min-w-0 w-100 max-w-full rounded-box overflow-hidden border',
        // Khu người dùng: viền theo màu loại + bóng mềm, không thanh màu bên trái.
        withMascot ? cn('bg-card shadow-lift', toastBorderColor[toast.type]) : 'border-line bg-white',
        'transition-all duration-300 ease-out transform',
        mounted ? 'translate-x-0 opacity-100' : 'translate-x-full opacity-0',
      )}
    >
      {!withMascot && (
        <div
          className={cn('w-2 shrink-0 self-stretch', toastBgColor[toast.type])}
        />
      )}

      <span className='flex flex-1 flex-row items-center gap-4 py-4 px-4 pr-10'>
        {withMascot ? (
          <MotionProvider>
            <m.span
              className='shrink-0'
              // Lỗi: Kiến buồn, hiện ra êm, không nảy.
              initial={{ scale: toast.type === 'error' ? 0.85 : 0, opacity: 0 }}
              animate={{ scale: 1, opacity: 1 }}
              transition={toast.type === 'error' ? { duration: 0.15, delay: 0.08 } : { ...SPRINGS.pop, delay: 0.08 }}
            >
              <Mascot
                framing='head'
                size={40}
                expression={MASCOT_FACE[toast.type]}
                reaction={toast.type === 'info' ? 'tilt' : 'none'}
                idle={false}
                className='block'
              />
            </m.span>
          </MotionProvider>
        ) : (
          <Icon
            name={iconName[toast.type]}
            className={cn('size-5 shrink-0', toastTextColor[toast.type])}
          />
        )}
        <span className='flex-1 text-body-sm text-ink inline-block line-clamp-2'>
          {toast.message}
        </span>
      </span>
      <button
        type='button'
        onClick={() => toastStore.removeToast(toast.id)}
        className='absolute top-3 right-3 text-ink-muted hover:text-ink transition-colors'
        aria-label={t('close')}
      >
        <Icon name='close' className='size-4'></Icon>
      </button>
    </div>
  );
});

export default ToastContainer;
