import { useTranslations } from 'next-intl';
import Link from 'next/link';
import { useEffect, useState } from 'react';

import AuthShell from '@/components/authen/AuthShell';
import Envelope from '@/components/authen/Envelope';
import { AUTH_LINK } from '@/components/authen/styles';
import Mascot from '@/components/mascot/Mascot';
import Alert from '@/components/ui/Alert';
import { ButtonLink } from '@/components/ui/Button';
import ApplicationForm, {
  takeApplicationDraft,
  type ApplicationDraft,
} from '@/components/vendor-applications/ApplicationForm';
import { VENDOR_GOOGLE_SIGNUP_KEY } from '@/lib/googleOAuth';
import type {
  VendorGoogleSignup,
  VendorSignupResult,
} from '@/services/vendorApplications';

const LINK_CLASSES = AUTH_LINK;

function readGoogleSignup(): VendorGoogleSignup | null {
  try {
    const raw = sessionStorage.getItem(VENDOR_GOOGLE_SIGNUP_KEY);
    return raw ? (JSON.parse(raw) as VendorGoogleSignup) : null;
  } catch {
    return null;
  }
}

type Restored = {
  google: VendorGoogleSignup | null;
  draft: ApplicationDraft | null;
};

// Đăng ký bán hàng từ đầu (chưa có tài khoản): một form gồm tài khoản + tiệm + giấy tờ.
// Tài khoản cửa hàng chỉ được tạo khi quản trị viên duyệt đơn.
export default function RegisterVendorPage() {
  const t = useTranslations('auth.registerVendor');
  // sessionStorage chỉ có ở trình duyệt: đọc sau khi mount rồi mới vẽ form
  const [restored, setRestored] = useState<Restored | null>(null);
  const [result, setResult] = useState<VendorSignupResult | null>(null);

  useEffect(() => {
    queueMicrotask(() =>
      setRestored({ google: readGoogleSignup(), draft: takeApplicationDraft() }),
    );
  }, []);

  function clearGoogle() {
    sessionStorage.removeItem(VENDOR_GOOGLE_SIGNUP_KEY);
    setRestored((current) => current && { ...current, google: null });
  }

  function handleSubmitted(submitted: VendorSignupResult) {
    sessionStorage.removeItem(VENDOR_GOOGLE_SIGNUP_KEY);
    setResult(submitted);
    window.scrollTo({ top: 0 });
  }

  if (result) {
    return (
      <AuthShell
        title={result.needsEmailVerification ? t('checkEmailTitle') : t('submittedTitle')}
        status='success'
        mascot={
          result.needsEmailVerification ? (
            <Mascot pose='wave' expression='happy' holding={<Envelope />} reaction='wave-once' size={256} />
          ) : (
            <Mascot pose='cheer' expression='happy' reaction='hop' size={256} />
          )
        }
        description={
          result.needsEmailVerification ? (
            t.rich('checkEmailDescription', {
              email: result.email,
              strong: (chunks) => <strong className='font-semibold text-ink'>{chunks}</strong>,
            })
          ) : (
            t.rich('submittedDescription', {
              email: result.email,
              strong: (chunks) => <strong className='font-semibold text-ink'>{chunks}</strong>,
            })
          )
        }
      >
        <div className='flex flex-col gap-4'>
          {result.needsEmailVerification && (
            <Alert tone='info'>
              {t('linkHint')}
            </Alert>
          )}
          <ButtonLink href='/' size='lg' block>
            {t('backHome')}
          </ButtonLink>
        </div>
      </AuthShell>
    );
  }

  return (
    <AuthShell
      title={t('title')}
      description={t('description')}
      status={restored ? undefined : 'loading'}
      layout='stacked'
      mascot={<Mascot pose='wave' prop='cake' expression='happy' size={208} />}
    >
      {restored && (
        <div className='flex flex-col gap-8'>
          <ApplicationForm
            google={restored.google}
            draft={restored.draft}
            onClearGoogle={clearGoogle}
            onSubmitted={handleSubmitted}
          />
          <p className='text-center text-body-sm text-ink-muted'>
            {t('haveShopAccount')}{' '}
            <Link href='/authen/login' className={LINK_CLASSES}>
              {t('logIn')}
            </Link>
          </p>
        </div>
      )}
    </AuthShell>
  );
}
