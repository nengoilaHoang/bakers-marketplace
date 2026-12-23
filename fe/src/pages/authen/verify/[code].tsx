import { useTranslations } from 'next-intl';
import { useRouter } from 'next/router';
import { useEffect, useRef, useState } from 'react';

import AuthShell from '@/components/authen/AuthShell';
import StatusMascot from '@/components/authen/StatusMascot';
import { celebrate } from '@/components/mascot/celebrate';
import Button, { ButtonLink } from '@/components/ui/Button';
import { useErrorMessage } from '@/hooks/useErrorMessage';
import useAuth from '@/hooks/user/useAuthContext';
import request, { ApiError } from '@/lib/api';
import { getSession } from '@/services/users';

// Câu dưới tiêu đề: key dịch, hoặc lỗi từ API (dịch lúc render để đổi ngôn ngữ vẫn đúng).
type Message =
  | { key: 'verifying' | 'invalidLink' | 'success' | 'failed' }
  | { error: ApiError };

export default function VerifyEmailPage() {
  const t = useTranslations('auth.verify');
  const getErrorMessage = useErrorMessage();
  const router = useRouter();
  const { setAccount } = useAuth();
  const requestedCode = useRef<string | null>(null);
  const [attempt, setAttempt] = useState(0);
  const [status, setStatus] = useState<'loading' | 'success' | 'error'>('loading');
  const [message, setMessage] = useState<Message>({ key: 'verifying' });

  useEffect(() => {
    if (!router.isReady) {
      return;
    }

    const code = typeof router.query.code === 'string' ? router.query.code : '';
    const controller = new AbortController();
    const requestTimer = window.setTimeout(() => {
      if (!code) {
        setStatus('error');
        setMessage({ key: 'invalidLink' });
        return;
      }

      if (requestedCode.current === `${code}:${attempt}`) {
        return;
      }

      requestedCode.current = `${code}:${attempt}`;
      setStatus('loading');
      setMessage({ key: 'verifying' });

      void request(`/authen/verify/${encodeURIComponent(code)}`, {
        method: 'GET',
        signal: controller.signal,
      })
        .then(() => {
          // Server đã đăng nhập sẵn (đặt cookie), nhưng header vẫn giữ phiên "chưa đăng nhập"
          // đọc lúc mở trang: đọc lại phiên để hiện đúng tài khoản mà không cần tải lại trang.
          void getSession()
            .then(setAccount)
            .catch(() => undefined);
          void celebrate('email-verified');
          setStatus('success');
          setMessage({ key: 'success' });
        })
        .catch((requestError: unknown) => {
          if (requestError instanceof DOMException && requestError.name === 'AbortError') {
            return;
          }

          setStatus('error');
          setMessage(
            requestError instanceof ApiError
              ? { error: requestError }
              : { key: 'failed' },
          );
        });
    }, 0);

    return () => {
      window.clearTimeout(requestTimer);
      controller.abort('cleanup');
    };
  }, [attempt, router.isReady, router.query.code, setAccount]);

  return (
    <AuthShell
      title={t(`titles.${status}`)}
      status={status}
      description={
        'error' in message
          ? getErrorMessage(message.error)
          : t(`messages.${message.key}`)
      }
      mascot={<StatusMascot status={status} success='cheer' error='sad' />}
    >
      {status === 'success' && (
        <ButtonLink href='/' size='lg' block>
          {t('continue')}
        </ButtonLink>
      )}

      {status === 'error' && (
        <div className='flex flex-col gap-3'>
          <Button
            size='lg'
           
            block
            onClick={() => setAttempt((current) => current + 1)}
          >
            {t('retry')}
          </Button>
          <ButtonLink href='/authen/register' variant='outline' size='lg' block>
            {t('registerAgain')}
          </ButtonLink>
        </div>
      )}
    </AuthShell>
  );
}
