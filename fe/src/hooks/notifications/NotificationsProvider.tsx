import { useTranslations } from 'next-intl';

import useAuth from '@/hooks/user/useAuthContext';
import request, { ApiError } from '@/lib/api';
import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useRef,
  useState,
  type ReactNode,
} from 'react';

type Item = {
  id: string;
  type: string;
  title: string;
  text: string;
  href: string;
  createdAt: string;
  readAt: string | null;
};
export type InboxItem = Item;
type Page = { items: Item[]; nextCursor: string | null };
type Inbox = Page & {
  unreadCount: number;
  connected: boolean;
  // Đã có dữ liệu lần đầu (qua API hoặc WebSocket) — trước đó danh sách rỗng chưa có nghĩa.
  ready: boolean;
  loading: boolean;
  error: string;
  refresh: () => Promise<void>;
  more: () => Promise<void>;
  read: (id?: string) => Promise<boolean>;
};
const Context = createContext<Inbox | null>(null);
export const useInbox = () => useContext(Context);
const empty: Page = { items: [], nextCursor: null };

export default function NotificationsProvider({
  children,
}: Readonly<{
  children: ReactNode;
}>) {
  const { account } = useAuth();
  return (
    <SessionInbox key={account?.id ?? 'guest'} userId={account?.id}>
      {children}
    </SessionInbox>
  );
}

