import type { ReactNode } from 'react';
import { useState } from 'react';
import Link from 'next/link';

import Callout from '@/components/ui/Callout';
import Chip from '@/components/ui/Chip';
import Icon, { type IconName } from '@/components/ui/Icon';
import ImagePlaceholder from '@/components/ui/ImagePlaceholder';
import RatingStars from '@/components/ui/RatingStars';
import type { RecipeDetail, RecipeRatingSummary } from '@/types/recipe';
import { formatDate } from '@/utils/format';

import PrepChecklist from './PrepChecklist';
import RecipeRatings from './RecipeRatings';
import RecipeShoppingList from './RecipeShoppingList';
import RecipeSteps from './RecipeSteps';

function formatAmount(amount: number | string | null | undefined) {
  if (amount == null || amount === '') return '';
  const value = Number(amount);
  return Number.isFinite(value) ? value.toLocaleString('vi-VN') : String(amount);
}

type Fact = { label: string; value: string; icon: IconName };

// Dải thông tin nhanh: chỉ những gì công thức thật sự có (khẩu phần, số nguyên liệu, dụng cụ, bước)
// và điểm đánh giá khi phần đánh giá đã tải xong.
function RecipeFacts({ recipe, summary }: { recipe: RecipeDetail; summary: RecipeRatingSummary | null }) {
  const facts: Fact[] = [
    { label: 'Khẩu phần', value: recipe.portion != null ? `${recipe.portion} người` : '—', icon: 'users' },
    { label: 'Nguyên liệu', value: String(recipe.recipeIngredients.length), icon: 'wheat' },
    { label: 'Dụng cụ', value: String(recipe.recipeTools.length), icon: 'utensils' },
    { label: 'Các bước', value: String(recipe.steps.length), icon: 'cooking-pot' },
  ];
  if (summary) {
    facts.push({
      label: 'Đánh giá',
      value: summary.count ? `${summary.average}/5` : 'Chưa có',
      icon: 'star',
    });
  }

  return (
    <dl className='grid grid-cols-2 gap-px overflow-hidden rounded-card bg-line shadow-rest sm:grid-flow-col sm:auto-cols-fr sm:grid-cols-none'>
      {facts.map((fact) => (
        <div key={fact.label} className='flex items-center gap-3 bg-card px-4 py-4 sm:flex-col sm:gap-1.5 sm:px-3 sm:py-5 sm:text-center'>
          <span className='grid size-10 shrink-0 place-items-center rounded-full bg-highlight-soft text-primary'>
            <Icon name={fact.icon} className='size-5' />
          </span>
          <div className='flex min-w-0 flex-col sm:items-center'>
            <dt className='order-2 text-caption text-ink-muted'>{fact.label}</dt>
            <dd className='order-1 text-lead font-semibold text-ink'>{fact.value}</dd>
          </div>
        </div>
      ))}
    </dl>
  );
}

type RecipeDetailViewProps = Readonly<{
  recipe: RecipeDetail;
  // Nút thao tác của chủ công thức (Sửa / Xoá), đặt dưới ảnh.
  actions?: ReactNode;
}>;

