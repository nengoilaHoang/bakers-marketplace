import type { GetServerSideProps } from 'next';
import { useTranslations } from 'next-intl';
import Link from 'next/link';
import { useState, type FormEvent } from 'react';

import AuthShell from '@/components/authen/AuthShell';
import GoogleOAuthButton from '@/components/authen/GoogleOAuthButton';
import {
  passwordPose,
  progressExpression,
  registerChecks,
  validRatio,
} from '@/components/authen/mascotMood';
import { AUTH_LINK } from '@/components/authen/styles';
import { useFieldWatch } from '@/components/authen/useFieldWatch';
import Mascot from '@/components/mascot/Mascot';
import Alert from '@/components/ui/Alert';
import Button from '@/components/ui/Button';
import Field from '@/components/ui/Field';
import Envelope from '@/components/authen/Envelope';
import Input, { PasswordInput } from '@/components/ui/Input';
import { useErrorMessage } from '@/hooks/useErrorMessage';
import request, { ApiError } from '@/lib/api';

const LINK_CLASSES = AUTH_LINK;

type RegisterPageProps = {
  googleClientId: string | null;
};

export default function RegisterPage({ googleClientId }: RegisterPageProps) {
  const t = useTranslations('auth');
  const getErrorMessage = useErrorMessage();
  const [form, setForm] = useState({
    displayName: '',
    email: '',
    password: '',
    confirmPassword: '',
  });
  const [submitting, setSubmitting] = useState(false);
  const [submittedEmail, setSubmittedEmail] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  // Hoạt hình: Kiến nhảy khi rê vào nút đăng ký.
  const [hopKey, setHopKey] = useState(0);
  const watch = useFieldWatch();
  const hop = () => setHopKey((key) => key + 1);

  const handleSubmit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    setError(null);

    if (form.password !== form.confirmPassword) {
      setError(t('fields.passwordMismatch'));
      return;
    }

    setSubmitting(true);

    try {
      await request<{ message: string }>('/authen/register', {
        method: 'POST',
        body: JSON.stringify({
          displayName: form.displayName.trim(),
          email: form.email.trim(),
          password: form.password,
        }),
      });

      setSubmittedEmail(form.email.trim());
    } catch (requestError) {
      setError(
        requestError instanceof ApiError
          ? getErrorMessage(requestError)
          : t('register.error'),
      );
    } finally {
      setSubmitting(false);
    }
  };

  if (submittedEmail) {
    return (
      <AuthShell
        title={t('register.checkEmail.title')}
        status='success'
        mascot={<Mascot pose='wave' expression='happy' holding={<Envelope />} size={256} />}
        description={
          t.rich('register.checkEmail.description', {
            email: submittedEmail,
            strong: (chunks) => <strong className='font-semibold text-ink'>{chunks}</strong>,
          })
        }
      >
        <div className='flex flex-col gap-4'>
          <Alert tone='info' className='w-full'>
            {t('register.checkEmail.spamHint')}
          </Alert>
          <Button variant='outline' size='lg' block onClick={() => setSubmittedEmail(null)}>
            {t('register.checkEmail.useAnother')}
          </Button>
        </div>
      </AuthShell>
    );
  }

  const mascot = (
    <Mascot
      pose={passwordPose(watch.kind, watch.visible, 'point')}
      expression={progressExpression(validRatio(registerChecks(form)))}
      reaction={hopKey > 0 ? 'hop' : 'none'}
      reactionKey={hopKey}
      track={watch.target}
      size={256}
    />
  );

  return (
    <AuthShell
      title={t('register.title')}
      mascot={mascot}
      description={t('register.description')}
      social={
        <GoogleOAuthButton
          flow='register'
          action={t('register.socialAction')}
          clientId={googleClientId}
          onError={setError}
        />
      }
    >
      <form onSubmit={handleSubmit} className='flex flex-col gap-4' {...watch.handlers}>
        <Field label={t('fields.displayName')} htmlFor='register-name' size='sm'>
          <Input
            id='register-name'
            name='displayName'
            size='lg'
            autoComplete='name'
            required
            minLength={1}
            maxLength={255}
            value={form.displayName}
            onChange={(event) => setForm({ ...form, displayName: event.target.value })}
            placeholder={t('fields.displayNamePlaceholder')}
          />
        </Field>
        <Field label={t('fields.email')} htmlFor='register-email' size='sm'>
          <Input
            id='register-email'
            name='email'
            type='email'
            size='lg'
            autoComplete='email'
            required
            maxLength={255}
            value={form.email}
            onChange={(event) => setForm({ ...form, email: event.target.value })}
            placeholder={t('fields.emailPlaceholder')}
          />
        </Field>
        <Field label={t('fields.password')} htmlFor='register-password' size='sm' hint={t('fields.passwordHint')}>
          <PasswordInput
            id='register-password'
            name='password'
            size='lg'
            autoComplete='new-password'
            required
            minLength={8}
            maxLength={72}
            value={form.password}
            onChange={(event) => setForm({ ...form, password: event.target.value })}
            placeholder={t('fields.passwordPlaceholder')}
          />
        </Field>
        <Field label={t('fields.confirmPassword')} htmlFor='register-confirm-password' size='sm'>
          <PasswordInput
            id='register-confirm-password'
            name='confirmPassword'
            size='lg'
            autoComplete='new-password'
            required
            minLength={8}
            maxLength={72}
            value={form.confirmPassword}
            onChange={(event) => setForm({ ...form, confirmPassword: event.target.value })}
            placeholder={t('fields.confirmPasswordPlaceholder')}
          />
        </Field>

        {error && <Alert tone='danger'>{error}</Alert>}

        <Button
          type='submit'
          size='lg'
          block
          disabled={submitting}
          className='mt-2'
          onMouseEnter={hop}
          onFocus={hop}
        >
          {submitting ? t('register.submitting') : t('register.submit')}
        </Button>
        <p className='mt-2 text-center text-body-sm text-ink-muted'>
          {t('links.haveAccount')}{' '}
          <Link href='/authen/login' className={LINK_CLASSES}>
            {t('links.logIn')}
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

export const getServerSideProps: GetServerSideProps<RegisterPageProps> = async () => ({
  props: {
    googleClientId: process.env.NEXT_GOOGLE_CLIENT_ID?.trim() || null,
  },
});
