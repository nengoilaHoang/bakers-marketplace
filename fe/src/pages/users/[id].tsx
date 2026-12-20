import { createTranslator, useTranslations } from 'next-intl';

import AppLayout from '@/components/layout/AppLayout';
import UserHeader from '@/components/profile/UserHeader';
import UserPostsTab from '@/components/profile/UserPostsTab';
import UserRecipesTab from '@/components/profile/UserRecipesTab';
import Alert from '@/components/ui/Alert';
import Button, { ButtonLink } from '@/components/ui/Button';
import Container from '@/components/ui/Container';
import PageTitle from '@/components/ui/PageTitle';
import { useDropdown } from '@/hooks/useDropdown';
import useAuth from '@/hooks/user/useAuthContext';
import { messages } from '@/i18n/messages';
import request, { ApiError } from '@/lib/api';
import type { UserReportReceipt } from '@/types/report';
import { useRouter } from 'next/router';
import { useEffect, useRef, useState, type FormEvent } from 'react';

type PublicProfile = {
  id: string;
  displayName: string;
  avatarImgUrl?: string | null;
  createdAt: string;
  followerCount: number;
  followingCount: number;
  following: boolean;
  /** Vendors only: domain of their public storefront (/store/<domain>). */
  storefrontDomain?: string | null;
};

const REPORT_REASONS = [
  'SPAM',
  'HARASSMENT',
  'INAPPROPRIATE_CONTENT',
  'IMPERSONATION',
  'OTHER',
] as const;

type ReportReason = (typeof REPORT_REASONS)[number];

// Lý do gửi lên BE luôn bằng tiếng Việt (admin đọc), giao diện hiện theo ngôn ngữ đang chọn
const viReasons = createTranslator({
  locale: 'vi',
  messages: messages.vi,
  namespace: 'community.userProfile.reasons',
});

const TABS = [
  { id: 'posts', Content: UserPostsTab },
  { id: 'recipes', Content: UserRecipesTab },
] as const;

