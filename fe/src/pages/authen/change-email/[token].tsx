import Head from 'next/head';
import { useTranslations } from 'next-intl';
import Link from 'next/link';
import { useRouter } from 'next/router';
import { useEffect, useRef, useState, type FormEvent } from 'react';

import AuthShell from '@/components/authen/AuthShell';
import Envelope from '@/components/authen/Envelope';
import StatusMascot from '@/components/authen/StatusMascot';
import { AUTH_LINK } from '@/components/authen/styles';
import { useFieldWatch } from '@/components/authen/useFieldWatch';
import Mascot from '@/components/mascot/Mascot';
import Alert from '@/components/ui/Alert';
import Button from '@/components/ui/Button';
import Field from '@/components/ui/Field';
import Input from '@/components/ui/Input';
import { useErrorMessage } from '@/hooks/useErrorMessage';
import useAuth from '@/hooks/user/useAuthContext';
import request, { ApiError } from '@/lib/api';
import { getSession } from '@/services/users';

type EmailChangeInfo = {
  stage: 'WAITING_CURRENT_CONFIRMATION' | 'WAITING_NEW_CONFIRMATION';
  newEmail: string;
};

// Câu báo: key dịch (kèm email nếu có) hoặc lỗi API — dịch lúc render để đổi ngôn ngữ vẫn đúng.
type Notice =
  | { key: 'invalidLink' | 'inspectFailed' | 'emailMismatch' | 'failed' }
  | { key: 'waiting' | 'success'; email: string }
  | { error: ApiError };

