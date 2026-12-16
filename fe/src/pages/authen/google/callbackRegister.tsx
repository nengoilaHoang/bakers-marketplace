import { useErrorMessage } from '@/hooks/useErrorMessage';
import useAuth from '@/hooks/user/useAuthContext';
import { ApiError } from '@/lib/api';
import {
  consumeGoogleOAuthPurpose,
  consumeGoogleOAuthState,
  getGoogleOAuthRedirectUri,
  VENDOR_GOOGLE_SIGNUP_KEY,
} from '@/lib/googleOAuth';
import { googleRegister } from '@/services/users';
import { startVendorGoogleSignup } from '@/services/vendorApplications';
import Head from 'next/head';
import { useTranslations } from 'next-intl';
import { useRouter } from 'next/router';
import { useEffect, useRef, useState } from 'react';

import AuthShell from '@/components/authen/AuthShell';
import StatusMascot from '@/components/authen/StatusMascot';
import { useFieldWatch } from '@/components/authen/useFieldWatch';
import Mascot from '@/components/mascot/Mascot';
import Alert from '@/components/ui/Alert';
import Button, { ButtonLink } from '@/components/ui/Button';
import Field from '@/components/ui/Field';
import Input from '@/components/ui/Input';

// Lỗi hiển thị: key dịch, câu mô tả do Google gửi (giữ nguyên), hoặc lỗi API (dịch lúc render).
type CallbackError =
  | {
      key:
        | 'cancelled'
        | 'googleFailed'
        | 'invalidRequest'
        | 'googleAccountUnusable'
        | 'displayNameRequired'
        | 'failed';
    }
  | { text: string }
  | { error: ApiError };

function firstQueryValue(value: string | string[] | undefined): string {
  return Array.isArray(value) ? (value[0] ?? '') : (value ?? '');
}

export default function GoogleOAuthRegisterCallbackPage() {
  const t = useTranslations('auth.googleRegister');
  const tc = useTranslations('auth.googleCallback');
  const tf = useTranslations('auth.fields');
  const getErrorMessage = useErrorMessage();
  const router = useRouter();
  const { setAccount } = useAuth();
  const callbackStarted = useRef(false);
  const [authorizationCode, setAuthorizationCode] = useState<string | null>(
    null,
  );
  const [displayName, setDisplayName] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [failure, setError] = useState<CallbackError | null>(null);
  // Lượt Google của trang đăng ký bán hàng: quay lại trang đó thay vì hỏi tên hiển thị
  const [isVendorSignup, setIsVendorSignup] = useState(false);
  const watch = useFieldWatch();

  useEffect(() => {
    if (!router.isReady || callbackStarted.current) {
      return;
    }

    callbackStarted.current = true;

    const oauthError = firstQueryValue(router.query.error);
    const oauthErrorDescription = firstQueryValue(
      router.query.error_description,
    );
    const code = firstQueryValue(router.query.code);
    const state = firstQueryValue(router.query.state);
    const isVendor = consumeGoogleOAuthPurpose() === 'vendor';
    queueMicrotask(() => setIsVendorSignup(isVendor));

    if (oauthError) {
      consumeGoogleOAuthState(state, 'register');
      queueMicrotask(() =>
        setError(
          oauthErrorDescription
            ? { text: oauthErrorDescription }
            : {
                key:
                  oauthError === 'access_denied' ? 'cancelled' : 'googleFailed',
              },
        ),
      );
      return;
    }

    if (!code || !state || !consumeGoogleOAuthState(state, 'register')) {
      queueMicrotask(() =>
        setError({ key: 'invalidRequest' }),
      );
      return;
    }

    if (isVendor) {
      startVendorGoogleSignup(code, getGoogleOAuthRedirectUri('register'))
        .then(({ data }) => {
          sessionStorage.setItem(VENDOR_GOOGLE_SIGNUP_KEY, JSON.stringify(data));
          return router.replace('/authen/register-vendor');
        })
        .catch((e) => {
          setError(
            e instanceof ApiError
              ? { error: e }
              : { key: 'googleAccountUnusable' },
          );
        });
      return;
    }

    queueMicrotask(() => setAuthorizationCode(code));
  }, [router]);

  const handleSubmit = async (event: React.SubmitEvent<HTMLFormElement>) => {
    event.preventDefault();
    const normalizedDisplayName = displayName.trim();

    if (!authorizationCode || !normalizedDisplayName) {
      setError({ key: 'displayNameRequired' });
      return;
    }

    setSubmitting(true);
    setError(null);

    googleRegister(
      authorizationCode,
      getGoogleOAuthRedirectUri('register'),
      normalizedDisplayName,
    )
      .then((user) => {
        setAccount(user);
        return router.replace('/');
      })
      .catch((e) => {
        setError(e instanceof ApiError ? { error: e } : { key: 'failed' });
      })
      .finally(() => setSubmitting(false));
  };

  const error =
    failure === null
      ? null
      : 'error' in failure
        ? getErrorMessage(failure.error)
        : 'text' in failure
          ? failure.text
          : t(`errors.${failure.key}`);

  return (
    <>
      <Head>
        <meta name='robots' content='noindex' />
      </Head>
      {error && !authorizationCode ? (
        <AuthShell
          title={t('errorTitle')}
          status='error'
          mascot={<StatusMascot status='error' />}
        >
          <div className='flex flex-col gap-4'>
            <Alert tone='danger'>{error}</Alert>
            <ButtonLink
              href={isVendorSignup ? '/authen/register-vendor' : '/authen/register'}
              size='lg'
             
              block
            >
              {isVendorSignup ? t('backToVendorSignup') : t('backToSignup')}
            </ButtonLink>
          </div>
        </AuthShell>
      ) : authorizationCode ? (
        <AuthShell
          title={t('completeTitle')}
          mascot={
            <Mascot
              pose='point'
              expression={error ? 'worried' : displayName.trim() ? 'happy' : 'smile'}
              track={watch.target}
              size={256}
            />
          }
          description={t('completeDescription')}
        >
          <form onSubmit={handleSubmit} className='flex flex-col gap-4' {...watch.handlers}>
            <Field label={tf('displayName')} htmlFor='google-display-name' size='sm'>
              <Input
                id='google-display-name'
                name='displayName'
                size='lg'
                autoComplete='name'
                required
                minLength={1}
                maxLength={255}
                value={displayName}
                onChange={(event) => setDisplayName(event.target.value)}
                placeholder={tf('displayNamePlaceholder')}
              />
            </Field>

            {error && <Alert tone='danger'>{error}</Alert>}

            <Button
              type='submit'
              size='lg'
             
              block
              disabled={submitting}
              className='mt-2'
            >
              {submitting ? t('submitting') : t('completeTitle')}
            </Button>
          </form>
        </AuthShell>
      ) : (
        <AuthShell
          title={t('loadingTitle')}
          status='loading'
          description={tc('keepOpen')}
          mascot={<StatusMascot status='loading' />}
        />
      )}
    </>
  );
}
