import { useTranslations } from 'next-intl';

import Alert from '@/components/ui/Alert';
import Button from '@/components/ui/Button';
import Switch from '@/components/ui/Switch';

import SettingsHeading from './SettingsHeading';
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
  const t = useTranslations('community.notificationPreferences');
  const tCommon = useTranslations('common');
  const [items, setItems] = useState<Preference[]>([]);
  const [changes, setChanges] = useState<Record<string, boolean>>({});
  const [busy, setBusy] = useState(true);
  // Khoá câu lỗi (dịch lúc render), rỗng = không lỗi
  const [error, setError] = useState<'' | 'load' | 'save'>('');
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
          setError('load');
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
        setError('save');
    } finally {
      if (!signal.aborted) setBusy(false);
    }
  }
  const groups = [...new Set(items.map((item) => item.group))];
  return (
    <section
      id='notifications'
      aria-labelledby='notifications-title'
      className='flex scroll-mt-24 flex-col gap-5 rounded-card bg-card px-5 py-6 shadow-rest sm:px-8 sm:py-8'
    >
      <div className='flex flex-col gap-2'>
        <SettingsHeading id='notifications-title' icon='bell'>
          {t('title')}
        </SettingsHeading>
        <p className='text-body-sm text-ink-muted'>
          {t('description')}
        </p>
      </div>
      {error && (
        <Alert
          tone='danger'
          action={
            loadFailed && (
              <button onClick={() => setAttempt((i) => i + 1)}>{tCommon('actions.retry')}</button>
            )
          }
        >
          {t(`errors.${error}`)}
        </Alert>
      )}
      {saved && <Alert tone='success'>{t('saved')}</Alert>}
      {busy && (
        <output className='text-body-sm text-ink-muted'>{tCommon('states.processing')}</output>
      )}
      {!busy && !error && !items.length && (
        <p className='text-body-sm text-ink-muted'>
          {t('empty')}
        </p>
      )}
      {groups.map((group) => (
        <fieldset
          key={group}
          disabled={busy || loadFailed}
          className='flex flex-col rounded-box bg-page/70 px-4 py-3 sm:px-5'
        >
          <legend className='float-left mb-1 w-full pt-1 text-body font-semibold text-primary-deep'>
            {group}
          </legend>
          <ul className='clear-left divide-y divide-line'>
            {items
              .filter((row) => row.group === group)
              .map((item) => {
                const checked = changes[item.type] ?? item.enabled;
                return (
                  <li
                    key={item.type}
                    className='flex items-center justify-between gap-4 py-3'
                  >
                    <label className='text-body-sm text-ink'>
                      {item.label}
                      {!item.available && (
                        <small className='block text-meta text-ink-muted'>
                          {t('unavailable')}
                        </small>
                      )}
                    </label>
                    <Switch
                      checked={item.available && checked}
                      disabled={!item.available || busy || loadFailed}
                      onChange={(next) => {
                        setSaved(false);
                        setChanges((old) => {
                          const draft = { ...old };
                          if (next === item.enabled) delete draft[item.type];
                          else draft[item.type] = next;
                          return draft;
                        });
                      }}
                    />
                  </li>
                );
              })}
          </ul>
        </fieldset>
      ))}
      <div className='flex flex-wrap gap-3 border-t border-line pt-5'>
        <Button
          disabled={!dirty || busy || loadFailed}
          onClick={() => void save()}
        >
          {t('save')}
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
          {t('discard')}
        </Button>
      </div>
    </section>
  );
}
