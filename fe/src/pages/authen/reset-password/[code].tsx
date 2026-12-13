import { useTranslations } from 'next-intl';
import { useRouter } from 'next/router';
import { useState, type FormEvent } from 'react';

import AuthShell from '@/components/authen/AuthShell';
import { passwordPose } from '@/components/authen/mascotMood';
import StatusMascot from '@/components/authen/StatusMascot';
import { useFieldWatch } from '@/components/authen/useFieldWatch';
import Mascot from '@/components/mascot/Mascot';
import Alert from '@/components/ui/Alert';
import Button from '@/components/ui/Button';
import Field from '@/components/ui/Field';
import { PasswordInput } from '@/components/ui/Input';
import { useErrorMessage } from '@/hooks/useErrorMessage';
import request, { ApiError } from '@/lib/api';

export default function ResetPasswordPage() {
  const t = useTranslations('auth');
  const getErrorMessage = useErrorMessage();
  const router = useRouter();
  const [password, setPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [passwordChanged, setPasswordChanged] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const watch = useFieldWatch();

  const code = typeof router.query.code === 'string' ? router.query.code : '';
  const passwordsMismatch = confirmPassword.length > 0 && password !== confirmPassword;

  const logoutAndRedirect = async () => {
    setSubmitting(true);
    setError(null);

    try {
      await request('/authen/logout', { method: 'POST' });
      await router.replace('/');
    } catch (requestError) {
      setError(
        requestError instanceof ApiError
          ? t('resetPassword.logoutErrorWithReason', {
              reason: getErrorMessage(requestError),
            })
          : t('resetPassword.logoutError'),
      );
    } finally {
      setSubmitting(false);
    }
  };

  const handleSubmit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    setError(null);

    if (!code) {
      setError(t('resetPassword.invalidLink'));
      return;
    }

    if (password !== confirmPassword) {
      setError(t('fields.passwordMismatch'));
      return;
    }

    setSubmitting(true);

    try {
      await request<{ message: string }>(
        `/authen/reset-password/${encodeURIComponent(code)}`,
        {
          method: 'PATCH',
          body: JSON.stringify({ password, confirmPassword }),
        },
      );
      setPasswordChanged(true);
      await logoutAndRedirect();
    } catch (requestError) {
      setError(
        requestError instanceof ApiError
          ? getErrorMessage(requestError)
          : t('resetPassword.error'),
      );
    } finally {
      setSubmitting(false);
    }
  };

  if (passwordChanged) {
    return (
      <AuthShell
        title={t('resetPassword.changed.title')}
        status='success'
        mascot={<StatusMascot status={error ? 'error' : 'success'} />}
        description={
          submitting
            ? t('resetPassword.changed.loggingOut')
            : t('resetPassword.changed.loginAgain')
        }
      >
        {(error || !submitting) && (
          <div className='flex flex-col gap-4'>
            {error && <Alert tone='danger'>{error}</Alert>}
            {!submitting && (
              <Button size='lg' block onClick={() => void logoutAndRedirect()}>
                {t('resetPassword.changed.logoutButton')}
              </Button>
            )}
          </div>
        )}
      </AuthShell>
    );
  }

  return (
    <AuthShell
      title={t('resetPassword.title')}
      mascot={
        <Mascot
          pose={passwordPose(watch.kind, watch.visible, 'idle')}
          expression={error || (router.isReady && !code) ? 'worried' : 'smile'}
          track={watch.target ?? 'pointer'}
          size={256}
        />
      }
      description={t('resetPassword.description')}
    >
      {router.isReady && !code ? (
        <Alert tone='danger'>{t('resetPassword.invalidLink')}</Alert>
      ) : (
        <form onSubmit={handleSubmit} className='flex flex-col gap-4' {...watch.handlers}>
          <Field label={t('resetPassword.newPassword')} htmlFor='reset-password' size='sm'>
            <PasswordInput
              id='reset-password'
              name='password'
              size='lg'
              autoComplete='new-password'
              autoFocus
              required
              minLength={8}
              maxLength={72}
              value={password}
              onChange={(event) => setPassword(event.target.value)}
              placeholder={t('resetPassword.newPasswordPlaceholder')}
            />
          </Field>
          <Field
            label={t('resetPassword.confirmPassword')}
            htmlFor='reset-confirm-password'
            size='sm'
            error={passwordsMismatch ? t('resetPassword.mismatchHint') : undefined}
          >
            <PasswordInput
              id='reset-confirm-password'
              name='confirmPassword'
              size='lg'
              autoComplete='new-password'
              required
              minLength={8}
              maxLength={72}
              value={confirmPassword}
              onChange={(event) => setConfirmPassword(event.target.value)}
              aria-invalid={passwordsMismatch}
              placeholder={t('resetPassword.confirmPassword')}
            />
          </Field>

          {error && <Alert tone='danger'>{error}</Alert>}

          <Button
            type='submit'
            size='lg'
           
            block
            disabled={submitting || !router.isReady || passwordsMismatch}
            className='mt-2'
          >
            {submitting ? t('resetPassword.submitting') : t('resetPassword.submit')}
          </Button>
        </form>
      )}
    </AuthShell>
  );
}
