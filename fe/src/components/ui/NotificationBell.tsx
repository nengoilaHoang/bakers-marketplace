import { useTranslations } from 'next-intl';
import Link from 'next/link';
import { useRouter } from 'next/router';
import { useInbox } from '@/hooks/notifications/NotificationsProvider';
import { useDropdown } from '@/hooks/useDropdown';
import { cn } from '@/lib/cn';
import { useFormat } from '@/utils/format';

import Alert from './Alert';
import Icon from './Icon';
import IconButton from './IconButton';

// Chuông thông báo (header trang chính và header khu vendor/admin): số chưa đọc, 10 thông báo mới nhất;
// "Xem tất cả" mở trang /notifications.
export default function NotificationBell() {
  const inbox = useInbox();
  const router = useRouter();
  const { ref, isOpen, toggle, close } = useDropdown();
  const t = useTranslations('community.notificationBell');
  const tCommon = useTranslations('common');
  const { formatDateTime } = useFormat();
  if (!inbox) return null;
  const { unreadCount, items, error, connected, loading } = inbox;
  return (
    <div ref={ref} className='sm:relative'>
      <IconButton
        variant='ghost'
        className='relative'
        data-tour='notification-bell'
        label={t('buttonLabel', { count: unreadCount })}
        aria-expanded={isOpen}
        onClick={() => {
          if (!isOpen) void inbox.refresh();
          toggle();
        }}
      >
        <Icon name='bell' className='size-6' />
        {unreadCount > 0 && (
          <span className='absolute top-0 -right-0.5 min-w-4.5 rounded-full bg-primary px-1 text-center text-micro font-medium text-on-primary'>
            {unreadCount > 99 ? '99+' : unreadCount}
          </span>
        )}
      </IconButton>
      {isOpen && (
        <section
          aria-label={t('title')}
          className='absolute inset-x-3 top-15 z-40 rounded-box border border-line bg-page p-3 shadow-header sm:inset-x-auto sm:top-full sm:right-0 sm:mt-2 sm:w-88'
        >
          <header className='flex items-center justify-between gap-2 border-b border-line pb-2'>
            <h2 className='text-body font-medium text-ink'>{t('title')}</h2>
            <button
              type='button'
              disabled={!unreadCount}
              className='text-body-sm text-primary disabled:opacity-50'
              onClick={() => void inbox.read()}
            >
              {t('readAll')}
            </button>
          </header>
          {!connected && <p className='py-1 text-meta text-ink-muted'>{t('connecting')}</p>}
          {error && (
            <Alert
              tone='warning'
              action={
                <button type='button' onClick={() => void inbox.refresh()}>
                  {tCommon('actions.retry')}
                </button>
              }
            >
              {error}
            </Alert>
          )}
          <div className='max-h-96 overflow-y-auto' aria-busy={loading}>
            {!items.length && !loading && !error && (
              <p className='py-5 text-body-sm text-ink-muted'>{t('empty')}</p>
            )}
            {items.slice(0, 10).map((item) => (
              <button
                key={item.id}
                type='button'
                className={cn(
                  'flex w-full gap-2.5 border-b border-line px-2 py-3 text-left text-body-sm hover:bg-highlight-soft',
                  item.readAt ? 'text-ink-muted' : 'font-medium text-ink',
                )}
                onClick={async () => {
                  if (await inbox.read(item.id)) {
                    close();
                    void router.push(item.href);
                  }
                }}
              >
                <span
                  aria-hidden
                  className={cn(
                    'mt-1.5 size-2 shrink-0 rounded-full',
                    item.readAt ? 'bg-transparent' : 'bg-primary',
                  )}
                />
                <span className='min-w-0'>
                  {!item.readAt && <span className='sr-only'>{t('unread')} </span>}
                  {item.text}
                  <time className='block text-meta font-normal text-ink-muted' dateTime={item.createdAt}>
                    {formatDateTime(item.createdAt)}
                  </time>
                </span>
              </button>
            ))}
            {loading && (
              <p role='status' className='p-2 text-body-sm'>
                {tCommon('states.loading')}
              </p>
            )}
          </div>
          <footer className='mt-2 flex justify-between text-body-sm text-primary'>
            <Link href='/notifications' onClick={close}>
              {tCommon('actions.viewAll')}
            </Link>
            <Link href='/settings#notifications' onClick={close}>
              {t('settings')}
            </Link>
          </footer>
        </section>
      )}
    </div>
  );
}
