import { useRouter } from 'next/router';
import { useEffect, useRef, useState } from 'react';

import AuthShell from '@/components/authen/AuthShell';
import StatusMascot from '@/components/authen/StatusMascot';
import { celebrate } from '@/components/mascot/celebrate';
import Button, { ButtonLink } from '@/components/ui/Button';
import { ApiError } from '@/lib/api';
import { verifyVendorSignupEmail } from '@/services/vendorApplications';

const TITLES = {
  loading: 'Đang xác minh email',
  success: 'Đơn đã được gửi',
  error: 'Không thể xác minh',
} as const;

// Liên kết trong email xác minh của đơn đăng ký bán hàng: xác minh xong thì đơn tới ban quản trị.
export default function VerifyVendorSignupPage() {
  const router = useRouter();
  const requested = useRef<string | null>(null);
  const [attempt, setAttempt] = useState(0);
  const [status, setStatus] = useState<'loading' | 'success' | 'error'>('loading');
  const [message, setMessage] = useState('Đang xác minh địa chỉ email của bạn...');

  useEffect(() => {
    if (!router.isReady) return;

    const code = typeof router.query.code === 'string' ? router.query.code : '';
    const controller = new AbortController();
    const timer = window.setTimeout(() => {
      if (!code) {
        setStatus('error');
        setMessage('Liên kết xác minh không hợp lệ.');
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
          setMessage(
            `Email ${data.email} đã được xác minh. Đơn mở tiệm "${data.brandName}" đã tới ban quản trị; bạn sẽ nhận email khi có kết quả.`,
          );
        })
        .catch((error: unknown) => {
          if (error instanceof DOMException && error.name === 'AbortError') return;
          setStatus('error');
          setMessage(
            error instanceof ApiError
              ? error.message
              : 'Không thể xác minh email. Liên kết có thể đã hết hạn.',
          );
        });
    }, 0);

    return () => {
      window.clearTimeout(timer);
      controller.abort('cleanup');
    };
  }, [attempt, router.isReady, router.query.code]);

  return (
    <AuthShell
      title={TITLES[status]}
      status={status}
      description={message}
      mascot={<StatusMascot status={status} success='cheer' error='sad' />}
    >
      {status === 'success' && (
        <ButtonLink href='/' size='lg' block>
          Về trang chủ
        </ButtonLink>
      )}
      {status === 'error' && (
        <div className='flex flex-col gap-3'>
          <Button size='lg' block onClick={() => setAttempt((current) => current + 1)}>
            Thử lại
          </Button>
          <ButtonLink href='/authen/register-vendor' variant='outline' size='lg' block>
            Gửi đơn mới
          </ButtonLink>
        </div>
      )}
    </AuthShell>
  );
}
