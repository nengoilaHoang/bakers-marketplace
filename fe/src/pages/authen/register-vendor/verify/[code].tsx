import { useTranslations } from 'next-intl';
import { useRouter } from 'next/router';
import { useEffect, useRef, useState } from 'react';

import AuthShell from '@/components/authen/AuthShell';
import StatusMascot from '@/components/authen/StatusMascot';
import { celebrate } from '@/components/mascot/celebrate';
import Button, { ButtonLink } from '@/components/ui/Button';
import { useErrorMessage } from '@/hooks/useErrorMessage';
import { ApiError } from '@/lib/api';
import { verifyVendorSignupEmail } from '@/services/vendorApplications';

// Câu dưới tiêu đề: key dịch, kết quả xác minh, hoặc lỗi từ API (dịch lúc render).
type Message =
  | { key: 'verifying' | 'invalidLink' | 'failed' }
  | { email: string; brandName: string }
  | { error: ApiError };

// Liên kết trong email xác minh của đơn đăng ký bán hàng: xác minh xong thì đơn tới ban quản trị.
export default function VerifyVendorSignupPage() {
  const t = useTranslations('auth.verifyVendor');
  const tv = useTranslations('auth.verify');
  const getErrorMessage = useErrorMessage();
  const router = useRouter();
  const requested = useRef<string | null>(null);
  const [attempt, setAttempt] = useState(0);
  const [status, setStatus] = useState<'loading' | 'success' | 'error'>('loading');
  const [message, setMessage] = useState<Message>({ key: 'verifying' });

  useEffect(() => {
    if (!router.isReady) return;

    const code = typeof router.query.code === 'string' ? router.query.code : '';
    const controller = new AbortController();
    const timer = window.setTimeout(() => {
      if (!code) {
        setStatus('error');
        setMessage({ key: 'invalidLink' });
        return;
      }
      // React Strict Mode chạy effect 2 lần: mỗi lượt thử chỉ gọi một lần
      if (requested.current === `${code}:${attempt}`) return;
      requested.current = `${code}:${attempt}`;
      setStatus('loading');

      verifyVendorSignupEmail(code, { signal: controller.signal })
        .then(({ data }) => {
          void celebrate('email-verified');
          setStatus('success');
          setMessage({ email: data.email, brandName: data.brandName });
        })
        .catch((error: unknown) => {
          if (error instanceof DOMException && error.name === 'AbortError') return;
          setStatus('error');
          setMessage(error instanceof ApiError ? { error } : { key: 'failed' });
        });
    }, 0);

    return () => {
      window.clearTimeout(timer);
      controller.abort('cleanup');
    };
  }, [attempt, router.isReady, router.query.code]);

  return (
    <AuthShell
      title={status === 'success' ? t('successTitle') : tv(`titles.${status}`)}
      status={status}
      description={
        'error' in message
          ? getErrorMessage(message.error)
          : 'key' in message
            ? tv(`messages.${message.key}`)
            : t('success', { email: message.email, brandName: message.brandName })
      }
      mascot={<StatusMascot status={status} success='cheer' error='sad' />}
    >
      {status === 'success' && (
        <ButtonLink href='/' size='lg' block>
          {t('backHome')}
        </ButtonLink>
      )}
      {status === 'error' && (
        <div className='flex flex-col gap-3'>
          <Button size='lg' block onClick={() => setAttempt((current) => current + 1)}>
            {tv('retry')}
          </Button>
          <ButtonLink href='/authen/register-vendor' variant='outline' size='lg' block>
            {t('newApplication')}
          </ButtonLink>
        </div>
      )}
    </AuthShell>
  );
}