function SessionInbox({
  userId,
  children,
}: Readonly<{
  userId?: string;
  children: ReactNode;
}>) {
  const [page, setPage] = useState<Page>(empty);
  const [unreadCount, setUnreadCount] = useState(0);
  const [connected, setConnected] = useState(false);
  const [loading, setLoading] = useState(false);
  const t = useTranslations('common.notificationsProvider');
  // Lỗi lưu dạng key, dịch khi đưa ra context ('' = không lỗi).
  const [errorKey, setError] = useState<'' | 'load' | 'loadMore' | 'open'>('');
  const error = errorKey ? t(errorKey) : '';
  const [ready, setReady] = useState(false);
  const lifetime = useRef<AbortController | null>(null);
  const generation = useRef(0);
  const loadingMore = useRef(false);
  const pageRef = useRef(page);
  useEffect(() => {
    pageRef.current = page;
  }, [page]);

  const refresh = useCallback(async () => {
    const signal = lifetime.current?.signal;
    if (!userId || !signal || signal.aborted) return;
    const version = ++generation.current;
    setLoading(true);
    try {
      const retained = Math.max(10, pageRef.current.items.length);
      const [list, total] = await Promise.all([
        request<{ data: Page }>(
          '/notifications',
          { signal },
          { limit: Math.min(retained, 50) },
        ),
        request<{ data: { count: number } }>('/notifications/unread-count', {
          signal,
        }),
      ]);
      if (signal.aborted || version !== generation.current) return;
      let { items, nextCursor } = list.data;
      while (items.length < retained && nextCursor) {
        const { data } = await request<{ data: Page }>(
          '/notifications',
          { signal },
          {
            cursor: nextCursor,
            limit: Math.min(50, retained - items.length),
          },
        );
        if (signal.aborted || version !== generation.current) return;
        items = items.concat(data.items);
        nextCursor = data.nextCursor;
      }
      setPage({ items, nextCursor });
      setReady(true);
      setUnreadCount(total.data.count);
      setError('');
    } catch {
      if (!signal.aborted && version === generation.current) {
        setError('load');
        setReady(true);
      }
    } finally {
      if (!signal.aborted && version === generation.current) setLoading(false);
    }
  }, [userId]);

  useEffect(() => {
    if (!userId) return;
    const controller = new AbortController();
    lifetime.current = controller;
    const { signal } = controller;
    let socket: WebSocket | undefined;
    let reconnect: ReturnType<typeof setTimeout>;
    let reconcile: ReturnType<typeof setTimeout>;
    let attempts = 0;
    let countTimer: ReturnType<typeof setTimeout>;
    function syncSoon() {
      clearTimeout(reconcile);
      reconcile = setTimeout(() => {
        void refresh();
      }, 150);
    }
    function open() {
      if (signal.aborted) return;
      const scheme = location.protocol === 'https:' ? 'wss:' : 'ws:';
      const endpoint =
        process.env.NEXT_PUBLIC_NOTIFICATION_WS_URL ??
        (process.env.NODE_ENV === 'development'
          ? scheme + '//' + location.hostname + ':4000/ws/notifications'
          : scheme + '//' + location.host + '/ws/notifications');
      const ws = new WebSocket(endpoint);
      socket = ws;
      ws.onmessage = ({ data }) => {
        if (signal.aborted) return;
        let frame;
        try {
          frame = JSON.parse(data);
        } catch {
          return;
        }
        if (frame.event === 'notifications.ready') {
          attempts = 0;
          setConnected(true);
          setError('');
          ++generation.current;
          setLoading(false);
          if (pageRef.current.items.length > 10) syncSoon();
          else setPage({ items: frame.items, nextCursor: frame.nextCursor });
          setUnreadCount(frame.unreadCount);
          setReady(true);
        } else if (frame.event === 'notifications.created') {
          const item: Item = frame.item;
          ++generation.current;
          setLoading(false);
          setPage((old) => ({
            ...old,
            items: [item, ...old.items.filter((x) => x.id !== item.id)].sort(
              (a, b) =>
                b.createdAt.localeCompare(a.createdAt) ||
                b.id.localeCompare(a.id),
            ),
          }));
          setUnreadCount(frame.unreadCount);
          // Reconcile delayed or repeated frames with the authoritative count.
          clearTimeout(countTimer);
          countTimer = setTimeout(() => {
            void pollCount();
          }, 200);
        } else if (frame.event === 'notifications.changed') syncSoon();
      };
      ws.onclose = () => {
        if (signal.aborted) return;
        setConnected(false);
        reconnect = setTimeout(
          async () => {
            try {
              await request('/authen/session', { signal });
            } catch (e) {
              if (signal.aborted || (e instanceof ApiError && e.status === 401))
                return;
            }
            open();
          },
          Math.min(30000, 1000 * 2 ** Math.min(attempts++, 5)) +
            Math.random() * 500,
        );
      };
    }
    let countVersion = 0;
    async function pollCount() {
      if (document.visibilityState !== 'visible' || signal.aborted) return;
      const version = ++countVersion;
      const snapshotVersion = generation.current;
      try {
        const { data } = await request<{ data: { count: number } }>(
          '/notifications/unread-count',
          { signal },
        );
        if (
          !signal.aborted &&
          version === countVersion &&
          snapshotVersion === generation.current
        )
          setUnreadCount(data.count);
      } catch {
        /* Keep last known count until the next successful sync. */
      }
    }
    const onFocus = () => {
      if (document.visibilityState === 'visible') syncSoon();
    };
    open();
    void refresh();
    window.addEventListener('focus', onFocus);
    document.addEventListener('visibilitychange', onFocus);
    const poll = setInterval(pollCount, 60000);
    return () => {
      controller.abort('Session cleanup');
      if (lifetime.current === controller) {
        lifetime.current = null;
      }
      clearInterval(poll);
      clearTimeout(reconnect);
      clearTimeout(countTimer);
      clearTimeout(reconcile);
      window.removeEventListener('focus', onFocus);
      document.removeEventListener('visibilitychange', onFocus);
      socket?.close();
    };
  }, [userId, refresh]);

  const more = useCallback(async () => {
    const cursor = pageRef.current.nextCursor;
    const signal = lifetime.current?.signal;
    if (!cursor || !signal || signal.aborted || loadingMore.current) return;
    loadingMore.current = true;
    const version = generation.current;
    setLoading(true);
    try {
      const { data } = await request<{ data: Page }>(
        '/notifications',
        { signal },
        { cursor, limit: 10 },
      );
      if (signal.aborted || version !== generation.current) return;
      setPage((old) => ({
        items: [
          ...old.items,
          ...data.items.filter(
            (item) => !old.items.some((x) => x.id === item.id),
          ),
        ],
        nextCursor: data.nextCursor,
      }));
      setError('');
    } catch {
      if (!signal.aborted && version === generation.current)
        setError('loadMore');
    } finally {
      loadingMore.current = false;
      if (!signal.aborted && version === generation.current) setLoading(false);
    }
  }, []);

  const read = useCallback(
    async (id?: string) => {
      const signal = lifetime.current?.signal;
      if (!signal || signal.aborted) return false;
      try {
        await request('/notifications/' + (id ? id + '/read' : 'read-all'), {
          method: 'PATCH',
          body: '{}',
        });
        if (!signal.aborted) {
          await refresh();
        }
        return !signal.aborted;
      } catch {
        if (!signal.aborted) {
          await refresh();
          setError('open');
        }
        return false;
      }
    },
    [refresh],
  );

  const value = useMemo(
    () =>
      userId
        ? {
            ...page,
            unreadCount,
            connected,
            ready,
            loading,
            error,
            refresh,
            more,
            read,
          }
        : null,
    [connected, error, loading, more, page, read, ready, refresh, unreadCount, userId],
  );
  return <Context.Provider value={value}>{children}</Context.Provider>;
}