export default function RecipeDetailView({ recipe, actions }: RecipeDetailViewProps) {
  // Tóm tắt điểm do phần đánh giá (bên dưới) tải về, chỉ để hiện sao cạnh tiêu đề và trong dải thông tin.
  const [summary, setSummary] = useState<RecipeRatingSummary | null>(null);
  const postedAt = formatDate(recipe.createdAt);
  const ingredients = recipe.recipeIngredients.map((ingredient) => {
    const quantity = [formatAmount(ingredient.amount), ingredient.unit].filter(Boolean).join(' ');
    return {
      label: quantity ? `${quantity} ${ingredient.name}` : ingredient.name,
      imageUrl: ingredient.coverImgUrl ?? null,
    };
  });
  const tools = recipe.recipeTools.map((tool) => ({
    label: tool.amount != null ? `${formatAmount(tool.amount)} ${tool.name}` : tool.name,
    imageUrl: tool.coverImgUrl ?? null,
  }));
  const shownSummary = recipe.isPublic === true ? summary : null;

  return (
    <article>
      <header className='mt-4 max-w-3xl'>
        <h1 className='font-heading text-display font-semibold wrap-break-word text-primary-deep'>{recipe.title}</h1>
        {shownSummary && shownSummary.count > 0 && (
          <RatingStars
            value={shownSummary.average}
            count={shownSummary.count}
            size='md'
            valuePosition='end'
            className='mt-3'
          />
        )}
        <p className='mt-3 flex flex-wrap items-center gap-x-4 gap-y-2 text-caption text-ink-muted'>
          {recipe.userId && (
            <Link
              href={`/users/${recipe.userId}`}
              className='inline-flex items-center gap-1.5 rounded-full font-medium text-ink underline decoration-accent decoration-2 underline-offset-4 outline-none hover:text-primary-deep focus-visible:ring-2 focus-visible:ring-accent'
            >
              <Icon name='user' className='size-4' />
              Xem hồ sơ tác giả
            </Link>
          )}
          {postedAt && (
            <time dateTime={recipe.createdAt} className='inline-flex items-center gap-1.5'>
              <Icon name='calendar' className='size-4' />
              Đăng ngày {postedAt}
            </time>
          )}
          {recipe.isPublic === false && (
            <span className='inline-flex items-center gap-1.5 rounded-full bg-highlight px-2.5 py-0.5 text-meta font-medium text-ink'>
              <Icon name='eye-off' className='size-3.5' />
              Riêng tư
            </span>
          )}
        </p>
      </header>

      {recipe.coverImgUrl ? (
        // eslint-disable-next-line @next/next/no-img-element
        <img
          src={recipe.coverImgUrl}
          alt={`Ảnh món ${recipe.title}`}
          className='mt-7 aspect-4/3 w-full rounded-card object-cover shadow-rest sm:aspect-1420/730'
        />
      ) : (
        <ImagePlaceholder
          iconSize='lg'
          label={`Ảnh món ${recipe.title}`}
          className='mt-7 aspect-4/3 w-full rounded-card sm:aspect-1420/730'
        />
      )}
      {actions && <div className='mt-5 flex flex-wrap items-center justify-end gap-3'>{actions}</div>}

      <div className='mt-8'>
        <RecipeFacts recipe={recipe} summary={shownSummary} />
      </div>

      <section className='mt-12 max-w-3xl'>
        <h2 className='font-heading text-h2 font-semibold text-ink'>Tổng quan</h2>
        <p className='mt-3 text-body wrap-break-word whitespace-pre-wrap text-ink-muted'>
          {recipe.description?.trim() || 'Công thức chưa có mô tả.'}
        </p>
      </section>

      {recipe.recipeTags.length > 0 && (
        <section className='mt-8'>
          <h2 className='font-heading text-h4 font-semibold text-ink'>Nhãn</h2>
          <ul className='mt-3 flex flex-wrap gap-2.5'>
            {recipe.recipeTags.map((tag) => (
              <li key={tag.id}>
                <Chip href={{ pathname: '/recipes/search', query: { q: tag.name } }}>{tag.name}</Chip>
              </li>
            ))}
          </ul>
        </section>
      )}

      <section
        aria-labelledby='recipe-guide-title'
        className='mt-12 flex flex-col gap-8'
      >
        {/* Tiêu đề khu hướng dẫn giữ cho trình đọc màn hình; mắt người đã thấy tên món ở h1. */}
        <h2 id='recipe-guide-title' className='sr-only'>
          {recipe.title}
        </h2>
        {/* Chuẩn bị nằm ngang phía trên để "Cách thực hiện" được trải hết bề rộng trang. */}
        <PrepChecklist ingredients={ingredients} tools={tools} />
        <RecipeSteps key={`steps-${recipe.id}`} steps={recipe.steps} />
      </section>

      {recipe.recipeNotes.length > 0 && (
        <Callout title='Ghi chú:' className='mt-12'>
          <ul className='flex flex-col gap-3'>
            {recipe.recipeNotes.map((note) => (
              <li key={note.id} className='flex gap-3 wrap-break-word whitespace-pre-wrap'>
                <span aria-hidden className='mt-2.5 size-1.5 shrink-0 rounded-full bg-primary' />
                <span className='min-w-0'>{note.content}</span>
              </li>
            ))}
          </ul>
        </Callout>
      )}
      <RecipeShoppingList key={`shop-${recipe.id}`} recipeId={recipe.id} />
      {recipe.isPublic === true && (
        <RecipeRatings key={`ratings-${recipe.id}`} recipeId={recipe.id} ownerId={recipe.userId} onSummaryChange={setSummary} />
      )}
    </article>
  );
}