export default function ChangeEmailPage() {
  const t = useTranslations('auth.changeEmail');
  const getErrorMessage = useErrorMessage();
  const router = useRouter();
  const { account, setAccount, isAuthenticating } = useAuth();
  const token = typeof router.query.token === 'string' ? router.query.token : '';
  const [attempt, setAttempt] = useState(0);
  const [loaded, setLoaded] = useState<{
    token: string; attempt: number; data: EmailChangeInfo | null; error: Notice | null; expired: boolean;
  } | null>(null);
  const [confirmation, setConfirmation] = useState('');
  const [action, setAction] = useState<{
    token: string; status: 'idle' | 'sending' | 'waiting' | 'success' | 'error' | 'expired'; message: Notice | null;
  }>({ token: '', status: 'idle', message: null });
  const mutation = useRef<AbortController | null>(null);
  const watch = useFieldWatch();
  const info = loaded?.token === token && loaded.attempt === attempt ? loaded : null;
  const result = action.token === token ? action : null;
  const data = info?.data;
  const busy = result?.status === 'sending';
  const finished = result?.status === 'success' || result?.status === 'waiting' || result?.status === 'expired';
  const currentStep = data?.stage === 'WAITING_CURRENT_CONFIRMATION';

  useEffect(() => {
    if (!router.isReady) return;
    const controller = new AbortController();
    async function inspect() {
      try {
        if (!/^[a-f0-9]{64}$/.test(token)) {
          // Như lỗi 404 (liên kết hỏng): coi là hết hạn, không cho thử lại
          setLoaded({ token, attempt, data: null, error: { key: 'invalidLink' }, expired: true });
          return;
        }
        const { data: pending } = await request<{ data: EmailChangeInfo }>('/authen/change-email/inspect', {
          method: 'POST', body: JSON.stringify({ token }), signal: controller.signal,
        });
        if (!controller.signal.aborted) {
          setLoaded({ token, attempt, data: pending, error: null, expired: false });
          setAction({ token, status: 'idle', message: null });
          setConfirmation('');
        }
      } catch (error) {
        if (!controller.signal.aborted) {
          setLoaded({ token, attempt, data: null,
            error: error instanceof ApiError ? { error } : { key: 'inspectFailed' },
            expired: error instanceof ApiError && [400, 403, 404, 409].includes(error.status),
          });
        }
      }
    }
    void inspect();
    return () => controller.abort('cleanup');
  }, [router.isReady, token, attempt]);

  useEffect(() => () => {
    mutation.current?.abort('cleanup');
    mutation.current = null;
  }, [token]);

  async function confirm(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!data || mutation.current || isAuthenticating) return;
    const newEmail = confirmation.trim().toLowerCase();
    if (currentStep && newEmail !== data.newEmail) {
      setAction({ token, status: 'error', message: { key: 'emailMismatch' } });
      return;
    }
    const controller = new AbortController();
    mutation.current = controller;
    setAction({ token, status: 'sending', message: null });
    try {
      if (currentStep) {
        await request('/authen/change-email/confirm-current', {
          method: 'POST', body: JSON.stringify({ token, newEmail }), signal: controller.signal,
        });
        if (controller.signal.aborted) return;
        setAction({ token, status: 'waiting', message: { key: 'waiting', email: data.newEmail } });
      } else {
        const { data: receipt } = await request<{ data: { email: string } }>('/authen/change-email/complete', {
          method: 'POST', body: JSON.stringify({ token }), signal: controller.signal,
        });
        if (controller.signal.aborted) return;
        setAction({ token, status: 'success', message: { key: 'success', email: receipt.email } });
        // A bearer link never signs anyone in. Refresh only the browser's own session.
        try {
          const currentAccount = await getSession();
          if (!controller.signal.aborted) setAccount(currentAccount);
        } catch (error) {
          if (!controller.signal.aborted && error instanceof ApiError && error.status === 401) setAccount(null);
        }
      }
    } catch (error) {
      if (controller.signal.aborted) return;
      const expired = error instanceof ApiError && [403, 404, 409, 500].includes(error.status);
      setAction({ token, status: expired ? 'expired' : 'error', message:
        error instanceof ApiError ? { error } : { key: 'failed' },
      });
    } finally {
      if (mutation.current === controller) mutation.current = null;
    }
  }

  const describe = (notice: Notice): string => {
    if ('error' in notice) return getErrorMessage(notice.error);
    if ('email' in notice) return t(`notices.${notice.key}`, { email: notice.email });
    return t(`notices.${notice.key}`);
  };

  const mascotStatus = !info
    ? 'loading'
    : info.error || result?.status === 'error' || result?.status === 'expired'
      ? 'error'
      : result?.status === 'success'
        ? 'success'
        : null;
  let mascot = <Mascot expression='smile' track={watch.target ?? 'pointer'} size={256} />;
  if (mascotStatus) mascot = <StatusMascot status={mascotStatus} />;
  else if (result?.status === 'waiting') mascot = <Mascot pose='wave' expression='happy' holding={<Envelope />} size={256} />;

  return (
    <>
      <Head>
        <meta name='robots' content='noindex,nofollow' />
        <meta name='referrer' content='no-referrer' />
      </Head>
      <AuthShell title={t('title')} documentTitle={t('title')} mascot={mascot} topBar={false}>
        <div className='flex flex-col gap-5'>
          {!info && <Alert>{t('checking')}</Alert>}
          {info?.error && (
            <Alert tone='danger' action={!info.expired && (
              <button type='button' onClick={() => setAttempt((value) => value + 1)} className={AUTH_LINK}>{t('retry')}</button>
            )}>{describe(info.error)}</Alert>
          )}
          {result?.message && (
            <Alert tone={result.status === 'error' || result.status === 'expired' ? 'danger' : 'success'}>
              {describe(result.message)}
            </Alert>
          )}
          {data && !finished && (
            <form onSubmit={confirm} className='flex flex-col gap-5' {...watch.handlers}>
              <p className='rounded-box bg-highlight-soft px-4 py-3 text-body-sm text-ink-muted'>
                {currentStep ? t('requestedTo') : t('verifyNew')}
                <strong className='mt-1 block break-all text-body font-semibold text-ink'>{data.newEmail}</strong>
              </p>
              {currentStep ? (
                <div className='flex flex-col gap-2'>
                  <Field label={t('confirmLabel')} htmlFor='confirm-new-email' size='sm'>
                    <Input id='confirm-new-email' name='newEmail' type='email' autoComplete='email' required maxLength={255}
                      size='lg' value={confirmation} disabled={busy} onChange={(event) => setConfirmation(event.target.value)} />
                  </Field>
                  <p className='text-caption text-ink-muted'>{t('confirmHint')}</p>
                </div>
              ) : <p className='text-body-sm text-ink-muted'>{t('completeHint')}</p>}
              <Button type='submit' size='lg' block disabled={busy || isAuthenticating}>
                {busy ? t('processing') : currentStep ? t('confirmSubmit') : t('completeSubmit')}
              </Button>
            </form>
          )}
          <div className='flex flex-wrap gap-x-6 gap-y-2 border-t border-line pt-5 text-body-sm'>
            {account ? <Link href='/settings' className={AUTH_LINK}>{t('backToSettings')}</Link>
              : <Link href='/authen/login?next=%2Fsettings' className={AUTH_LINK}>{t('logIn')}</Link>}
            <Link href='/' className={AUTH_LINK}>{t('home')}</Link>
          </div>
        </div>
      </AuthShell>
    </>
  );
}
