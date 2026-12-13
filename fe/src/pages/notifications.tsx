import { useLocale, useTranslations } from 'next-intl';
import { useRouter } from 'next/router';
import { m } from 'motion/react';
import { useEffect, useRef } from 'react';

import KienEmpty from '@/components/feed/KienEmpty';
import AppLayout from '@/components/layout/AppLayout';
import Mascot from '@/components/mascot/Mascot';
import { notificationIcon } from '@/components/notifications/notificationIcon';
import Alert from '@/components/ui/Alert';
import Button, { ButtonLink } from '@/components/ui/Button';
import Container from '@/components/ui/Container';
import { ErrorState } from '@/components/ui/ErrorState';
import Icon from '@/components/ui/Icon';
import PageTitle from '@/components/ui/PageTitle';
import { useInbox, type InboxItem } from '@/hooks/notifications/NotificationsProvider';
import { cn } from '@/lib/cn';
import { useFormat } from '@/utils/format';

type T = ReturnType<typeof useTranslations<'community.notifications'>>;

const dayKey = (date: Date) => date.toLocaleDateString('en-CA');

function dayLabel(key: string, t: T, locale: string) {
  const today = new Date();
  const yesterday = new Date(today);
  yesterday.setDate(today.getDate() - 1);
  if (key === dayKey(today)) return t('today');
  if (key === dayKey(yesterday)) return t('yesterday');
  return new Date(`${key}T00:00:00`).toLocaleDateString(locale === 'en' ? 'en-GB' : 'vi-VN', {
    weekday: 'long',
    day: '2-digit',
    month: '2-digit',
    year: 'numeric',
  });
}

// Gom thông báo theo ngày (danh sách đã sắp mới nhất trước).
function groupByDay(items: InboxItem[]) {
  const groups: { key: string; items: InboxItem[] }[] = [];
  for (const item of items) {
    const key = dayKey(new Date(item.createdAt));
    const last = groups.at(-1);
    if (last?.key === key) last.items.push(item);
    else groups.push({ key, items: [item] });
  }
  return groups;
}

