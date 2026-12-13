import { useTranslations } from 'next-intl';
import Link from 'next/link';
import { useEffect, useRef, useState, type FormEvent } from 'react';

import AuthShell from '@/components/authen/AuthShell';
import { FlyingEnvelope } from '@/components/authen/Envelope';
import { AUTH_LINK } from '@/components/authen/styles';
import Mascot from '@/components/mascot/Mascot';
import Alert from '@/components/ui/Alert';
import Button, { ButtonLink } from '@/components/ui/Button';
import Field from '@/components/ui/Field';
import Input from '@/components/ui/Input';
import { useErrorMessage } from '@/hooks/useErrorMessage';
import request, { ApiError } from '@/lib/api';

export default function ForgotPasswordPage() {
  const t = useTranslations('auth');
  const getErrorMessage = useErrorMessage();
  const [email, setEmail] = useState('');
  const [submittedEmail, setSubmittedEmail] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);
  // Hoạt hình: phong thư bay đi (flightKey) rồi Kiến vẫy tay (landed).
  const [flightKey, setFlightKey] = useState(0);
  const [landed, setLanded] = useState(false);
  // Hẹn giờ "phong thư bay xong": huỷ khi rời trang.
  const landTimer = useRef<number | undefined>(undefined);
  useEffect(() => () => window.clearTimeout(landTimer.current), []);

  const handleSubmit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    setSubmitting(true);
    setError(null);
    const normalizedEmail = email.trim();

    try {
      await request<{ message: string }>('/authen/reset-password', {
        method: 'POST',
        body: JSON.stringify({ email: normalizedEmail }),
      });
      setSubmittedEmail(normalizedEmail);
      setLanded(false);
      setFlightKey((key) => key + 1);
      window.clearTimeout(landTimer.current);
      landTimer.current = window.setTimeout(() => setLanded(true), 900);
    } catch (requestError) {
      setError(
        requestError instanceof ApiError
          ? getErrorMessage(requestError)
          : t('forgotPassword.error'),
      );
    } finally {
      setSubmitting(false);
    }
  };

  if (submittedEmail) {
    return (
      <AuthShell
        title={t('forgotPassword.sent.title')}
        status='success'
        mascot={
          <Mascot
            pose='wave'
            expression='happy'
            holding={landed ? undefined : <FlyingEnvelope key={flightKey} />}
            reaction={landed ? 'wave-once' : 'none'}
            reactionKey={flightKey}
            size={256}
          />
        }
        description={
          t.rich('forgotPassword.sent.description', {
            email: submittedEmail,
            strong: (chunks) => <strong className='font-semibold text-ink'>{chunks}</strong>,
          })
        }
      >
        <div className='flex flex-col gap-4'>
          <Alert tone='info'>
            {t('forgotPassword.sent.hint')}
          </Alert>
          <ButtonLink href='/authen/login' size='lg' block>
            {t('links.backToLogin')}
          </ButtonLink>
          <Button
            variant='outline'
            size='lg'
            block
            onClick={() => {
              setSubmittedEmail(null);
              setError(null);
            }}
          >
            {t('register.checkEmail.useAnother')}
          </Button>
        </div>
      </AuthShell>
    );
  }

  return (
    <AuthShell
      title={t('forgotPassword.title')}
      mascot={<Mascot pose='scratch' expression={error ? 'worried' : 'smile'} size={256} />}
      description={t('forgotPassword.description')}
    >
      <form onSubmit={handleSubmit} className='flex flex-col gap-4'>
        <Field label={t('fields.email')} htmlFor='forgot-email' size='sm'>
          <Input
            id='forgot-email'
            name='email'
            type='email'
            size='lg'
            autoComplete='email'
            autoFocus
            required
            maxLength={255}
            value={email}
            onChange={(event) => setEmail(event.target.value)}
            placeholder={t('fields.emailPlaceholder')}
          />
        </Field>

        {error && <Alert tone='danger'>{error}</Alert>}

        <Button type='submit' size='lg' block disabled={submitting} className='mt-2'>
          {submitting ? t('register.submitting') : t('forgotPassword.submit')}
        </Button>
        <p className='mt-2 text-center text-body-sm text-ink-muted'>
          {t('forgotPassword.remembered')}{' '}
          <Link
            href='/authen/login'
            className={AUTH_LINK}
          >
            {t('links.logIn')}
          </Link>
        </p>
      </form>
    </AuthShell>
  );
}
