// components/ui/ErrorBoundary.tsx
import { useTranslations } from 'next-intl';
import Link from 'next/link';
import React from 'react';
import Button from '../ui/Button';
import Container from '../ui/Container';
import Icon from '../ui/Icon';
import ErrorShell from './ErrorShell';
import MascotScene from '../mascot/MascotScene';
import { useErrorMessage } from '@/hooks/useErrorMessage';

type ErrorBoundaryProps = {
  children: React.ReactNode;
};

type ErrorBoundaryState = {
  hasError: boolean;
  error: Error | null;
};

// Giao diện khi có lỗi: tách thành function component để dùng được hook dịch.
function ErrorFallback({
  error,
  onRetry,
}: Readonly<{ error: Error | null; onRetry: () => void }>) {
  const t = useTranslations('common.errorBoundary');
  const getErrorMessage = useErrorMessage();

  return (
    <ErrorShell title={t('title')}>
      {(site) => {
        const description = getErrorMessage(error, t('description'));
        const actions = (
          <>
            <Button
              variant='primary'
              onClick={onRetry}
            >
              <Icon name='refresh' className='size-4' />
              {t('retry')}
            </Button>
            <Link
              href='/'
              className='inline-flex items-center justify-center rounded-full border border-ink px-5 text-body text-ink hover:bg-ink/5'
            >
              {t('backToSafety')}
            </Link>
          </>
        );
        if (site) {
          return (
            <Container size='narrow' className='py-16'>
              <MascotScene
                as='h1'
                scene='error'
                title={t('heading')}
                description={description}
                action={actions}
              />
            </Container>
          );
        }
        return (
          <Container
            size='narrow'
            className='flex flex-col items-center justify-center py-16 text-center'
          >
            <div className='flex size-16 items-center justify-center rounded-full bg-danger-soft text-danger'>
              <Icon name='circle-alert' className='size-8' />
            </div>

            <h1 className='mt-6 font-heading text-h2 font-semibold text-ink'>
              {t('heading')}
            </h1>

            <p className='mt-2 max-w-md text-body text-ink-muted'>
              {description}
            </p>

            <div className='mt-6 flex flex-wrap gap-3 justify-center'>
              {actions}
            </div>
          </Container>
        );
      }}
    </ErrorShell>
  );
}

class ErrorBoundary extends React.Component<
  ErrorBoundaryProps,
  ErrorBoundaryState
> {
  public state: ErrorBoundaryState = { hasError: false, error: null };

  public static getDerivedStateFromError(error: Error): ErrorBoundaryState {
    return { hasError: true, error };
  }

  public componentDidCatch(error: Error, errorInfo: React.ErrorInfo): void {
    console.error('Uncaught client runtime error:', error, errorInfo);
  }

  public render() {
    if (this.state.hasError) {
      return (
        <ErrorFallback
          error={this.state.error}
          onRetry={() => {
            this.setState({ hasError: false, error: null });
            window.location.reload();
          }}
        />
      );
    }

    return this.props.children;
  }
}

export default ErrorBoundary;