// Trang xem toàn bộ thông báo (mở từ "Xem tất cả" ở chuông): chia theo ngày, cuộn tới đâu tải tới đó.
export default function NotificationsPage() {
  const t = useTranslations('community.notifications');
  const tCommon = useTranslations('common');
  const locale = useLocale();
  const { formatTime } = useFormat();
  const inbox = useInbox();
  const router = useRouter();
  const sentinel = useRef<HTMLDivElement>(null);
  const loadMore = useRef(inbox?.more);
  useEffect(() => {
    loadMore.current = inbox?.more;
  }, [inbox?.more]);

  const canLoad = !!inbox?.ready && !!inbox.nextCursor && !inbox.loading && !inbox.error;
  useEffect(() => {
    if (!canLoad || !sentinel.current) return;
    const observer = new IntersectionObserver((entries) => {
      if (entries.some((entry) => entry.isIntersecting)) void loadMore.current?.();
    });
    observer.observe(sentinel.current);
    return () => observer.disconnect();
  }, [canLoad]);

  const ready = !!inbox?.ready;
  const items = inbox?.items ?? [];
  const unreadCount = inbox?.unreadCount ?? 0;

  // Có thông báo chưa đọc lúc vào trang thì chuông lắc nhẹ một lần (chỉ trình bày).
  const ring = ready && unreadCount > 0;
  const allRead = ready && items.length > 0 && unreadCount === 0;

  return (
    <>
      <PageTitle title={t('title')} />

      <Container size='narrow' className='pt-10 pb-20 lg:pt-14'>
        <div className='mx-auto max-w-3xl'>
          <div className='flex flex-wrap items-end justify-between gap-4'>
            <div className='flex items-center gap-4'>
              <m.span
                aria-hidden
                className='grid size-14 shrink-0 origin-top place-items-center rounded-full bg-highlight-soft text-primary-strong shadow-rest'
                animate={ring ? { rotate: [0, -16, 13, -9, 6, -3, 0] } : { rotate: 0 }}
                transition={{ duration: 0.9, ease: 'easeInOut', delay: 0.3 }}
              >
                <Icon name='bell' className='size-6' />
              </m.span>
              <div>
                <h1 className='font-heading text-h1 font-bold text-primary-deep'>{t('title')}</h1>
                <p className='mt-1 text-body text-ink-muted' aria-live='polite'>
                  {!ready
                    ? t('loadingText')
                    : unreadCount
                      ? t('unreadCount', { count: unreadCount })
                      : t('allReadText')}
                </p>
              </div>
            </div>
            <div className='flex flex-wrap gap-2'>
              <Button
                variant='outline'
                size='sm'
                disabled={!unreadCount}
                onClick={() => void inbox?.read()}
              >
                <Icon name='check' className='size-4' />
                {t('readAll')}
              </Button>
              <ButtonLink href='/settings#notifications' variant='ghost' size='sm'>
                {t('settings')}
              </ButtonLink>
            </div>
          </div>

          <div className='mt-8'>
            {!ready ? (
              <ul aria-label={t('loading')} className='flex flex-col gap-px overflow-hidden rounded-card bg-card shadow-rest'>
                {Array.from({ length: 5 }, (_, index) => (
                  <li key={index} className='h-18 bg-plum-50/60 motion-safe:animate-pulse' />
                ))}
              </ul>
            ) : inbox?.error && !items.length ? (
              <ErrorState
                title={t('loadError')}
                message={inbox.error}
                onRetry={() => void inbox.refresh()}
              />
            ) : !items.length ? (
              <KienEmpty
                title={t('empty.title')}
                description={t('empty.description')}
                line={t('kienRest')}
                kien={{ pose: 'sleep', expression: 'closed' }}
              />
            ) : (
              <div className='flex flex-col gap-8'>
                {allRead && (
                  <div className='flex items-center gap-3 rounded-card bg-sage-100 px-4 py-3 sm:px-5'>
                    <Mascot size={56} pose='sleep' expression='closed' className='h-auto w-14 shrink-0' />
                    <p className='text-body-sm font-medium text-primary-deep'>
                      {t('kienRest')}
                    </p>
                  </div>
                )}

                {inbox?.error && (
                  <Alert
                    tone='warning'
                    action={
                      <button
                        type='button'
                        onClick={() => void (inbox.nextCursor ? inbox.more() : inbox.refresh())}
                      >
                        {tCommon('actions.retry')}
                      </button>
                    }
                  >
                    {inbox.error}
                  </Alert>
                )}

                {groupByDay(items).map((group) => (
                  <section key={group.key} aria-labelledby={`day-${group.key}`}>
                    <h2
                      id={`day-${group.key}`}
                      className='mb-3 px-1 text-body-sm font-semibold text-ink-muted first-letter:uppercase'
                    >
                      {dayLabel(group.key, t, locale)}
                    </h2>
                    <ul className='divide-y divide-line overflow-hidden rounded-card bg-card shadow-rest'>
                      {group.items.map((item) => (
                        <li key={item.id}>
                          <button
                            type='button'
                            className={cn(
                              'flex w-full items-start gap-4 px-4 py-4 text-left transition-colors outline-none hover:bg-highlight-soft/60 focus-visible:bg-highlight-soft/60 focus-visible:ring-2 focus-visible:ring-accent focus-visible:ring-inset sm:px-5',
                            )}
                            onClick={async () => {
                              if (await inbox?.read(item.id)) void router.push(item.href);
                            }}
                          >
                            <span
                              aria-hidden
                              className={cn(
                                'flex size-10 shrink-0 items-center justify-center rounded-full',
                                item.readAt ? 'bg-plum-50 text-ink-muted' : 'bg-secondary text-ink',
                              )}
                            >
                              <Icon name={notificationIcon(item.type)} className='size-5' />
                            </span>
                            <span className='min-w-0 flex-1'>
                              {!item.readAt && <span className='sr-only'>{t('unread')} </span>}
                              <span
                                className={cn(
                                  'block text-body',
                                  item.readAt ? 'text-ink-muted' : 'font-semibold text-ink',
                                )}
                              >
                                {item.text}
                              </span>
                              <time
                                className='mt-1 block text-caption text-ink-subtle'
                                dateTime={item.createdAt}
                              >
                                {formatTime(item.createdAt)}
                              </time>
                            </span>
                            {!item.readAt && (
                              <span aria-hidden className='mt-2 size-2.5 shrink-0 rounded-full bg-accent-strong' />
                            )}
                          </button>
                        </li>
                      ))}
                    </ul>
                  </section>
                ))}

                {inbox?.nextCursor ? (
                  <div ref={sentinel} className='flex justify-center'>
                    <Button
                      variant='outline'
                      disabled={inbox.loading}
                      onClick={() => void inbox.more()}
                    >
                      {inbox.loading ? tCommon('states.loading') : t('loadMore')}
                    </Button>
                  </div>
                ) : (
                  <p className='text-center text-body-sm text-ink-muted'>{t('end')}</p>
                )}
              </div>
            )}
          </div>
        </div>
      </Container>
    </>
  );
}

NotificationsPage.getLayout = function getLayout(page: React.ReactElement) {
  return <AppLayout>{page}</AppLayout>;
};
