import { useTranslations } from 'next-intl';
import Link from 'next/link';
import { useRouter } from 'next/router';
import { useEffect, useState, type FormEvent } from 'react';

import AppLayout from '@/components/layout/AppLayout';
import KienFormError from '@/components/posts/KienFormError';
import PostFields from '@/components/posts/PostFields';
import Alert from '@/components/ui/Alert';
import Breadcrumb from '@/components/ui/Breadcrumb';
import Button, { ButtonLink } from '@/components/ui/Button';
import Container from '@/components/ui/Container';
import Icon from '@/components/ui/Icon';
import PageTitle from '@/components/ui/PageTitle';
import { ApiError, errorMessage } from '@/lib/api';
import { getCurrentUser, getPostById, updatePost } from '@/services/posts';
import type { PostRecipeSummary } from '@/types/post';
import { stripRecipeToken } from '@/utils/postContent';

function getErrorMessage(error: unknown, fallback: string): string {
  if (error instanceof ApiError && Array.isArray(error.details)) {
    const details = (error.details as { message: string }[])
      .map((detail) => detail.message)
      .join('; ');

    return details ? `${error.message} ${details}` : error.message;
  }

  return errorMessage(error, fallback);
}

export default function EditPostPage() {
  const t = useTranslations('community.postForm');
  const tErrors = useTranslations('community.errors');
  const tCommon = useTranslations('common');
  const router = useRouter();
  const id = typeof router.query.id === 'string' ? router.query.id : undefined;

  const [title, setTitle] = useState('');
  const [content, setContent] = useState('');
  const [tagsInput, setTagsInput] = useState('');
  const [recipe, setRecipe] = useState<PostRecipeSummary | null>(null);
  const [isLoading, setIsLoading] = useState(true);
  const [loadError, setLoadError] = useState<string | null>(null);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);
  // Chỉ phục vụ animation: tăng mỗi lần có lỗi để Kiến lắc đầu lại.
  const [errorKey, setErrorKey] = useState(0);

  useEffect(() => {
    if (!router.isReady || !id) return;

    let ignore = false;

    async function loadPost(postId: string) {
      try {
        const [post, user] = await Promise.all([
          getPostById(postId),
          getCurrentUser(),
        ]);

        if (ignore) return;

        if (!user || post.authorId !== user.id) {
          setLoadError(t('noPermission'));
          return;
        }

        setTitle(post.title);
        // BE tự giữ lại token công thức nếu content gửi lên không có
        setContent(stripRecipeToken(post.content));
        setTagsInput(post.tags.map((tag) => tag.name).join(', '));
        setRecipe(post.recipe);
      } catch (requestError) {
        if (!ignore) setLoadError(getErrorMessage(requestError, tErrors('generic')));
      } finally {
        if (!ignore) setIsLoading(false);
      }
    }

    void loadPost(id);

    return () => {
      ignore = true;
    };
  }, [id, router.isReady, t, tErrors]);

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!id) return;

    setIsSubmitting(true);
    setError(null);

    try {
      await updatePost(id, {
        title: title.trim(),
        content: content.trim(),
        tags: tagsInput
          .split(',')
          .map((tag) => tag.trim())
          .filter(Boolean),
      });

      await router.push(`/posts/${id}`);
    } catch (requestError) {
      setError(getErrorMessage(requestError, tErrors('generic')));
      setErrorKey((value) => value + 1);
      setIsSubmitting(false);
    }
  }

  const postHref = id ? `/posts/${id}` : '/';

  return (
    <>
      <PageTitle title={t('editTitle')} />

      <Container size='narrow' className='pt-6 pb-20'>
        <div className='mx-auto max-w-3xl'>
          <Breadcrumb
            className='-ml-2'
            items={[
              { label: t('breadcrumb.forum'), href: '/' },
              { label: title || t('breadcrumb.post'), href: postHref },
              { label: t('breadcrumb.edit') },
            ]}
          />
          <h1 className='mt-6 font-heading text-h1 font-bold text-primary-deep'>
            {t('editTitle')}
          </h1>

          <div className='mt-6'>
            {isLoading ? (
              <div
                role='status'
                aria-label={t('loading')}
                className='flex h-96 flex-col gap-5 rounded-card bg-card p-9 shadow-rest motion-safe:animate-pulse'
              >
                <div className='h-12 rounded-field bg-plum-50' />
                <div className='flex-1 rounded-field bg-plum-50' />
                <div className='h-12 rounded-field bg-plum-50' />
              </div>
            ) : loadError ? (
              <Alert tone='danger' action={<ButtonLink href={postHref} variant='outline' size='sm'>{t('backToPost')}</ButtonLink>}>
                {loadError}
              </Alert>
            ) : (
              <form
                onSubmit={handleSubmit}
                className='flex flex-col gap-7 rounded-card bg-card px-5 pt-7 pb-8 shadow-rest sm:px-9 sm:pt-9 sm:pb-10'
              >
                <PostFields
                  title={title}
                  content={content}
                  tagsInput={tagsInput}
                  onTitleChange={setTitle}
                  onContentChange={setContent}
                  onTagsInputChange={setTagsInput}
                  disabled={isSubmitting}
                />

                {recipe && (
                  <p className='flex flex-wrap items-center gap-2 rounded-box bg-highlight-soft/70 px-5 py-4 text-body-sm text-ink'>
                    <Icon name='chef-hat' className='size-5 text-primary' />
                    {t('recipe.attached')}
                    <Link
                      href={`/recipes/${encodeURIComponent(recipe.id)}`}
                      className='rounded-control font-semibold underline decoration-accent underline-offset-4 outline-none focus-visible:ring-2 focus-visible:ring-accent'
                    >
                      {recipe.title}
                    </Link>
                    <span className='text-ink-muted'>{t('recipe.locked')}</span>
                  </p>
                )}

                {error && <KienFormError shakeKey={errorKey}>{error}</KienFormError>}

                <div className='flex flex-wrap items-center gap-3 border-t border-line pt-6'>
                  <Button type='submit' disabled={isSubmitting} size='lg' className='min-w-38'>
                    {isSubmitting ? tCommon('states.saving') : tCommon('actions.saveChanges')}
                  </Button>
                  <ButtonLink href={postHref} variant='ghost' size='lg'>
                    {t('cancel')}
                  </ButtonLink>
                </div>
              </form>
            )}
          </div>
        </div>
      </Container>
    </>
  );
}

EditPostPage.getLayout = function getLayout(page: React.ReactElement) {
  return <AppLayout>{page}</AppLayout>;
};
