import { useTranslations } from 'next-intl';
import Link from 'next/link';
import { useEffect, useState, type FormEvent, type ReactNode } from 'react';

import Alert from '@/components/ui/Alert';
import Avatar from '@/components/ui/Avatar';
import Badge from '@/components/ui/Badge';
import Button from '@/components/ui/Button';
import Field from '@/components/ui/Field';
import Icon from '@/components/ui/Icon';
import { Textarea } from '@/components/ui/Input';
import Modal from '@/components/ui/Modal';
import { getUserProfile, reportUser } from '@/services/users';
import type { PublicProfile, UserRole } from '@/types/user';
import { useFormat } from '@/utils/format';
import { errorMessage } from '@/lib/api';

// Vai trò đáng nêu trên hồ sơ; khách hàng thường không cần nhãn.
const ROLE_LABEL_KEYS: Partial<Record<UserRole, 'vendor' | 'baker' | 'admin'>> = {
  VENDOR: 'vendor',
  BAKER: 'baker',
  ADMIN: 'admin',
};

type Notice = { tone: 'success' | 'danger'; text: string };

function ReportUserForm({ profile }: { profile: PublicProfile }) {
  const t = useTranslations('community.authorProfile');
  const tErrors = useTranslations('community.errors');
  const [reason, setReason] = useState('');
  const [isSending, setIsSending] = useState(false);
  const [notice, setNotice] = useState<Notice | null>(null);

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!reason.trim()) return;

    setIsSending(true);
    setNotice(null);

    try {
      await reportUser(profile.id, reason.trim());
      setReason('');
      setNotice({ tone: 'success', text: t('report.sent') });
    } catch (error) {
      setNotice({ tone: 'danger', text: errorMessage(error, tErrors('generic')) });
    } finally {
      setIsSending(false);
    }
  }

  return (
    <details className='rounded-box border border-line px-5 py-4'>
      <summary className='flex cursor-pointer list-none items-center gap-2 rounded-control text-body-sm text-ink-muted outline-none focus-visible:ring-2 focus-visible:ring-accent'>
        <Icon name='flag' className='size-4' />
        {t('report.title')}
      </summary>
      <form onSubmit={handleSubmit} className='mt-4 flex flex-col gap-3'>
        <Field label={t('report.reason')} htmlFor={`report-user-${profile.id}`} size='sm'>
          <Textarea
            id={`report-user-${profile.id}`}
            rows={3}
            maxLength={500}
            value={reason}
            onChange={(event) => setReason(event.target.value)}
            placeholder={t('report.placeholder')}
            disabled={isSending}
          />
        </Field>
        <div>
          <Button type='submit' variant='outline' size='sm' disabled={isSending || !reason.trim()}>
            {isSending ? t('report.sending') : t('report.submit')}
          </Button>
        </div>
        {notice && <Alert tone={notice.tone}>{notice.text}</Alert>}
      </form>
    </details>
  );
}

function ProfileContent({
  userId,
  currentUserId,
}: {
  userId: string;
  currentUserId: string | null;
}) {
  const t = useTranslations('community.authorProfile');
  const tErrors = useTranslations('community.errors');
  const { formatDate } = useFormat();
  const [profile, setProfile] = useState<PublicProfile | null>(null);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    let cancelled = false;
    const controller = new AbortController();
    const timer = window.setTimeout(() => {
      getUserProfile(userId, { signal: controller.signal })
        .then((data) => {
          if (!cancelled && !controller.signal.aborted) setProfile(data);
        })
        .catch((requestError) => {
          if (requestError instanceof DOMException && requestError.name === 'AbortError') return;
          if (!cancelled && !controller.signal.aborted) setError(errorMessage(requestError, tErrors('generic')));
        });
    }, 0);

    return () => {
      cancelled = true;
      window.clearTimeout(timer);
      controller.abort('cleanup');
    };
  }, [userId, tErrors]);

  if (error) {
    return <Alert tone='danger'>{error}</Alert>;
  }

  if (!profile) {
    return (
      <div role='status' aria-label={t('loading')} className='flex items-center gap-4'>
        <div className='size-22 animate-pulse rounded-full bg-surface-soft' />
        <div className='h-6 flex-1 animate-pulse rounded-control bg-surface-soft' />
      </div>
    );
  }

  const roleLabelKey = ROLE_LABEL_KEYS[profile.role];
  const roleLabel = roleLabelKey ? t(`roles.${roleLabelKey}`) : null;
  const isSelf = currentUserId === profile.id;

  return (
    <>
      <div className='flex items-center gap-5'>
        <Avatar
          size='md'
          src={profile.avatarImgUrl}
          label={t('avatar', { name: profile.displayName })}
        />
        <div className='flex min-w-0 flex-col gap-1.5'>
          <Link
            href={`/users/${profile.id}`}
            className='text-h5 font-semibold wrap-break-word text-ink underline-offset-4 hover:underline'
          >
            {profile.displayName}
          </Link>
          {roleLabel && (
            <span>
              <Badge casing='sentence' tone='secondary'>{roleLabel}</Badge>
            </span>
          )}
          <p className='text-caption font-light text-ink-muted'>
            {t('joined', { date: formatDate(profile.createdAt) ?? '' })}
          </p>
        </div>
      </div>

      {isSelf ? null : currentUserId ? (
        <ReportUserForm profile={profile} />
      ) : (
        <p className='text-body-sm font-light text-ink-muted'>
          {t.rich('loginToReport', {
            link: (chunks) => (
              <Link href='/authen/login' className='font-medium text-ink underline'>
                {chunks}
              </Link>
            ),
          })}
        </p>
      )}
    </>
  );
}

type AuthorProfileButtonProps = Readonly<{
  // null: tài khoản đã bị xoá, chỉ hiện chữ, không bấm được.
  author: { id: string; displayName: string } | null;
  currentUserId: string | null;
  // Nội dung hiển thị của nút (giữ nguyên kiểu chữ nơi đặt nút).
  children: ReactNode;
}>;

// Tên tác giả bấm được: mở hộp hồ sơ công khai, có chỗ báo cáo người dùng.
export default function AuthorProfileButton({
  author,
  currentUserId,
  children,
}: AuthorProfileButtonProps) {
  const t = useTranslations('community.authorProfile');
  const [open, setOpen] = useState(false);

  if (!author) {
    return <>{children}</>;
  }

  return (
    <>
      <button
        type='button'
        onClick={() => setOpen(true)}
        aria-haspopup='dialog'
        className='cursor-pointer rounded-tick text-left underline-offset-4 outline-none hover:underline focus-visible:ring-2 focus-visible:ring-accent'
      >
        {children}
      </button>
      <Modal open={open} onClose={() => setOpen(false)} title={t('title')}>
        {open && <ProfileContent userId={author.id} currentUserId={currentUserId} />}
      </Modal>
    </>
  );
}
