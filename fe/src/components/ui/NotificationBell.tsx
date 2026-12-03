import Link from 'next/link';
import { useRouter } from 'next/router';
import { Bell } from 'lucide-react';
import { useEffect, useRef, useState } from 'react';
import { useDropdown } from '@/hooks/useDropdown';
import { useInbox } from '@/hooks/notifications/NotificationsProvider';
import IconButton from './IconButton';
import Alert from './Alert';

export default function NotificationBell() {
  const inbox = useInbox();
  const router = useRouter();
  const { ref, isOpen, toggle, close } = useDropdown();
  const [expanded, setExpanded] = useState(false);
  const sentinel = useRef<HTMLDivElement>(null);
  const load = useRef(inbox?.more);
  useEffect(() => { load.current = inbox?.more; }, [inbox?.more]);
  const canLoad =
    isOpen && expanded && !!inbox?.nextCursor && !inbox.loading && !inbox.error;
  useEffect(() => {
    if (!canLoad || !sentinel.current) return;
    const observer = new IntersectionObserver((entries) => {
      if (entries.some((entry) => entry.isIntersecting)) void load.current?.();
    });
    observer.observe(sentinel.current);
    return () => observer.disconnect();
  }, [canLoad]);
  if (!inbox) return null;
  const { unreadCount, items, error, connected, loading, nextCursor } = inbox;
  return (
    <div ref={ref} className='sm:relative'>
      <IconButton
        variant='ghost'
        className='relative'
        label={`Thông báo (${unreadCount} chưa đọc)`}
        aria-expanded={isOpen}
        onClick={() => {
          if (!isOpen) {
            setExpanded(false);
            void inbox.refresh();
          }
          toggle();
        }}
      >
        <Bell className='size-6' />
        {unreadCount > 0 && (
          <span className='absolute -right-0.5 top-0 rounded-full bg-primary px-1 text-xs text-white'>
            {unreadCount > 99 ? '99+' : unreadCount}
          </span>
        )}
      </IconButton>
      {isOpen && (
        <section
          aria-label='Thông báo'
          className='absolute inset-x-3 top-15 z-40 rounded-box border border-line bg-page p-3 shadow-header sm:inset-x-auto sm:top-full sm:right-0 sm:mt-2 sm:w-[22rem]'
        >
          <header className='flex items-center justify-between gap-2 border-b border-line pb-2'>
            <h2 className='font-semibold'>Thông báo</h2>
            <button
              type='button'
              disabled={!unreadCount}
              className='text-sm text-primary disabled:opacity-50'
              onClick={() => void inbox.read()}
            >
              Đọc tất cả
            </button>
          </header>
          {!connected && (
            <p className='py-1 text-xs text-ink-muted'>
              Đang kết nối cập nhật trực tiếp…
            </p>
          )}
          {error && (
            <Alert
              tone='warning'
              action={
                <button
                  onClick={() =>
                    void (expanded && nextCursor
                      ? inbox.more()
                      : inbox.refresh())
                  }
                >
                  Thử lại
                </button>
              }
            >
              {error}
            </Alert>
          )}
          <div className='max-h-[55vh] overflow-y-auto' aria-busy={loading}>
            {!items.length && !loading && !error && (
              <p className='py-5 text-ink-muted'>Bạn chưa có thông báo.</p>
            )}
            {(expanded ? items : items.slice(0, 10)).map((item) => (
              <button
                key={item.id}
                type='button'
                className={
                  'block w-full border-b border-line px-2 py-3 text-left hover:bg-highlight-soft ' +
                  (!item.readAt ? 'font-semibold' : 'text-ink-muted')
                }
                onClick={async () => {
                  if (await inbox.read(item.id)) {
                    close();
                    void router.push(item.href);
                  }
                }}
              >
                {item.text}
                <time
                  className='block text-xs font-normal text-ink-muted'
                  dateTime={item.createdAt}
                >
                  {new Date(item.createdAt).toLocaleString('vi-VN')}
                </time>
              </button>
            ))}
            {loading && (
              <p role='status' className='p-2'>
                Đang tải…
              </p>
            )}
            {expanded && nextCursor && (
              <div ref={sentinel}>
                <button
                  disabled={loading}
                  onClick={() => void inbox.more()}
                  className='p-2 text-primary'
                >
                  Tải thêm
                </button>
              </div>
            )}
          </div>
          <footer className='mt-2 flex justify-between text-sm text-primary'>
            {!expanded && (nextCursor || items.length > 10) && (
              <button onClick={() => setExpanded(true)}>Xem tất cả</button>
            )}
            <Link href='/settings#notifications' onClick={close}>
              Cài đặt thông báo
            </Link>
          </footer>
        </section>
      )}
    </div>
  );
}
