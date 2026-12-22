import AuthShell from '@/components/authen/AuthShell';
import GoogleOAuthButton from '@/components/authen/GoogleOAuthButton';
import { loginErrorMood, passwordPose } from '@/components/authen/mascotMood';
import { AUTH_LINK } from '@/components/authen/styles';
import { useFieldWatch } from '@/components/authen/useFieldWatch';
import Mascot from '@/components/mascot/Mascot';
import Alert from '@/components/ui/Alert';
import Button from '@/components/ui/Button';
import Field from '@/components/ui/Field';
import Input, { PasswordInput } from '@/components/ui/Input';
import { useErrorMessage } from '@/hooks/useErrorMessage';
import useAuth from '@/hooks/user/useAuthContext';
import { ApiError } from '@/lib/api';
import { cn } from '@/lib/cn';
import { postLoginDestination } from '@/lib/roleHome';
import { normalLogin } from '@/services/users';
import type { GetServerSideProps } from 'next';
import { useTranslations } from 'next-intl';
import Link from 'next/link';
import { useRouter } from 'next/router';
import { useState } from 'react';

const LINK_CLASSES = AUTH_LINK;

// Tâm trạng của Kiến sau lần bấm đăng nhập gần nhất (chỉ để chạy hoạt hình).
type Mood = 'neutral' | 'wrong' | 'quiet' | 'success';

const EXPRESSIONS = {
  neutral: 'smile',
  wrong: 'sad',
  quiet: 'worried',
  success: 'happy',
} as const;

type LoginPageProps = {
  googleClientId: string | null;
};

export default function LoginPage({ googleClientId }: LoginPageProps) {
  const t = useTranslations('auth');
  const getErrorMessage = useErrorMessage();
  const router = useRouter();
  const { setAccount } = useAuth();
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [mood, setMood] = useState<Mood>('neutral');
  const [reactionKey, setReactionKey] = useState(0);
  const watch = useFieldWatch();

  // Gõ lại sau khi lỗi: Kiến thôi buồn.
  const calm = () => {
    if (mood === 'wrong' || mood === 'quiet') setMood('neutral');
  };

  const handleSubmit = async (event: React.SubmitEvent<HTMLFormElement>) => {
    event.preventDefault();
    setSubmitting(true);
    setError(null);

    try {
      const user = await normalLogin(email.trim(), password);
      setAccount(user);
      setMood('success');
      setReactionKey((key) => key + 1);

      // Vendor vào khu quản lý tiệm, admin vào trang quản trị, người dùng khác quay lại trang đang xem
      return router.replace(postLoginDestination(user.role, router.query.next));
    } catch (requestError) {
      const apiError = requestError instanceof ApiError ? requestError : null;
      const nextMood = loginErrorMood(apiError?.status, apiError?.code);
      setMood(nextMood);
      if (nextMood === 'wrong') setReactionKey((key) => key + 1);
      setError(
        requestError instanceof ApiError
          ? getErrorMessage(requestError)
          : t('login.error'),
      );
    } finally {
      setSubmitting(false);
    }
  };

  const mascot = (
    <Mascot
      pose={mood === 'success' ? 'wave' : passwordPose(watch.kind, watch.visible, 'idle')}
      expression={EXPRESSIONS[mood]}
      reaction={mood === 'success' ? 'wave-once' : mood === 'wrong' ? 'shake' : 'none'}
      reactionKey={reactionKey}
      track={watch.target ?? 'pointer'}
      size={256}
    />
  );

  return (
    <AuthShell
      title={t('login.title')}
      description={t('login.description')}
      mascot={mascot}
      social={
        <GoogleOAuthButton
          flow='login'
          action={t('login.submit')}
          clientId={googleClientId}
          onError={setError}
        />
      }
    >
      <form onSubmit={handleSubmit} className='flex flex-col gap-4' {...watch.handlers}>
        <Field label={t('fields.email')} htmlFor='login-email' size='sm'>
          <Input
            id='login-email'
            name='email'
            type='email'
            size='lg'
            autoComplete='email'
            required
            maxLength={255}
            value={email}
            onChange={(event) => {
              setEmail(event.target.value);
              calm();
            }}
            placeholder={t('fields.emailPlaceholder')}
          />
        </Field>
        <Field label={t('fields.password')} htmlFor='login-password' size='sm'>
          <PasswordInput
            id='login-password'
            name='password'
            size='lg'
            autoComplete='current-password'
            required
            value={password}
            onChange={(event) => {
              setPassword(event.target.value);
              calm();
            }}
            placeholder={t('fields.passwordPlaceholder')}
          />
        </Field>
        <Link
          href='/authen/forgot-password'
          className={cn('-mt-1 self-end text-body-sm', LINK_CLASSES)}
        >
          {t('links.forgotPassword')}
        </Link>

        {error && <Alert tone='danger'>{error}</Alert>}

        <Button
          type='submit'
          size='lg'
          block
          disabled={submitting}
          className='mt-2'
        >
          {submitting ? t('login.submitting') : t('login.submit')}
        </Button>
        <p className='mt-2 text-center text-body-sm text-ink-muted'>
          {t('links.noAccount')}{' '}
          <Link href='/authen/register' className={LINK_CLASSES}>
            {t('links.signUp')}
          </Link>
        </p>
        <p className='-mt-2 text-center text-body-sm text-ink-muted'>
          {t('links.wantShop')}{' '}
          <Link href='/authen/register-vendor' className={LINK_CLASSES}>
            {t('links.applyToSell')}
          </Link>
        </p>
      </form>
    </AuthShell>
  );
}

export const getServerSideProps: GetServerSideProps<LoginPageProps> = async () => ({
  props: {
    googleClientId: process.env.NEXT_GOOGLE_CLIENT_ID?.trim() || null,
  },
});
