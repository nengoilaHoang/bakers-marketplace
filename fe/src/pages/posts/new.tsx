import { useTranslations } from 'next-intl';
import Link from 'next/link';
import { useRouter } from 'next/router';
import { useEffect, useState } from 'react';

import AppLayout from '@/components/layout/AppLayout';
import KienFormError from '@/components/posts/KienFormError';
import PostFields from '@/components/posts/PostFields';
import { KIEN_NOTE } from '@/components/feed/kienHoldings';
import { celebrate } from '@/components/mascot/celebrate';
import Mascot from '@/components/mascot/Mascot';
import Button, { ButtonLink } from '@/components/ui/Button';
import Container from '@/components/ui/Container';
import Field from '@/components/ui/Field';
import PageTitle from '@/components/ui/PageTitle';
import Select from '@/components/ui/Select';
import { ApiError, errorMessage } from '@/lib/api';
import { createPost } from '@/services/posts';
import { getMyRecipes } from '@/services/recipes';
import type { Recipe } from '@/types/recipe';

function getErrorMessage(error: unknown, fallback: string): string {
  if (error instanceof ApiError && Array.isArray(error.details)) {
    const details = (error.details as { message: string }[])
      .map((detail) => detail.message)
      .join('; ');

    return details ? `${error.message} ${details}` : error.message;
  }

  return errorMessage(error, fallback);
}

export default function NewPostPage() {
  const t = useTranslations('community.postForm');
  const tErrors = useTranslations('community.errors');
  const router = useRouter();

  const [title, setTitle] = useState('');
  const [content, setContent] = useState('');
  const [tagsInput, setTagsInput] = useState('');
  const [recipeId, setRecipeId] = useState('');
  const [myRecipes, setMyRecipes] = useState<Recipe[] | null>(null);
  const [recipesError, setRecipesError] = useState(false);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);
  // Chỉ phục vụ animation: tăng mỗi lần có lỗi để Kiến lắc đầu lại.
  const [errorKey, setErrorKey] = useState(0);

  // Danh sách công thức để chọn đính kèm: chỉ các công thức trong kho của người viết.
  useEffect(() => {
    const controller = new AbortController();
    const requestTimer = window.setTimeout(() => {
      getMyRecipes(controller.signal)
        .then((recipes) => {
          if (!controller.signal.aborted) setMyRecipes(recipes);
        })
        .catch(() => {
          if (!controller.signal.aborted) setRecipesError(true);
        });
    }, 0);

    return () => {
      window.clearTimeout(requestTimer);
      controller.abort('cleanup');
    };
  }, []);

  async function handleSubmit() {
    if (!title.trim() || !content.trim()) {
      setError(t('required'));
      setErrorKey((value) => value + 1);
      return;
    }

    setIsSubmitting(true);
    setError(null);

    try {
      const post = await createPost({
        title: title.trim(),
        content: content.trim(),
        tags: tagsInput
          .split(',')
          .map((tag) => tag.trim())
          .filter(Boolean),
        recipeId: recipeId || undefined,
      });

      // Đăng xong: pháo giấy (1 lần/phiên, tự tắt khi giảm chuyển động), không chặn chuyển trang.
      void celebrate('published');
      await router.push(`/posts/${post.id}`);
    } catch (submitError) {
      setError(getErrorMessage(submitError, tErrors('generic')));
      setErrorKey((value) => value + 1);
      setIsSubmitting(false);
    }
  }

  return (
    <>
      <PageTitle title={t('newTitle')} />

      <Container size='narrow' className='pt-10 pb-20 lg:pt-14'>
        <div className='mx-auto max-w-3xl'>
          <div className='flex items-end justify-between gap-4'>
            <div>
              <h1 className='font-heading text-h1 font-bold text-primary-deep'>{t('newTitle')}</h1>
              <p className='mt-2 text-body text-ink-muted'>
                {t('newSubtitle')}
              </p>
            </div>
            <Mascot
              size={88}
              expression='happy'
              holding={KIEN_NOTE}
              className='-mb-2 hidden h-auto w-22 shrink-0 sm:block'
            />
          </div>

          <div className='relative mt-6 flex flex-col gap-7 rounded-card bg-card px-5 pt-7 pb-8 shadow-rest sm:px-9 sm:pt-9 sm:pb-10'>
            <PostFields
              title={title}
              content={content}
              tagsInput={tagsInput}
              onTitleChange={setTitle}
              onContentChange={setContent}
              onTagsInputChange={setTagsInput}
              disabled={isSubmitting}
            />

            <Field
              label={t('recipe.label')}
              htmlFor='post-recipe'
              hint={t('recipe.hint')}
            >
              {recipesError ? (
                <p className='rounded-box bg-danger-soft px-4 py-3 text-body-sm text-danger-strong'>
                  {t('recipe.loadError')}
                </p>
              ) : myRecipes !== null && myRecipes.length === 0 ? (
                <p className='rounded-box bg-highlight-soft/70 px-4 py-3 text-body-sm text-ink-muted'>
                  {t.rich('recipe.none', {
                    link: (chunks) => (
                      <Link
                        href='/recipes/new'
                        className='rounded-control font-semibold text-rose-700 underline decoration-accent underline-offset-4 outline-none focus-visible:ring-2 focus-visible:ring-accent'
                      >
                        {chunks}
                      </Link>
                    ),
                  })}
                </p>
              ) : (
                <Select
                  id='post-recipe'
                  tone='field'
                  wrapperClassName='w-full'
                  value={recipeId}
                  onChange={(event) => setRecipeId(event.target.value)}
                  disabled={isSubmitting || myRecipes === null}
                >
                  <option value=''>
                    {myRecipes === null ? t('recipe.loading') : t('recipe.noneOption')}
                  </option>
                  {myRecipes?.map((recipe) => (
                    <option key={recipe.id} value={recipe.id}>
                      {recipe.title}
                      {recipe.isPublic ? '' : ` ${t('recipe.private')}`}
                    </option>
                  ))}
                </Select>
              )}
            </Field>

            {error && <KienFormError shakeKey={errorKey}>{error}</KienFormError>}
            <div className='flex flex-wrap items-center gap-3 border-t border-line pt-6'>
              <Button
                onClick={() => void handleSubmit()}
                disabled={isSubmitting}
                size='lg'
                className='min-w-38'
              >
                {isSubmitting ? t('publishing') : t('publish')}
              </Button>
              <ButtonLink href='/' variant='ghost' size='lg'>
                {t('cancel')}
              </ButtonLink>
            </div>
          </div>
        </div>
      </Container>
    </>
  );
}

NewPostPage.getLayout = function getLayout(page: React.ReactElement) {
  return <AppLayout>{page}</AppLayout>;
};
