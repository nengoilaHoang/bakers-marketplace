import Link from 'next/link';
import Image from 'next/image';
import { useRouter } from 'next/router';
import { type PointerEvent, useEffect, useRef, useState } from 'react';

import Mascot from '@/components/mascot/Mascot';
import Alert, { type AlertTone } from '@/components/ui/Alert';
import Avatar from '@/components/ui/Avatar';
import Button, { ButtonLink } from '@/components/ui/Button';
import Field from '@/components/ui/Field';
import Input, { Textarea } from '@/components/ui/Input';
import RatingStars, { RatingInput } from '@/components/ui/RatingStars';
import useAuth from '@/hooks/user/useAuthContext';
import { ApiError } from '@/lib/api';
import { createRecipeRating, deleteRecipeRating, getRecipeRatings, updateRecipeRating } from '@/services/recipes';
import type { RecipeRatingsPage, RecipeRatingSummary } from '@/types/recipe';
import { formatDateTime } from '@/utils/format';

import { expressionForScore } from './ratingMood';

// Số sao đang rê chuột trên dải chọn sao (đọc từ ô radio trong nhãn đang rê); không rê thì null.
function hoveredStar(event: PointerEvent<HTMLElement>): number | null {
  const input = (event.target as HTMLElement).closest('label')?.querySelector('input[type=radio]');
  const value = input instanceof HTMLInputElement ? Number(input.value) : Number.NaN;
  return Number.isFinite(value) ? value : null;
}

