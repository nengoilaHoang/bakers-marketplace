import Alert from '@/components/ui/Alert';
import Button from '@/components/ui/Button';
import request from '@/lib/api';
import { useEffect, useRef, useState } from 'react';

type Preference = {
  type: string;
  label: string;
  group: string;
  sortOrder: number;
  channel: 'in_app';
  available: boolean;
  enabled: boolean;
  effectiveEnabled: boolean;
};
type Result = { data: { items: Preference[] } };
const endpoint = '/users/me/notification-preferences';

export default function NotificationPreferences() {
  const [items, setItems] = useState<Preference[]>([]);
  const [changes, setChanges] = useState<Record<string, boolean>>({});
  const [busy, setBusy] = useState(true);
  const [error, setError] = useState('');
  const [saved, setSaved] = useState(false);
  const [attempt, setAttempt] = useState(0);
  const [loadFailed, setLoadFailed] = useState(false);
  const dirty = Object.keys(changes).length > 0;
  const editing = useRef(false);
  useEffect(() => {
    editing.current = dirty;
  }, [dirty]);
  const lifetime = useRef<AbortController | null>(null);
  useEffect(() => {
    const controller = new AbortController();
    lifetime.current = controller;
    let pending = false;
    async function reload() {
      if (editing.current || pending) return;
      pending = true;
      setBusy(true);
      setError('');
      try {
        const { data } = await request<Result>(endpoint, {
          signal: controller.signal,
        });
        if (!controller.signal.aborted) {
          setItems(data.items);
          setLoadFailed(false);
        }
      } catch {
        if (!controller.signal.aborted) {
          setError('Không tải được tùy chọn.');
          setLoadFailed(true);
        }
      } finally {
        pending = false;
        if (!controller.signal.aborted) setBusy(false);
      }
    }
    void reload();
    window.addEventListener('focus', reload);
    return () => {
      controller.abort('hook cleanup');
      window.removeEventListener('focus', reload);
    };
  }, [attempt]);
  async function save() {
    const signal = lifetime.current?.signal;
    if (!dirty || busy || !signal || signal.aborted) return;
    setBusy(true);
    setError('');
    setSaved(false);
    try {
      const result = await request<Result>(endpoint, {
        method: 'PATCH',
        signal,
        body: JSON.stringify({
          items: Object.entries(changes).map(([type, enabled]) => ({
            type,
            enabled,
            channel: 'in_app',
          })),
        }),
      });
      if (!signal.aborted) {
        setItems(result.data.items);
        setChanges({});
        setSaved(true);
      }
    } catch {
      if (!signal.aborted)
        setError('Chưa lưu được tùy chọn. Bạn có thể thử lại.');
    } finally {
      if (!signal.aborted) setBusy(false);
    }
  }
  return (
    <section
      id='notifications'
      className='scroll-mt-4 space-y-4 rounded-box border border-line bg-page p-5'
    >
      <h2 className='text-h3 text-ink'>Thông báo</h2>
      {error && (
        <Alert
          tone='danger'
          action={
            loadFailed && (
              <button onClick={() => setAttempt((i) => i + 1)}>Thử lại</button>
            )
          }
        >
          {error}
        </Alert>
      )}
      {saved && <Alert tone='success'>Đã lưu tùy chọn nhận thông báo.</Alert>}
      {busy && <p role='status'>Đang xử lý…</p>}
      {!busy && !error && !items.length && (
        <p>Chưa có tùy chọn nhận thông báo.</p>
      )}
      {[...new Set(items.map((item) => item.group))].map((group) => (
        <fieldset
          key={group}
          disabled={busy || loadFailed}
          className='space-y-2'
        >
          <legend className='mb-2 font-semibold'>{group}</legend>
          {items
            .filter((row) => row.group === group)
            .map((item) => (
              <label
                key={item.type}
                className='flex items-start gap-3 text-body-sm'
              >
                <input
                  type='checkbox'
                  className='mt-1'
                  disabled={!item.available}
                  checked={changes[item.type] ?? item.enabled}
                  onChange={(e) => {
                    const checked = e.target.checked;
                    setSaved(false);
                    setChanges((old) => {
                      const draft = { ...old };
                      if (checked === item.enabled) delete draft[item.type];
                      else draft[item.type] = checked;
                      return draft;
                    });
                  }}
                />
                <span>
                  {item.label}
                  {!item.available && (
                    <small className='block text-ink-muted'>
                      Chưa hỗ trợ bình luận công thức độc lập.
                    </small>
                  )}
                </span>
              </label>
            ))}
        </fieldset>
      ))}
      <div className='flex gap-3'>
        <Button
          variant='outline'
          disabled={!dirty || busy || loadFailed}
          onClick={() => void save()}
        >
          Lưu tùy chọn
        </Button>
        <Button
          variant='outline'
          disabled={!dirty || busy}
          onClick={() => {
            setChanges({});
            setError('');
            setSaved(false);
          }}
        >
          Hủy thay đổi
        </Button>
      </div>
    </section>
  );
}