export default function UserProfilePage() {
  const t = useTranslations('community.userProfile');
  const tCommon = useTranslations('common');
  const router = useRouter();
  const { account, isAuthenticating } = useAuth();
  const id = typeof router.query.id === 'string' ? router.query.id : '';
  const activeTab = TABS.find((tab) => tab.id === router.query.tab) ?? TABS[0];
  const { Content } = activeTab;
  const profileKey = `${id}:${account?.id ?? 'guest'}`;
  const [attempt, setAttempt] = useState(0);
  const [loaded, setLoaded] = useState<{
    key: string;
    attempt: number;
    profile: PublicProfile | null;
    // Khoá câu lỗi (dịch lúc render), rỗng = không lỗi
    error: '' | 'notFound' | 'load';
  } | null>(null);
  const [action, setAction] = useState({
    key: '',
    busy: '',
    error: '',
    success: '',
  });
  const [reason, setReason] = useState<ReportReason>('SPAM');
  const [details, setDetails] = useState('');
  const [isReportOpen, setIsReportOpen] = useState(false);
  const dialog = useRef<HTMLDialogElement>(null);
  const reportMenuButton = useRef<HTMLButtonElement>(null);
  const {
    ref: reportMenuRef,
    isOpen: isReportMenuOpen,
    toggle: toggleReportMenu,
    close: closeReportMenu,
  } = useDropdown();
  const mutation = useRef<AbortController | null>(null);
  const profile =
    loaded?.key === profileKey && loaded.attempt === attempt
      ? loaded.profile
      : null;
  const loadError =
    loaded?.key === profileKey && loaded.attempt === attempt
      ? loaded.error
      : '';
  const currentAction = action.key === profileKey ? action : null;
  const busy = Boolean(currentAction?.busy);
  const isSelf = account?.id === profile?.id;

  useEffect(() => {
    if (!router.isReady || !id || isAuthenticating) return;
    let cancelled = false;
    const controller = new AbortController();
    const timer = window.setTimeout(() => {
      void request<{ data: PublicProfile }>(
        `/users/${encodeURIComponent(id)}`,
        { signal: controller.signal },
      )
        .then(({ data }) => {
          if (!cancelled && !controller.signal.aborted) {
            setLoaded({ key: profileKey, attempt, profile: data, error: '' });
            setAction({ key: profileKey, busy: '', error: '', success: '' });
          }
        })
        .catch((error: unknown) => {
          if (error instanceof DOMException && error.name === 'AbortError')
            return;
          if (!cancelled && !controller.signal.aborted) {
            setLoaded({
              key: profileKey,
              attempt,
              profile: null,
              error:
                error instanceof ApiError &&
                (error.status === 404 || error.status === 400)
                  ? 'notFound'
                  : 'load',
            });
          }
        });
    }, 0);
    return () => {
      cancelled = true;
      window.clearTimeout(timer);
      controller.abort('cleanup');
    };
  }, [router.isReady, id, isAuthenticating, profileKey, attempt]);

  useEffect(() => {
    dialog.current?.close();
    closeReportMenu();
    return () => {
      mutation.current?.abort('cleanup');
      mutation.current = null;
    };
  }, [profileKey, closeReportMenu]);

  function requireLogin() {
    void router.push({
      pathname: '/authen/login',
      query: { next: `/users/${id}` },
    });
  }

  async function toggleFollow() {
    if (!profile || mutation.current) return;
    if (!account) {
      requireLogin();
      return;
    }
    const controller = new AbortController();
    mutation.current = controller;
    setAction({ key: profileKey, busy: 'follow', error: '', success: '' });
    try {
      const { data } = await request<{
        data: { following: boolean; followerCount: number };
      }>(`/users/${profile.id}/follow`, {
        method: profile.following ? 'DELETE' : 'POST',
        signal: controller.signal,
      });
      if (controller.signal.aborted) return;
      setLoaded((current) =>
        current?.key === profileKey && current.profile
          ? { ...current, profile: { ...current.profile, ...data } }
          : current,
      );
      setAction({
        key: profileKey,
        busy: '',
        error: '',
        success: data.following ? t('followed') : t('unfollowed'),
      });
    } catch (error) {
      if (controller.signal.aborted) return;
      if (error instanceof ApiError && error.status === 401) requireLogin();
      setAction({
        key: profileKey,
        busy: '',
        error:
          error instanceof ApiError
            ? error.message
            : t('errors.follow'),
        success: '',
      });
    } finally {
      if (mutation.current === controller) mutation.current = null;
    }
  }

  function openReport() {
    closeReportMenu();
    if (!account) {
      requireLogin();
      return;
    }
    if (mutation.current) return;
    setAction({ key: profileKey, busy: '', error: '', success: '' });
    setReason('SPAM');
    setDetails('');
    setIsReportOpen(true);
    dialog.current?.showModal();
  }

  async function submitReport(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!profile || mutation.current) return;
    if (!account) {
      requireLogin();
      return;
    }
    const reasonLabel = viReasons(reason);
    const trimmedDetails = details.trim();
    const submittedReason = trimmedDetails
      ? `${reasonLabel}: ${trimmedDetails}`
      : reasonLabel;
    const controller = new AbortController();
    mutation.current = controller;
    setAction({ key: profileKey, busy: 'report', error: '', success: '' });
    try {
      await request<{ data: UserReportReceipt }>(
        `/users/${profile.id}/reports`,
        {
          method: 'POST',
          body: JSON.stringify({ reason: submittedReason }),
          signal: controller.signal,
        },
      );
      if (controller.signal.aborted) return;
      dialog.current?.close();
      setAction({
        key: profileKey,
        busy: '',
        error: '',
        success: t('reportSent'),
      });
    } catch (error) {
      if (controller.signal.aborted) return;
      if (error instanceof ApiError && error.status === 401) requireLogin();
      setAction({
        key: profileKey,
        busy: '',
        error:
          error instanceof ApiError
            ? error.message
            : t('errors.report'),
        success: '',
      });
    } finally {
      if (mutation.current === controller) mutation.current = null;
    }
  }

  return (
    <>
      <PageTitle
        title={profile ? t('pageTitle', { name: profile.displayName }) : t('title')}
      />
      <UserHeader
        title={t('title')}
        profile={profile}
        loading={!profile && !loadError}
        tabsFilter={(tabs) =>
          tabs.filter((tab) => tab.id === 'posts' || tab.id === 'recipes')
        }
        active={activeTab.id}
        actions={
          profile ? (
            <>
              {profile.storefrontDomain && (
                <ButtonLink
                  href={`/store/${encodeURIComponent(profile.storefrontDomain)}`}
                  variant='outline'
                  size='sm'
                >
                  {t('viewStorefront')}
                </ButtonLink>
              )}
              {!isSelf && (
                <>
                  <Button
                    type='button'
                    variant={profile.following ? 'outline' : 'primary'}
                    size='sm'
                    disabled={busy}
                    aria-pressed={profile.following}
                    onClick={() => void toggleFollow()}
                  >
                    {currentAction?.busy === 'follow'
                      ? t('updating')
                      : profile.following
                        ? t('following')
                        : t('follow')}
                  </Button>
                  <div
                    ref={reportMenuRef}
                    className='relative'
                    onKeyDown={(event) => {
                      if (event.key === 'Escape')
                        reportMenuButton.current?.focus();
                    }}
                  >
                    <Button
                      ref={reportMenuButton}
                      type='button'
                      variant='outline'
                      size='sm'
                      disabled={busy}
                      onClick={toggleReportMenu}
                      aria-label={t('actionsLabel')}
                      aria-expanded={isReportMenuOpen}
                      aria-controls='profile-report-menu'
                    >
                      …
                    </Button>
                    {isReportMenuOpen && (
                      <button
                        id='profile-report-menu'
                        type='button'
                        disabled={busy}
                        onClick={openReport}
                        className='absolute top-full left-0 z-10 mt-2 w-60 rounded-box sm:right-0 sm:left-auto bg-card px-4 py-3 text-left text-body-sm text-ink shadow-lift outline-none hover:bg-plum-50 focus-visible:ring-2 focus-visible:ring-accent disabled:opacity-50'
                      >
                        {t('report')}
                      </button>
                    )}
                  </div>
                </>
              )}
            </>
          ) : undefined
        }
      />

      <Container
        size='narrow'
        className='pt-10 pb-16'
        aria-busy={!profile && !loadError}
      >
        {/* Báo cáo người dùng là thao tác nghiêm túc: Kiến ở góc im lặng khi khung báo cáo mở. */}
        {isReportOpen && <span hidden data-mascot-quiet='' />}
        {loadError && (
          <div>
            <Alert tone='danger'>{t(`errors.${loadError}`)}</Alert>
            <Button
              type='button'
              variant='outline'
              size='sm'
              onClick={() => setAttempt((value) => value + 1)}
              className='mt-4'
            >
              {tCommon('actions.retry')}
            </Button>
          </div>
        )}
        {profile && (
          <>
            {currentAction?.success && (
              <Alert tone='success' className='mb-6'>
                {currentAction.success}
              </Alert>
            )}
            {currentAction?.error && !isReportOpen && (
              <Alert tone='danger' className='mb-6'>
                {currentAction.error}
              </Alert>
            )}
            {!account && (
              <p className='mb-6 rounded-box bg-highlight-soft/70 px-4 py-3 text-body-sm text-ink-muted'>
                {t('loginPrompt')}
              </p>
            )}
            <h2 className='font-heading text-h3 font-semibold text-primary-deep'>{t(`tabs.${activeTab.id}`)}</h2>
            <div className='mt-5'>
              {router.isReady && <Content userId={profile?.id} />}
            </div>
          </>
        )}
      </Container>

      <dialog
        ref={dialog}
        aria-labelledby='report-title'
        aria-describedby='report-help'
        onCancel={(event) => {
          if (mutation.current) event.preventDefault();
        }}
        onClose={() => {
          setIsReportOpen(false);
          reportMenuButton.current?.focus();
        }}
        className='fixed inset-0 m-auto w-[calc(100%-3rem)] max-w-lg rounded-modal bg-card p-6 text-ink shadow-lift backdrop:bg-ink/40 sm:p-8'
      >
        <form onSubmit={submitReport}>
          <h2 id='report-title' className='font-heading text-h4 font-semibold text-primary-deep'>
            {t('report')}
          </h2>
          <p id='report-help' className='mt-2 text-body-sm text-ink-muted'>
            {t('reportHelp', { name: profile?.displayName ?? '' })}
          </p>
          {currentAction?.error && (
            <Alert tone='danger' className='mt-4'>
              {currentAction.error}
            </Alert>
          )}
          <label
            htmlFor='report-reason'
            className='mt-6 block text-body-sm font-medium text-ink'
          >
            {t('reason')}
          </label>
          <select
            id='report-reason'
            required
            autoFocus
            disabled={busy}
            value={reason}
            onChange={(event) => setReason(event.target.value as ReportReason)}
            className='mt-2 w-full rounded-field border border-line bg-card p-3 text-body-sm text-ink outline-none focus-visible:border-accent focus-visible:ring-2 focus-visible:ring-accent/50'
          >
            {REPORT_REASONS.map((value) => (
              <option key={value} value={value}>
                {t(`reasons.${value}`)}
              </option>
            ))}
          </select>
          <label
            htmlFor='report-details'
            className='mt-4 block text-body-sm font-medium text-ink'
          >
            {t('details')}
          </label>
          <textarea
            id='report-details'
            rows={3}
            maxLength={450}
            disabled={busy}
            value={details}
            onChange={(event) => setDetails(event.target.value)}
            className='mt-2 w-full rounded-field border border-line bg-card p-3 text-body-sm text-ink outline-none focus-visible:border-accent focus-visible:ring-2 focus-visible:ring-accent/50'
          />
          <p className='mt-1 text-right text-caption text-ink-muted'>
            {details.length}/450
          </p>
          <div className='mt-6 flex justify-end gap-3'>
            <Button
              type='button'
              variant='outline'
              size='sm'
              disabled={busy}
              onClick={() => dialog.current?.close()}
            >
              {t('cancel')}
            </Button>
            <Button type='submit' size='sm' disabled={busy}>
              {currentAction?.busy === 'report' ? tCommon('states.sending') : t('submitReport')}
            </Button>
          </div>
        </form>
      </dialog>
    </>
  );
}

UserProfilePage.getLayout = function getLayout(page: React.ReactElement) {
  return <AppLayout>{page}</AppLayout>;
};
