import { useTranslations } from 'next-intl';
import { useEffect, useRef, useState, type FormEvent } from 'react';

import AppLayout from '@/components/layout/AppLayout';
import AvatarUpdater from '@/components/profile/AvatarUpdater';
import LanguageSettings from '@/components/profile/LanguageSettings';
import NotificationPreferences from '@/components/profile/NotificationPreferences';
import SettingsHeading from '@/components/profile/SettingsHeading';
import UserHeader from '@/components/profile/UserHeader';
import Alert, { type AlertTone } from '@/components/ui/Alert';
import Button, { ButtonLink } from '@/components/ui/Button';
import Container from '@/components/ui/Container';
import Field from '@/components/ui/Field';
import Input from '@/components/ui/Input';
import PageTitle from '@/components/ui/PageTitle';
import useAuth from '@/hooks/user/useAuthContext';
import request, { ApiError } from '@/lib/api';
import type { User } from '@/types/user';

type AccountSettings = {
  authProvider: 'GOOGLE' | null;
  canChangeEmail: boolean;
  canResetPassword: boolean;
};

export default function SettingsPage() {
  const t = useTranslations('community.settings');
  const tCommon = useTranslations('common');
  const { account, setAccount, isAuthenticating } = useAuth();
  const [draft, setDraft] = useState<{ userId: string; value: string } | null>(
    null,
  );
  const displayName =
    draft?.userId === account?.id
      ? (draft?.value ?? '')
      : (account?.displayName ?? '');
  const [showEmailForm, setShowEmailForm] = useState(false);
  const [newEmail, setNewEmail] = useState('');
  const [busy, setBusy] = useState<'profile' | 'email' | 'password' | null>(
    null,
  );
  const [notice, setNotice] = useState<{
    tone: AlertTone;
    message: string;
  } | null>(null);
  const [passwordEmailSent, setPasswordEmailSent] = useState(false);
  const [settingsAttempt, setSettingsAttempt] = useState(0);
  const [settings, setSettings] = useState<{
    userId: string;
    attempt: number;
    data: AccountSettings | null;
    error: string;
  } | null>(null);
  const currentSettings =
    settings?.userId === account?.id && settings?.attempt === settingsAttempt
      ? settings
      : null;
  const canChangeEmail = currentSettings?.data?.canChangeEmail === true;
  const canResetPassword = currentSettings?.data?.canResetPassword === true;
  const pending = useRef<AbortController | null>(null);
  const disabled = isAuthenticating || !account || busy !== null;

  useEffect(() => {
    if (!account?.id) return;
    const userId = account.id;
    let controller: AbortController | null = null;

    const timer = window.setTimeout(() => {
      const requestController = new AbortController();
      controller = requestController;
      void request<{ data: AccountSettings }>('/users/me/settings', {
        signal: requestController.signal,
      })
        .then(({ data }) => {
          if (!requestController.signal.aborted)
            setSettings({ userId, attempt: settingsAttempt, data, error: '' });
        })
        .catch((error: unknown) => {
          if (!requestController.signal.aborted)
            setSettings({
              userId,
              attempt: settingsAttempt,
              data: null,
              error:
                error instanceof ApiError
                  ? error.message
                  : t('errors.loadSettings'),
            });
        });
    }, 0);
    return () => {
      if (controller) {
        controller = null;
      }
      window.clearTimeout(timer);
    };
  }, [account?.id, settingsAttempt, t]);

  useEffect(
    () => () => {
      pending.current?.abort('cleanup');
      pending.current = null;
    },
    [account?.id],
  );

  async function saveProfile(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!account || pending.current) return;
    const normalizedName = displayName.trim();
    if (!normalizedName || normalizedName.length > 255) {
      setNotice({
        tone: 'danger',
        message: t('errors.displayNameLength'),
      });
      return;
    }
    const controller = new AbortController();
    pending.current = controller;
    setBusy('profile');
    setNotice(null);
    try {
      const { data } = await request<{ data: User }>('/users/me', {
        method: 'PATCH',
        body: JSON.stringify({ displayName: normalizedName }),
        signal: controller.signal,
      });
      if (controller.signal.aborted) return;
      setAccount(data);
      setDraft(null);
      setNotice({ tone: 'success', message: t('displayNameUpdated') });
    } catch (error) {
      if (!controller.signal.aborted) {
        setNotice({
          tone: 'danger',
          message:
            error instanceof ApiError
              ? error.message
              : t('errors.saveProfile'),
        });
      }
    } finally {
      if (pending.current === controller) {
        pending.current = null;
        setBusy(null);
      }
    }
  }

  async function changeEmail(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!account || pending.current) return;
    if (!canChangeEmail) {
      setNotice({
        tone: 'warning',
        message:
          currentSettings?.data?.authProvider === 'GOOGLE'
            ? t('errors.googleEmail')
            : t('errors.emailPermissionUnknown'),
      });
      return;
    }
    const normalizedEmail = newEmail.trim().toLowerCase();
    if (
      !normalizedEmail ||
      normalizedEmail.length > 255 ||
      normalizedEmail === account.email.toLowerCase()
    ) {
      setNotice({
        tone: 'danger',
        message: t('errors.invalidNewEmail'),
      });
      return;
    }
    const controller = new AbortController();
    pending.current = controller;
    setBusy('email');
    setNotice(null);
    try {
      await request('/authen/change-email', {
        method: 'POST',
        body: JSON.stringify({ newEmail: normalizedEmail }),
        signal: controller.signal,
      });
      if (controller.signal.aborted) return;
      setShowEmailForm(false);
      setNewEmail('');
      setNotice({
        tone: 'success',
        message: t('emailChangeSent', { current: account.email, next: normalizedEmail }),
      });
    } catch (error) {
      if (!controller.signal.aborted) {
        setNotice({
          tone: 'danger',
          message:
            error instanceof ApiError
              ? error.message
              : t('errors.changeEmail'),
        });
      }
    } finally {
      if (pending.current === controller) {
        pending.current = null;
        setBusy(null);
      }
    }
  }

  async function sendResetEmail() {
    if (!account || pending.current || !canResetPassword) return;
    const controller = new AbortController();
    pending.current = controller;
    setBusy('password');
    setNotice(null);
    try {
      await request('/authen/reset-password/me', {
        method: 'POST',
        signal: controller.signal,
      });
      if (controller.signal.aborted) return;
      setPasswordEmailSent(true);
      setNotice({
        tone: 'success',
        message: t('passwordEmailSent'),
      });
    } catch (error) {
      if (!controller.signal.aborted) {
        setNotice({
          tone: 'danger',
          message:
            error instanceof ApiError
              ? error.message
              : t('errors.passwordEmail'),
        });
      }
    } finally {
      if (pending.current === controller) {
        pending.current = null;
        setBusy(null);
      }
    }
  }

  return (
    <>
      <PageTitle title={t('title')} />
      <UserHeader title={t('title')} active='settings' account={account} />

      <Container size='narrow' className='flex flex-col gap-6 pt-10 pb-16'>
        {notice && <Alert tone={notice.tone}>{notice.message}</Alert>}
        {!isAuthenticating && !account && (
          <Alert
            tone='warning'
            action={
              <ButtonLink
                href='/authen/login?next=%2Fsettings'
                variant='outline'
              >
                {t('login')}
              </ButtonLink>
            }
          >
            {t('loginRequired')}
          </Alert>
        )}
        <section
          aria-labelledby='account-title'
          className='flex flex-col gap-5 rounded-card bg-card px-5 py-6 shadow-rest sm:px-8 sm:py-8'
        >
          <SettingsHeading id='account-title' icon='user'>
            {t('account')}
          </SettingsHeading>
          <AvatarUpdater
            account={account}
            currentAvatarUrl={account?.avatarImgUrl ?? null}
            disabled={disabled}
            onUpdated={setAccount}
            onNotice={setNotice}
          />
          <form
            onSubmit={saveProfile}
            className='flex flex-col items-start gap-4'
          >
            <Field
              label={t('displayName')}
              htmlFor='profile-name'
              required
              className='w-full'
            >
              <Input
                id='profile-name'
                name='displayName'
                autoComplete='nickname'
                required
                maxLength={255}
                disabled={disabled}
                value={displayName}
                onChange={(event) => {
                  if (account)
                    setDraft({ userId: account.id, value: event.target.value });
                }}
              />
            </Field>
            <Button
              type='submit'
              variant='outline'
              disabled={disabled || displayName.trim() === account?.displayName}
            >
              {busy === 'profile' ? tCommon('states.saving') : tCommon('actions.saveChanges')}
            </Button>
          </form>
          <div className='flex flex-wrap items-center justify-between gap-4 border-t border-line pt-5'>
            <div className='min-w-0'>
              <p className='text-body-sm font-semibold text-ink'>
                {t('currentEmail')}
              </p>
              <p className='mt-1 break-all text-body-sm text-ink-muted'>
                {account?.email ?? tCommon('states.loading')}
              </p>
            </div>
            <Button
              variant='outline'
              size='sm'
              disabled={disabled || !canChangeEmail}
              aria-expanded={showEmailForm && canChangeEmail}
              aria-controls='change-email-form'
              onClick={() => setShowEmailForm((current) => !current)}
            >
              {showEmailForm ? tCommon('actions.close') : t('changeEmail')}
            </Button>
          </div>
          {account && !currentSettings && (
            <Alert>{t('loadingSettings')}</Alert>
          )}
          {currentSettings?.error && (
            <Alert
              tone='danger'
              action={
                <Button
                  variant='outline'
                  size='sm'
                  onClick={() => setSettingsAttempt((value) => value + 1)}
                >
                  {tCommon('actions.retry')}
                </Button>
              }
            >
              {currentSettings.error}
            </Alert>
          )}
          {currentSettings?.data?.authProvider === 'GOOGLE' && (
            <Alert>
              {t('googleEmailNote')}
            </Alert>
          )}
          {showEmailForm && canChangeEmail && (
            <form
              id='change-email-form'
              onSubmit={changeEmail}
              className='flex flex-col items-start gap-4 border-t border-line pt-5'
            >
              <p className='text-body-sm text-ink-muted'>
                {t('emailChangeHint')}
              </p>
              <Field
                label={t('newEmail')}
                htmlFor='profile-new-email'
                required
                className='w-full'
              >
                <Input
                  id='profile-new-email'
                  name='newEmail'
                  type='email'
                  autoComplete='email'
                  required
                  maxLength={255}
                  disabled={disabled}
                  value={newEmail}
                  onChange={(event) => setNewEmail(event.target.value)}
                />
              </Field>
              <Button type='submit' variant='outline' disabled={disabled}>
                {busy === 'email' ? tCommon('states.sending') : t('sendEmailChange')}
              </Button>
            </form>
          )}
        </section>

        <section
          aria-labelledby='password-title'
          className='flex flex-col items-start gap-4 rounded-card bg-card px-5 py-6 shadow-rest sm:px-8 sm:py-8'
        >
          <SettingsHeading id='password-title' icon='shield'>
            {t('password')}
          </SettingsHeading>
          {currentSettings?.data && !canResetPassword ? (
            <Alert>
              {currentSettings.data.authProvider === 'GOOGLE'
                ? t('googlePassword')
                : t('noPassword')}
            </Alert>
          ) : (
            <>
              <p className='text-body-sm text-ink-muted'>
                {t('passwordHint')}
              </p>
              <Button
                variant='outline'
                onClick={() => void sendResetEmail()}
                disabled={disabled || !canResetPassword}
              >
                {busy === 'password'
                  ? tCommon('states.sending')
                  : passwordEmailSent
                    ? t('resendEmail')
                    : t('sendPasswordEmail')}
              </Button>
            </>
          )}
        </section>
        <LanguageSettings />
        {!isAuthenticating && account && (
          <NotificationPreferences key={account.id} />
        )}
      </Container>
    </>
  );
}

SettingsPage.getLayout = function getLayout(page: React.ReactElement) {
  return <AppLayout>{page}</AppLayout>;
};