export default function RecipeRatings({ recipeId, ownerId, onSummaryChange }: {
  recipeId: string;
  ownerId?: string | null;
  // Báo tóm tắt điểm ra ngoài (sao cạnh tiêu đề công thức); không gọi thêm API nào.
  onSummaryChange?: (summary: RecipeRatingSummary | null) => void;
}) {
  const router = useRouter();
  const { account, isAuthenticating } = useAuth();
  const [attempt, setAttempt] = useState(0);
  const requestKey = `${recipeId}:${account?.id ?? 'guest'}:${attempt}`;
  const [loaded, setLoaded] = useState<{
    key: string; page: RecipeRatingsPage | null; error: string; unavailable: boolean;
  } | null>(null);
  const [draft, setDraft] = useState<{ key: string; rating: number; comment: string } | null>(null);
  const [action, setAction] = useState<{
    key: string; busy: '' | 'save' | 'delete' | 'more'; tone: AlertTone; message: string;
  }>({ key: '', busy: '', tone: 'info', message: '' });
  const pending = useRef<AbortController | null>(null);
  const current = loaded?.key === requestKey ? loaded : null;
  const page = current?.page;
  const status = action.key === requestKey ? action : null;
  const busy = Boolean(status?.busy);
  const myRating = page?.myRating ?? null;
  const rating = draft?.key === requestKey ? draft.rating : myRating?.rating ?? 0;
  const comment = draft?.key === requestKey ? draft.comment : myRating?.comment ?? '';
  const isOwner = Boolean(account && account.id === ownerId);
  const loginHref = `/authen/login?next=${encodeURIComponent(`/recipes/${recipeId}#ratings`)}`;
  // Chỉ phục vụ mặt Kiến: điểm đang rê trên dải sao.
  const [hoverStar, setHoverStar] = useState<number | null>(null);
  const summary = page?.summary ?? null;

  useEffect(() => {
    onSummaryChange?.(summary);
  }, [summary, onSummaryChange]);

  useEffect(() => {
    if (isAuthenticating) return;
    let cancelled = false;
    const controller = new AbortController();
    const timer = window.setTimeout(() => {
      void getRecipeRatings(recipeId, { signal: controller.signal })
        .then((data) => {
          if (!cancelled && !controller.signal.aborted) {
            setLoaded({ key: requestKey, page: data, error: '', unavailable: false });
          }
        })
        .catch((error: unknown) => {
          if (error instanceof DOMException && error.name === 'AbortError') return;
          if (!cancelled && !controller.signal.aborted) {
            setLoaded({
              key: requestKey,
              page: null,
              error: error instanceof ApiError ? error.message : 'Không thể tải đánh giá. Vui lòng thử lại.',
              unavailable: error instanceof ApiError && error.status === 404,
            });
          }
        });
    }, 0);

    return () => {
      cancelled = true;
      window.clearTimeout(timer);
      controller.abort('cleanup');
    };
  }, [recipeId, requestKey, isAuthenticating]);

  useEffect(() => () => {
    pending.current?.abort('cleanup');
    pending.current = null;
  }, [requestKey]);

  async function loadMore() {
    if (!page?.nextCursor || pending.current) return;
    const controller = new AbortController();
    pending.current = controller;
    setAction({ key: requestKey, busy: 'more', tone: 'info', message: '' });
    try {
      const data = await getRecipeRatings(recipeId, { cursor: page.nextCursor, signal: controller.signal });
      if (controller.signal.aborted) return;
      setLoaded((previous) => {
        if (previous?.key !== requestKey || !previous.page) return previous;
        const existing = new Set(previous.page.reviews.map((review) => review.id));
        return { ...previous, page: { ...previous.page, summary: data.summary,
          reviews: [...previous.page.reviews, ...data.reviews.filter((review) => !existing.has(review.id))],
          nextCursor: data.nextCursor,
        } };
      });
    } catch (error) {
      if (controller.signal.aborted) return;
      if (error instanceof ApiError && error.status === 404) {
        setLoaded({ key: requestKey, page: null, error: 'Công thức đã bị xóa hoặc chuyển sang riêng tư.', unavailable: true });
      }
      setAction({ key: requestKey, busy: '', tone: 'danger', message: 'Không thể tải thêm đánh giá. Vui lòng thử lại.' });
    } finally {
      if (pending.current === controller) {
        pending.current = null;
        setAction((previous) => previous.key === requestKey ? { ...previous, busy: '' } : previous);
      }
    }
  }

  async function mutate(kind: 'save' | 'delete') {
    if (!page || pending.current || isOwner) return;
    if (!account) { void router.push(loginHref); return; }
    if (kind === 'save' && (!Number.isFinite(rating) || rating < 1 || rating > 5 || comment.trim().length > 2000)) {
      setAction({ key: requestKey, busy: '', tone: 'danger', message: 'Chọn từ 1 đến 5 sao và nhận xét tối đa 2.000 ký tự.' });
      return;
    }
    const controller = new AbortController();
    pending.current = controller;
    setAction({ key: requestKey, busy: kind, tone: 'info', message: '' });
    try {
      const payload = { rating, comment: comment.trim() || null };
      const receipt = kind === 'delete'
        ? await deleteRecipeRating(recipeId, controller.signal)
        : myRating
          ? await updateRecipeRating(recipeId, payload, controller.signal)
          : await createRecipeRating(recipeId, payload, controller.signal);
      if (controller.signal.aborted) return;
      setDraft({ key: requestKey, rating: receipt.myRating?.rating ?? 0, comment: receipt.myRating?.comment ?? '' });
      // Keep the displayed list consistent even if the following refresh fails.
      setLoaded((previous) => {
        if (previous?.key !== requestKey || !previous.page) return previous;
        const mine = receipt.myRating;
        let reviews = previous.page.reviews.filter((review) => kind !== 'delete' || review.rater.id !== account.id);
        if (mine) reviews = myRating
          ? reviews.map((review) => review.id === mine.id ? mine : review)
          : [mine, ...reviews];
        return { ...previous, page: { ...previous.page, ...receipt, reviews } };
      });
      setAction({ key: requestKey, busy: kind, tone: 'success', message: kind === 'delete' ? 'Đã xóa đánh giá của bạn.' : 'Đã lưu đánh giá của bạn.' });
      try {
        const fresh = await getRecipeRatings(recipeId, { signal: controller.signal });
        if (!controller.signal.aborted) setLoaded({ key: requestKey, page: fresh, error: '', unavailable: false });
      } catch (error) {
        if (controller.signal.aborted) return;
        if (error instanceof ApiError && error.status === 404) {
          setLoaded({ key: requestKey, page: null, error: 'Công thức đã bị xóa hoặc chuyển sang riêng tư.', unavailable: true });
        } else {
          setAction({ key: requestKey, busy: '', tone: 'warning', message: 'Thay đổi đã được lưu nhưng chưa tải lại được danh sách. Vui lòng thử tải lại đánh giá.' });
        }
      }
    } catch (error) {
      if (controller.signal.aborted) return;
      setAction({ key: requestKey, busy: '', tone: 'danger', message: error instanceof ApiError ? error.message : 'Không thể cập nhật đánh giá. Vui lòng thử lại.' });
      if (error instanceof ApiError && error.status === 401) void router.push(loginHref);
      if (error instanceof ApiError && (error.status === 404 || error.status === 409)) {
        // Another tab may have changed this rating or the recipe visibility.
        try {
          const fresh = await getRecipeRatings(recipeId, { signal: controller.signal });
          if (!controller.signal.aborted) {
            setLoaded({ key: requestKey, page: fresh, error: '', unavailable: false });
          }
        } catch (reloadError) {
          if (!controller.signal.aborted && reloadError instanceof ApiError && reloadError.status === 404) {
            setLoaded({ key: requestKey, page: null, error: 'Công thức đã bị xóa hoặc chuyển sang riêng tư.', unavailable: true });
          }
        }
      }
    } finally {
      if (pending.current === controller) {
        pending.current = null;
        setAction((previous) => previous.key === requestKey ? { ...previous, busy: '' } : previous);
      }
    }
  }

  const face = expressionForScore(hoverStar ?? rating);

  return (
    <section id='ratings' aria-labelledby='recipe-ratings-title' className='mt-16 scroll-mt-28 border-t border-line pt-12'>
      <h2 id='recipe-ratings-title' className='font-heading text-h2 font-semibold text-ink'>Đánh giá công thức</h2>
      {!current && <Alert className='mt-5'>Đang tải đánh giá…</Alert>}
      {current?.error && <Alert tone={current.unavailable ? 'warning' : 'danger'} className='mt-5'
        action={!current.unavailable && <Button variant='outline' size='sm' onClick={() => setAttempt((value) => value + 1)}>Thử lại</Button>}>
        {current.error}
      </Alert>}
      {page && (
        <div className='mt-6 grid items-start gap-8 lg:grid-cols-[minmax(0,20rem)_minmax(0,1fr)] lg:gap-10'>
          <div className='flex flex-col gap-5 rounded-card bg-card p-5 shadow-rest sm:p-6 lg:sticky lg:top-24'>
            <div>
              <RatingStars value={page.summary.average} count={page.summary.count} size='lg' valuePosition='end' />
              <p className='mt-2 text-body-sm text-ink-muted'>{page.summary.count ? `${page.summary.average}/5 · ${page.summary.count} lượt đánh giá` : 'Chưa có đánh giá nào.'}</p>
            </div>
            <dl className='flex flex-col gap-2'>
              {(['5', '4', '3', '2', '1'] as const).map((star) => (
                <div key={star} className='flex items-center gap-3 text-body-sm'>
                  <dt className='w-12 shrink-0 text-ink-muted'>{star} sao</dt>
                  <dd className='flex flex-1 items-center gap-3'>
                    <progress className='h-2 w-full appearance-none overflow-hidden rounded-full bg-line [&::-moz-progress-bar]:rounded-full [&::-moz-progress-bar]:bg-primary [&::-webkit-progress-bar]:rounded-full [&::-webkit-progress-bar]:bg-line [&::-webkit-progress-value]:rounded-full [&::-webkit-progress-value]:bg-primary'
                      value={page.summary.distribution[star]} max={page.summary.count || 1}
                      aria-label={`${star} sao: ${page.summary.distribution[star]} lượt`} />
                    <span className='w-8 shrink-0 text-right text-ink-muted tabular-nums'>{page.summary.distribution[star]}</span>
                  </dd>
                </div>
              ))}
            </dl>
            <p className='text-caption text-ink-subtle'>Điểm lẻ được xếp vào nhóm sao gần nhất.</p>
          </div>

          <div className='flex min-w-0 flex-col gap-8'>
            {status?.message && <Alert tone={status.tone} action={status.tone === 'warning'
              && <Button variant='outline' size='sm' disabled={busy} onClick={() => setAttempt((value) => value + 1)}>Tải lại đánh giá</Button>}>
              {status.message}
            </Alert>}
            {isOwner ? <Alert>Bạn là tác giả công thức này nên không thể tự đánh giá. Bạn vẫn có thể xem nhận xét của mọi người.</Alert>
              : !account ? <Alert action={<ButtonLink href={loginHref} variant='outline' size='sm'>Đăng nhập để đánh giá</ButtonLink>}>Đăng nhập để chấm sao và chia sẻ nhận xét.</Alert>
                : <form onSubmit={(event) => { event.preventDefault(); void mutate('save'); }} className='relative flex flex-col items-start gap-5 rounded-card bg-card p-5 shadow-rest sm:p-6'>
                  {/* Mặt Kiến đổi theo số sao đang rê / đang chọn: 1 mếu → 5 mắt sao */}
                  <Mascot expression={face} reaction={rating ? 'nod' : 'none'} reactionKey={rating}
                    size={88} className='pointer-events-none absolute top-3 right-4 h-auto w-16 sm:top-4 sm:right-6 sm:w-22' />
                  <h3 className='pr-20 font-heading text-h4 font-semibold sm:pr-28'>{myRating ? 'Đánh giá của bạn' : 'Viết đánh giá'}</h3>
                  <div className='-my-1 rounded-full bg-highlight-soft/60 px-4 py-2' onPointerOver={(event) => setHoverStar(hoveredStar(event))}
                    onPointerLeave={() => setHoverStar(null)}>
                    <RatingInput name={`recipe-rating-${recipeId}`} label='Chấm điểm công thức' value={rating} disabled={busy}
                      onChange={(value) => setDraft({ key: requestKey, rating: value, comment })} />
                  </div>
                  <Field label='Điểm từ 1 đến 5 (có thể nhập điểm lẻ)' htmlFor={`recipe-rating-score-${recipeId}`}>
                    <div className='w-40'>
                      <Input id={`recipe-rating-score-${recipeId}`} type='number' min={1} max={5} step='any' required
                        value={rating || ''} disabled={busy}
                        onChange={(event) => setDraft({ key: requestKey, rating: event.target.valueAsNumber || 0, comment })} />
                    </div>
                  </Field>
                  <Field label='Nhận xét (tùy chọn)' htmlFor={`recipe-review-${recipeId}`} className='w-full'>
                    <Textarea id={`recipe-review-${recipeId}`} maxLength={2000} rows={4} value={comment} disabled={busy}
                      placeholder='Chia sẻ cảm nhận của bạn về công thức…'
                      onChange={(event) => setDraft({ key: requestKey, rating, comment: event.target.value })} />
                  </Field>
                  <p className='-mt-3 self-end text-caption text-ink-subtle tabular-nums'>{comment.length}/2000 ký tự</p>
                  <div className='flex flex-wrap gap-3'>
                    <Button type='submit' disabled={busy}>{status?.busy === 'save' ? 'Đang lưu…' : myRating ? 'Lưu đánh giá' : 'Gửi đánh giá'}</Button>
                    {myRating && <Button variant='outline' disabled={busy} onClick={() => void mutate('delete')}>{status?.busy === 'delete' ? 'Đang xóa…' : 'Xóa đánh giá'}</Button>}
                  </div>
                </form>}
            <div>
              <h3 className='font-heading text-h4 font-semibold'>Nhận xét</h3>
              {page.reviews.length === 0 ? <p className='mt-4 rounded-card border border-dashed border-border-soft px-5 py-6 text-body-sm text-ink-muted'>Hãy là người đầu tiên đánh giá công thức này.</p>
                : <ul className='mt-4 flex flex-col gap-3'>
                  {page.reviews.map((review) => <li key={review.id} className='flex gap-4 rounded-card bg-card p-4 shadow-rest sm:p-5'>
                    <Avatar size='sm' src={review.rater.avatarImgUrl} label={`Ảnh đại diện ${review.rater.displayName}`} />
                    <div className='min-w-0 flex-1'>
                      <div className='flex flex-wrap items-center gap-x-3 gap-y-1'>
                        <Link href={`/users/${review.rater.id}`} className='font-medium text-ink hover:underline'>{review.rater.displayName}{review.rater.id === account?.id ? ' (Bạn)' : ''}</Link>
                        <RatingStars value={review.rating} valuePosition='none' size='md' />
                        <time dateTime={review.ratedAt} className='text-caption text-ink-subtle'>{formatDateTime(review.ratedAt)}</time>
                        {review.updatedAt !== review.ratedAt && <span className='text-caption text-ink-subtle'>Đã chỉnh sửa</span>}
                      </div>
                      <p className='mt-2 text-body-sm break-words whitespace-pre-wrap text-ink-muted'>{review.comment || 'Không có nhận xét.'}</p>
                      {review.media.length > 0 && <ul className='mt-3 flex flex-wrap gap-3' aria-label='Ảnh đính kèm đánh giá'>
                        {review.media.map((image) => <li key={image.id}>
                          <a href={image.url} target='_blank' rel='noopener noreferrer' className='block overflow-hidden rounded-box outline-none focus-visible:ring-2 focus-visible:ring-accent'>
                            <Image src={image.url} alt={image.displayName || 'Ảnh đính kèm đánh giá'}
                              width={image.width || 160} height={image.height || 120} unoptimized
                              className='h-24 w-32 object-cover' />
                          </a>
                        </li>)}
                      </ul>}
                    </div>
                  </li>)}
                </ul>}
              {page.nextCursor && <Button variant='outline' className='mt-5' disabled={busy} onClick={() => void loadMore()}>{status?.busy === 'more' ? 'Đang tải…' : 'Xem thêm đánh giá'}</Button>}
            </div>
          </div>
        </div>
      )}
    </section>
  );
}
