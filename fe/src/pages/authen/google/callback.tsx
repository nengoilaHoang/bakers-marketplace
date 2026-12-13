import { useErrorMessage } from '@/hooks/useErrorMessage';
import useAuth from '@/hooks/user/useAuthContext';
import { ApiError } from '@/lib/api';
import { postLoginDestination } from '@/lib/roleHome';
import {
  consumeGoogleOAuthState,
  getGoogleOAuthRedirectUri,
} from '@/lib/googleOAuth';
import { googleLogin } from '@/services/users';
import Head from 'next/head';
import { useTranslations } from 'next-intl';
import { useRouter } from 'next/router';
import { useEffect, useRef, useState } from 'react';

import AuthShell from '@/components/authen/AuthShell';
import StatusMascot from '@/components/authen/StatusMascot';
import Alert from '@/components/ui/Alert';
import { ButtonLink } from '@/components/ui/Button';

// Lỗi hiển thị: key dịch, câu mô tả do Google gửi (giữ nguyên), hoặc lỗi API (dịch lúc render).
type CallbackError =
  | { key: 'cancelled' | 'googleFailed' | 'invalidRequest' | 'failed' }
  | { text: string }
  | { error: ApiError };

function firstQueryValue(value: string | string[] | undefined): string {
  return Array.isArray(value) ? (value[0] ?? '') : (value ?? '');
}

export default function GoogleOAuthCallbackPage() {
  const t = useTranslations('auth.googleCallback');
  const getErrorMessage = useErrorMessage();
  const router = useRouter();
  const { setAccount } = useAuth();
  const callbackStarted = useRef(false);
  const [failure, setError] = useState<CallbackError | null>(null);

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

    if (oauthError) {
      consumeGoogleOAuthState(state, 'login');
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

    if (!code || !state || !consumeGoogleOAuthState(state, 'login')) {
      queueMicrotask(() =>
        setError({ key: 'invalidRequest' }),
      );
      return;
    }

    void googleLogin(code, getGoogleOAuthRedirectUri('login'))
      .then((user) => {
        setAccount(user);

        // Vendor vào khu quản lý tiệm, admin vào trang quản trị, người dùng khác quay lại trang đang xem
        return router.replace(postLoginDestination(user.role, router.query.next));
      })
      .catch((requestError: unknown) => {
        setError(
          requestError instanceof ApiError
            ? { error: requestError }
            : { key: 'failed' },
        );
      });
  }, [router, setAccount]);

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
      <AuthShell
        title={error ? t('errorTitle') : t('loadingTitle')}
        status={error ? 'error' : 'loading'}
        mascot={<StatusMascot status={error ? 'error' : 'loading'} />}
        description={error ? undefined : t('keepOpen')}
      >
        {error && (
          <div className='flex flex-col gap-4'>
            <Alert tone='danger'>{error}</Alert>
            <ButtonLink href='/authen/login' size='lg' block>
              {t('backToLogin')}
            </ButtonLink>
          </div>
        )}
      </AuthShell>
    </>
  );
}
