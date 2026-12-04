import { useRouter } from 'next/router';
import { useEffect, useRef } from 'react';

import AppLayout from '@/components/layout/AppLayout';
import { notificationIcon } from '@/components/notifications/notificationIcon';
import Alert from '@/components/ui/Alert';
import Button, { ButtonLink } from '@/components/ui/Button';
import Container from '@/components/ui/Container';
import EmptyState from '@/components/ui/EmptyState';
import { ErrorState } from '@/components/ui/ErrorState';
import Icon from '@/components/ui/Icon';
import PageTitle from '@/components/ui/PageTitle';
import { useInbox, type InboxItem } from '@/hooks/notifications/NotificationsProvider';
import { cn } from '@/lib/cn';

const dayKey = (date: Date) => date.toLocaleDateString('en-CA');

function dayLabel(key: string) {
  const today = new Date();
  const yesterday = new Date(today);
  yesterday.setDate(today.getDate() - 1);
  if (key === dayKey(today)) return 'Hôm nay';
  if (key === dayKey(yesterday)) return 'Hôm qua';
  return new Date(`${key}T00:00:00`).toLocaleDateString('vi-VN', {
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

  return (
    <>
      <PageTitle title='Thông báo' />

      <Container size='narrow' className='pt-14 pb-20'>
        <div className='flex flex-wrap items-end justify-between gap-4'>
          <div>
            <h1 className='font-heading text-h1 font-semibold text-ink'>Thông báo</h1>
            <p className='mt-2 text-body text-ink-muted' aria-live='polite'>
              {!ready
                ? 'Đang tải thông báo…'
                : unreadCount
                  ? `Bạn có ${unreadCount} thông báo chưa đọc.`
                  : 'Bạn đã đọc hết thông báo.'}
            </p>
          </div>
          <div className='flex flex-wrap gap-2'>
            <Button
              variant='outline'
              size='sm'
              disabled={!unreadCount}
              onClick={() => void inbox?.read()}
            >
              <Icon name='check' className='size-4' />
              Đọc tất cả
            </Button>
            <ButtonLink href='/settings#notifications' variant='ghost' size='sm'>
              Cài đặt thông báo
            </ButtonLink>
          </div>
        </div>

        <div className='mt-8'>
          {!ready ? (
            <ul aria-label='Đang tải thông báo' className='flex flex-col gap-3'>
              {Array.from({ length: 5 }, (_, index) => (
                <li key={index} className='h-18 animate-pulse rounded-box bg-surface' />
              ))}
            </ul>
          ) : inbox?.error && !items.length ? (
            <ErrorState
              title='Không thể tải thông báo'
              message={inbox.error}
              onRetry={() => void inbox.refresh()}
            />
          ) : !items.length ? (
            <EmptyState
              icon='bell'
              title='Bạn chưa có thông báo'
              description='Khi có đơn hàng, bình luận, người theo dõi mới… thông báo sẽ hiện ở đây.'
            />
          ) : (
            <div className='flex flex-col gap-8'>
              {inbox?.error && (
                <Alert
                  tone='warning'
                  action={
                    <button
                      type='button'
                      onClick={() => void (inbox.nextCursor ? inbox.more() : inbox.refresh())}
                    >
                      Thử lại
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
                    className='mb-3 text-caption font-medium text-ink-muted uppercase'
                  >
                    {dayLabel(group.key)}
                  </h2>
                  <ul className='divide-y divide-line overflow-hidden rounded-box border border-line bg-page'>
                    {group.items.map((item) => (
                      <li key={item.id}>
                        <button
                          type='button'
                          className='flex w-full items-start gap-4 px-4 py-4 text-left transition-colors outline-none hover:bg-highlight-soft focus-visible:bg-highlight-soft sm:px-5'
                          onClick={async () => {
                            if (await inbox?.read(item.id)) void router.push(item.href);
                          }}
                        >
                          <span
                            aria-hidden
                            className={cn(
                              'flex size-10 shrink-0 items-center justify-center rounded-full',
                              item.readAt ? 'bg-ink/5 text-ink-muted' : 'bg-secondary text-ink',
                            )}
                          >
                            <Icon name={notificationIcon(item.type)} className='size-5' />
                          </span>
                          <span className='min-w-0 flex-1'>
                            {!item.readAt && <span className='sr-only'>Chưa đọc: </span>}
                            <span
                              className={cn(
                                'block text-body',
                                item.readAt ? 'text-ink-muted' : 'font-medium text-ink',
                              )}
                            >
                              {item.text}
                            </span>
                            <time
                              className='mt-1 block text-meta text-ink-muted'
                              dateTime={item.createdAt}
                            >
                              {new Date(item.createdAt).toLocaleTimeString('vi-VN', {
                                hour: '2-digit',
                                minute: '2-digit',
                              })}
                            </time>
                          </span>
                          {!item.readAt && (
                            <span aria-hidden className='mt-2 size-2.5 shrink-0 rounded-full bg-primary' />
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
                    {inbox.loading ? 'Đang tải…' : 'Tải thêm'}
                  </Button>
                </div>
              ) : (
                <p className='text-center text-body-sm text-ink-muted'>Bạn đã xem hết thông báo.</p>
              )}
            </div>
          )}
        </div>
      </Container>
    </>
  );
}

NotificationsPage.getLayout = function getLayout(page: React.ReactElement) {
  return <AppLayout>{page}</AppLayout>;
};
