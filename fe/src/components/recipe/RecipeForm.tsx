import { type ReactNode, useState } from 'react';

import { celebrate } from '@/components/mascot/celebrate';
import Mascot from '@/components/mascot/Mascot';
import FileSelect from '@/components/recipe/form/FileSelect';
import ListPanel, {
  AddRowButton,
  EmptyRows,
} from '@/components/recipe/form/ListPanel';
import RemoveButton from '@/components/recipe/form/RemoveButton';
import SortableTextList, {
  type SortableTextListItem,
} from '@/components/recipe/form/SortableTextList';
import Alert from '@/components/ui/Alert';
import Button, { ButtonLink } from '@/components/ui/Button';
import Checkbox from '@/components/ui/Checkbox';
import Field from '@/components/ui/Field';
import Input, { Textarea } from '@/components/ui/Input';
import type {
  RecipeDetail,
  RecipeFormValues,
  RecipeIngredientFormValue,
  RecipeMutationPayload,
  RecipeTagFormValue,
  RecipeToolFormValue,
} from '@/types/recipe';
import {
  buildRecipeMutationPayload,
  recipeDetailToFormValues,
} from '@/utils/recipeMutation';

type RecipeFormProps = {
  initialRecipe?: RecipeDetail;
  submitLabel: string;
  cancelHref: string;
  onSubmit: (values: RecipeMutationPayload) => Promise<void>;
};

type KeyedItem = {
  readonly key: string;
};

type IngredientDraft = Omit<RecipeIngredientFormValue, 'amount'> &
  KeyedItem & {
    amount: string;
    coverFile: File | null;
  };

type ToolDraft = Omit<RecipeToolFormValue, 'amount'> &
  KeyedItem & {
    amount: string;
    coverFile: File | null;
  };

type TagDraft = RecipeTagFormValue & KeyedItem;

type OrderedTextDraft = SortableTextListItem & {
  id?: string;
};

// Bước có thêm ảnh minh hoạ (không bắt buộc): ảnh đã lưu (coverImgUrl) hoặc tệp vừa chọn (coverFile)
type StepDraft = OrderedTextDraft & {
  coverImgUrl?: string | null;
  coverFile?: File | null;
};

const EMPTY_FORM_VALUES: RecipeFormValues = {
  title: '',
  description: null,
  portion: null,
  isPublic: false,
  coverImgUrl: null,
  recipeIngredients: [],
  recipeTools: [],
  steps: [],
  recipeNotes: [],
  recipeTags: [],
};

let clientKeySequence = 0;

function createClientKey(collection: string) {
  clientKeySequence += 1;
  return `${collection}:new:${Date.now()}:${clientKeySequence}`;
}

function persistedKey(collection: string, id: string) {
  return `${collection}:saved:${id}`;
}

function loadedKey(collection: string, id: string | undefined, index: number) {
  return id ? persistedKey(collection, id) : `${collection}:loaded:${index}`;
}

function formatAmountForInput(value: number | null | undefined) {
  return value == null ? '' : String(value);
}

function parseOptionalAmount(value: string) {
  if (value === '') return null;
  const amount = Number(value);
  return Number.isFinite(amount) ? amount : Number.NaN;
}

// Một mục của form: thẻ trắng có số thứ tự, tiêu đề, gợi ý và nội dung.
function FormSection({
  step,
  title,
  hint,
  children,
}: Readonly<{
  step: number;
  title: string;
  hint?: string;
  children: ReactNode;
}>) {
  return (
    <section className='flex flex-col gap-5 rounded-card bg-card p-5 shadow-rest sm:p-8'>
      <div className='flex items-start gap-3.5'>
        <span
          aria-hidden
          className='grid size-9 shrink-0 place-items-center rounded-full bg-highlight-soft font-heading text-lead font-semibold text-primary-deep'
        >
          {step}
        </span>
        <div className='flex min-w-0 flex-col gap-0.5 pt-0.5'>
          <h2 className='font-heading text-h4 font-semibold text-ink'>{title}</h2>
          {hint && <p className='text-body-sm text-ink-muted'>{hint}</p>}
        </div>
      </div>
      {children}
    </section>
  );
}

export default function RecipeForm({
  initialRecipe,
  submitLabel,
  cancelHref,
  onSubmit,
}: Readonly<RecipeFormProps>) {
  const initialValues = initialRecipe
    ? recipeDetailToFormValues(initialRecipe)
    : EMPTY_FORM_VALUES;
  const [title, setTitle] = useState(initialValues.title);
  const [description, setDescription] = useState(
    initialValues.description ?? '',
  );
  const [portion, setPortion] = useState(
    initialValues.portion == null ? '' : String(initialValues.portion),
  );
  const [isPublic, setIsPublic] = useState(initialValues.isPublic);
  const [coverImgUrl, setCoverImgUrl] = useState<string | null>(
    initialValues.coverImgUrl ?? null,
  );
  const [coverFile, setCoverFile] = useState<File | null>(null);
  const [ingredients, setIngredients] = useState<IngredientDraft[]>(() =>
    initialValues.recipeIngredients.map((ingredient, index) => ({
      ...ingredient,
      key: loadedKey('ingredient', ingredient.id, index),
      amount: formatAmountForInput(ingredient.amount),
      coverFile: null,
    })),
  );
  const [tools, setTools] = useState<ToolDraft[]>(() =>
    initialValues.recipeTools.map((tool, index) => ({
      ...tool,
      key: loadedKey('tool', tool.id, index),
      amount: formatAmountForInput(tool.amount),
      coverFile: null,
    })),
  );
  const [tags, setTags] = useState<TagDraft[]>(() =>
    initialValues.recipeTags.map((tag, index) => ({
      ...tag,
      key: loadedKey('tag', tag.id, index),
    })),
  );
  const [steps, setSteps] = useState<StepDraft[]>(() =>
    initialValues.steps.map((step, index) => ({
      id: step.id,
      key: loadedKey('step', step.id, index),
      text: step.description,
      coverImgUrl: step.coverImgUrl ?? null,
      coverFile: null,
    })),
  );
  const [notes, setNotes] = useState<OrderedTextDraft[]>(() =>
    initialValues.recipeNotes.map((note, index) => ({
      id: note.id,
      key: loadedKey('note', note.id, index),
      text: note.content,
    })),
  );
  const [error, setError] = useState<string | null>(null);
  const [isSubmitting, setIsSubmitting] = useState(false);
  // Chỉ để Kiến lắc đầu mỗi lần gửi bị lỗi.
  const [errorPulse, setErrorPulse] = useState(0);

  function updateIngredient(key: string, changes: Partial<IngredientDraft>) {
    setIngredients((current) =>
      current.map((ingredient) =>
        ingredient.key === key ? { ...ingredient, ...changes } : ingredient,
      ),
    );
  }

  function updateTool(key: string, changes: Partial<ToolDraft>) {
    setTools((current) =>
      current.map((tool) =>
        tool.key === key ? { ...tool, ...changes } : tool,
      ),
    );
  }

  function updateTag(key: string, name: string) {
    setTags((current) =>
      current.map((tag) => (tag.key === key ? { ...tag, name } : tag)),
    );
  }

  function validateAndBuildValues(): RecipeFormValues | null {
    const parsedPortion = portion === '' ? null : Number(portion);

    if (!title.trim()) {
      setError('Vui lòng nhập tên công thức.');
      return null;
    }

    if (
      parsedPortion !== null &&
      (!Number.isInteger(parsedPortion) || parsedPortion <= 0)
    ) {
      setError('Khẩu phần phải là một số nguyên lớn hơn 0.');
      return null;
    }

    if (tags.some((tag) => !tag.name.trim())) {
      setError('Mỗi nhãn cần có tên. Hãy nhập tên hoặc xóa hàng trống.');
      return null;
    }

    const normalizedTagNames = tags.map((tag) => tag.name.trim());
    if (new Set(normalizedTagNames).size !== normalizedTagNames.length) {
      setError('Các nhãn trong công thức không được trùng nhau.');
      return null;
    }

    if (ingredients.some((ingredient) => !ingredient.name.trim())) {
      setError('Mỗi nguyên liệu cần có tên. Hãy nhập tên hoặc xóa hàng trống.');
      return null;
    }

    if (tools.some((tool) => !tool.name.trim())) {
      setError('Mỗi dụng cụ cần có tên. Hãy nhập tên hoặc xóa hàng trống.');
      return null;
    }

    const ingredientAmounts = ingredients.map((ingredient) =>
      parseOptionalAmount(ingredient.amount),
    );
    const toolAmounts = tools.map((tool) => parseOptionalAmount(tool.amount));

    if (
      ingredientAmounts.some(
        (amount) => Number.isNaN(amount) || (amount !== null && amount < 0),
      )
    ) {
      setError('Số lượng nguyên liệu phải là số lớn hơn hoặc bằng 0.');
      return null;
    }

    if (
      toolAmounts.some(
        (amount) => Number.isNaN(amount) || (amount !== null && amount < 0),
      )
    ) {
      setError('Số lượng dụng cụ phải là số lớn hơn hoặc bằng 0.');
      return null;
    }

    if (steps.some((step) => !step.text.trim())) {
      setError('Mỗi bước thực hiện cần có nội dung.');
      return null;
    }

    if (notes.some((note) => !note.text.trim())) {
      setError('Mỗi ghi chú cần có nội dung.');
      return null;
    }

    return {
      title,
      description,
      portion: parsedPortion,
      isPublic,
      coverImgUrl,
      ...(coverFile ? { coverFile } : {}),
      recipeIngredients: ingredients.map((ingredient, index) => ({
        id: ingredient.id,
        name: ingredient.name,
        amount: ingredientAmounts[index],
        unit: ingredient.unit ?? null,
        ...(ingredient.coverFile
          ? { coverFile: ingredient.coverFile }
          : { coverImgUrl: ingredient.coverImgUrl ?? null }),
      })),
      recipeTools: tools.map((tool, index) => ({
        id: tool.id,
        name: tool.name,
        amount: toolAmounts[index],
        ...(tool.coverFile
          ? { coverFile: tool.coverFile }
          : { coverImgUrl: tool.coverImgUrl ?? null }),
      })),
      steps: steps.map((step) => ({
        id: step.id,
        description: step.text,
        ...(step.coverFile
          ? { coverFile: step.coverFile }
          : { coverImgUrl: step.coverImgUrl ?? null }),
      })),
      recipeNotes: notes.map((note) => ({
        id: note.id,
        content: note.text,
      })),
      recipeTags: tags.map((tag) => ({ id: tag.id, name: tag.name })),
    };
  }

  async function handleSubmit(event: React.SubmitEvent<HTMLFormElement>) {
    event.preventDefault();

    if (isSubmitting) return;

    const values = validateAndBuildValues();

    if (!values) {
      setErrorPulse((current) => current + 1);
      return;
    }

    setError(null);
    setIsSubmitting(true);

    try {
      await onSubmit(buildRecipeMutationPayload(values, initialRecipe));
      // Đăng công thức mới thành công: pháo giấy (không chặn điều hướng, tối đa 1 lần mỗi phiên).
      if (!initialRecipe) void celebrate('published');
    } catch (submitError) {
      setError(
        submitError instanceof Error
          ? submitError.message
          : 'Không thể lưu công thức. Vui lòng thử lại.',
      );
      setErrorPulse((current) => current + 1);
      setIsSubmitting(false);
    }
  }

  return (
    <form onSubmit={handleSubmit} className='flex flex-col gap-6'>
      <FormSection step={1} title='Thông tin chung' hint='Tên món, lời giới thiệu, ảnh bìa và khẩu phần'>
        <div className='grid gap-7 lg:grid-cols-[minmax(0,1fr)_18rem] lg:gap-8'>
          <div className='flex min-w-0 flex-col gap-6'>
            <Field label='Tên công thức' htmlFor='recipe-title' required>
              <Input
                id='recipe-title'
                size='lg'
                value={title}
                onChange={(event) => setTitle(event.target.value)}
                required
                maxLength={255}
                disabled={isSubmitting}
                placeholder='Ví dụ: Bánh cookie chocolate'
              />
            </Field>
            <Field label='Giới thiệu ngắn' htmlFor='recipe-description'>
              <Textarea
                id='recipe-description'
                rows={4}
                value={description}
                onChange={(event) => setDescription(event.target.value)}
                disabled={isSubmitting}
                placeholder='Giới thiệu đôi nét về công thức của bạn!'
              />
            </Field>
            <div className='flex flex-col gap-4 rounded-box bg-highlight-soft/50 px-4 py-4 sm:flex-row sm:items-center sm:justify-between sm:px-5'>
              <Field label='Khẩu phần' htmlFor='recipe-portion' inline>
                <div className='w-40'>
                  <Input
                    id='recipe-portion'
                    type='number'
                    min='1'
                    step='1'
                    tone='accent'
                    size='sm'
                    value={portion}
                    onChange={(event) => setPortion(event.target.value)}
                    disabled={isSubmitting}
                    placeholder='Số người ăn'
                  />
                </div>
              </Field>
              <Checkbox
                label='Công khai công thức này'
                labelClassName='text-body font-medium text-ink'
                checked={isPublic}
                onChange={(event) => setIsPublic(event.target.checked)}
                disabled={isSubmitting}
              />
            </div>
          </div>
          <Field label='Ảnh bìa' htmlFor='recipe-cover-image'>
            <FileSelect
              id='recipe-cover-image'
              name='coverImage'
              value={coverFile}
              previewUrl={coverImgUrl}
              onChange={setCoverFile}
              onRemoveExisting={() => setCoverImgUrl(null)}
              disabled={isSubmitting}
              className='mx-auto w-full max-w-md'
            />
          </Field>
        </div>
      </FormSection>

      <FormSection
        step={2}
        title='Nhãn'
        hint='Thêm các nhãn để dễ phân loại và tìm kiếm công thức'
      >
        <fieldset disabled={isSubmitting} className='min-w-0'>
          <legend className='sr-only'>Danh sách nhãn</legend>
          <ListPanel>
            {tags.length === 0 ? (
              <EmptyRows>Chưa có nhãn nào.</EmptyRows>
            ) : (
              <ul className='flex flex-col gap-4'>
                {tags.map((tag, index) => (
                  <li key={tag.key} className='flex items-center gap-3'>
                    <Input
                      id={`recipe-tag-${tag.key}`}
                      aria-label={`Nhãn ${index + 1}`}
                      tone='accent'
                      size='sm'
                      value={tag.name}
                      onChange={(event) =>
                        updateTag(tag.key, event.target.value)
                      }
                      required
                      placeholder='Ví dụ: Món chay'
                    />
                    <RemoveButton
                      label={`Xóa nhãn ${index + 1}`}
                      onClick={() =>
                        setTags((current) =>
                          current.filter((item) => item.key !== tag.key),
                        )
                      }
                    />
                  </li>
                ))}
              </ul>
            )}
            <AddRowButton
              label='Thêm nhãn'
              onClick={() =>
                setTags((current) => [
                  ...current,
                  { key: createClientKey('tag'), name: '' },
                ])
              }
            />
          </ListPanel>
        </fieldset>
      </FormSection>

      <FormSection
        step={3}
        title='Nguyên liệu'
        hint='Tên, số lượng và đơn vị của từng nguyên liệu'
      >
        <fieldset disabled={isSubmitting} className='min-w-0'>
          <legend className='sr-only'>Danh sách nguyên liệu</legend>
          <ListPanel>
            {ingredients.length === 0 ? (
              <EmptyRows>Chưa có nguyên liệu nào.</EmptyRows>
            ) : (
              <ul className='flex flex-col gap-4'>
                {ingredients.map((ingredient, index) => (
                  <li
                    key={ingredient.key}
                    className='grid grid-cols-[auto_minmax(0,1fr)_minmax(0,1fr)_auto] items-center gap-3 sm:grid-cols-[auto_minmax(0,1fr)_7rem_8rem_auto]'
                  >
                    <FileSelect
                      id={`ingredient-image-${ingredient.key}`}
                      name={`ingredient-image-${index}`}
                      variant='compact'
                      label={`Chọn ảnh nguyên liệu ${index + 1}`}
                      value={ingredient.coverFile}
                      previewUrl={ingredient.coverImgUrl ?? null}
                      onChange={(file) =>
                        updateIngredient(ingredient.key, { coverFile: file })
                      }
                      onRemoveExisting={() =>
                        updateIngredient(ingredient.key, {
                          coverImgUrl: null,
                        })
                      }
                      disabled={isSubmitting}
                    />
                    <Input
                      id={`ingredient-name-${ingredient.key}`}
                      aria-label={`Tên nguyên liệu ${index + 1}`}
                      tone='accent'
                      size='sm'
                      value={ingredient.name}
                      onChange={(event) =>
                        updateIngredient(ingredient.key, {
                          name: event.target.value,
                        })
                      }
                      required
                      placeholder='Tên nguyên liệu'
                      className='max-sm:col-span-3'
                    />
                    <Input
                      id={`ingredient-amount-${ingredient.key}`}
                      aria-label={`Số lượng nguyên liệu ${index + 1}`}
                      type='number'
                      min='0'
                      step='0.001'
                      tone='accent'
                      size='sm'
                      value={ingredient.amount}
                      onChange={(event) =>
                        updateIngredient(ingredient.key, {
                          amount: event.target.value,
                        })
                      }
                      placeholder='Số lượng'
                    />
                    <Input
                      id={`ingredient-unit-${ingredient.key}`}
                      aria-label={`Đơn vị nguyên liệu ${index + 1}`}
                      tone='accent'
                      size='sm'
                      value={ingredient.unit ?? ''}
                      onChange={(event) =>
                        updateIngredient(ingredient.key, {
                          unit: event.target.value,
                        })
                      }
                      placeholder='g, ml…'
                    />
                    <RemoveButton
                      label={`Xóa nguyên liệu ${index + 1}`}
                      onClick={() =>
                        setIngredients((current) =>
                          current.filter(
                            (item) => item.key !== ingredient.key,
                          ),
                        )
                      }
                    />
                  </li>
                ))}
              </ul>
            )}
            <AddRowButton
              label='Thêm nguyên liệu'
              onClick={() =>
                setIngredients((current) => [
                  ...current,
                  {
                    key: createClientKey('ingredient'),
                    name: '',
                    amount: '',
                    unit: null,
                    coverImgUrl: null,
                    coverFile: null,
                  },
                ])
              }
            />
          </ListPanel>
        </fieldset>
      </FormSection>

      <FormSection
        step={4}
        title='Dụng cụ'
        hint='Các dụng cụ và số lượng cần chuẩn bị'
      >
        <fieldset disabled={isSubmitting} className='min-w-0'>
          <legend className='sr-only'>Danh sách dụng cụ</legend>
          <ListPanel>
            {tools.length === 0 ? (
              <EmptyRows>Chưa có dụng cụ nào.</EmptyRows>
            ) : (
              <ul className='flex flex-col gap-4'>
                {tools.map((tool, index) => (
                  <li
                    key={tool.key}
                    className='grid grid-cols-[auto_minmax(0,1fr)_7rem_auto] items-center gap-3'
                  >
                    <FileSelect
                      id={`tool-image-${tool.key}`}
                      name={`tool-image-${index}`}
                      variant='compact'
                      label={`Chọn ảnh dụng cụ ${index + 1}`}
                      value={tool.coverFile}
                      previewUrl={tool.coverImgUrl ?? null}
                      onChange={(file) =>
                        updateTool(tool.key, { coverFile: file })
                      }
                      onRemoveExisting={() =>
                        updateTool(tool.key, { coverImgUrl: null })
                      }
                      disabled={isSubmitting}
                    />
                    <Input
                      id={`tool-name-${tool.key}`}
                      aria-label={`Tên dụng cụ ${index + 1}`}
                      tone='accent'
                      size='sm'
                      value={tool.name}
                      onChange={(event) =>
                        updateTool(tool.key, { name: event.target.value })
                      }
                      required
                      placeholder='Tên dụng cụ'
                    />
                    <Input
                      id={`tool-amount-${tool.key}`}
                      aria-label={`Số lượng dụng cụ ${index + 1}`}
                      type='number'
                      min='0'
                      step='0.001'
                      tone='accent'
                      size='sm'
                      value={tool.amount}
                      onChange={(event) =>
                        updateTool(tool.key, { amount: event.target.value })
                      }
                      placeholder='Số lượng'
                    />
                    <RemoveButton
                      label={`Xóa dụng cụ ${index + 1}`}
                      onClick={() =>
                        setTools((current) =>
                          current.filter((item) => item.key !== tool.key),
                        )
                      }
                    />
                  </li>
                ))}
              </ul>
            )}
            <AddRowButton
              label='Thêm dụng cụ'
              onClick={() =>
                setTools((current) => [
                  ...current,
                  {
                    key: createClientKey('tool'),
                    name: '',
                    amount: '',
                    coverImgUrl: null,
                    coverFile: null,
                  },
                ])
              }
            />
          </ListPanel>
        </fieldset>
      </FormSection>

      <FormSection step={5} title='Các bước' hint='Hướng dẫn từng bước thực hiện'>
        <SortableTextList
          label='Thứ tự các bước'
          itemLabel='Bước'
          items={steps}
          createItem={(): StepDraft => ({
            key: createClientKey('step'),
            text: '',
            coverImgUrl: null,
            coverFile: null,
          })}
          onChange={setSteps}
          renderExtra={(step, index) => (
            <div className='mt-2 flex flex-col gap-1.5'>
              <span className='text-body-sm text-ink-muted'>
                Ảnh minh hoạ bước {index + 1} (không bắt buộc)
              </span>
              {/* Khung chọn ảnh vừa một cột hẹp, không cần to bằng cả dòng */}
              <div className='max-w-64 mx-auto'>
                <FileSelect
                  value={step.coverFile ?? null}
                  previewUrl={step.coverImgUrl ?? null}
                  label='Thêm ảnh cho bước'
                  hint='JPG, PNG, WEBP'
                  disabled={isSubmitting}
                  onChange={(file) =>
                    setSteps((current) =>
                      current.map((item) =>
                        item.key === step.key
                          ? { ...item, coverFile: file }
                          : item,
                      ),
                    )
                  }
                  onRemoveExisting={() =>
                    setSteps((current) =>
                      current.map((item) =>
                        item.key === step.key
                          ? { ...item, coverImgUrl: null }
                          : item,
                      ),
                    )
                  }
                />
              </div>
            </div>
          )}
          addLabel='Thêm bước'
          emptyMessage='Chưa có bước thực hiện nào.'
          placeholder='Hướng dẫn rõ ràng cho người đọc'
          required
          disabled={isSubmitting}
        />
      </FormSection>

      <FormSection step={6} title='Ghi chú' hint='Mẹo nhỏ giúp người đọc nấu dễ hơn'>
        <SortableTextList
          label='Thứ tự ghi chú'
          itemLabel='Ghi chú'
          items={notes}
          createItem={() => ({
            key: createClientKey('note'),
            text: '',
          })}
          onChange={setNotes}
          addLabel='Thêm ghi chú'
          emptyMessage='Chưa có ghi chú nào.'
          placeholder='Ví dụ: Có thể thay bơ bằng dầu dừa'
          rows={2}
          required
          disabled={isSubmitting}
        />
      </FormSection>

      <div data-sticky-bar='' className='sticky bottom-3 z-10 flex flex-col gap-4 rounded-card bg-card p-4 shadow-lift sm:p-5'>
        {error && (
          <div className='flex items-center gap-2 sm:gap-3'>
            {/* Kiến lo lắng chỉ vào thông báo lỗi, lắc đầu mỗi lần gửi lỗi */}
            <Mascot
              pose='point'
              expression='worried'
              reaction={errorPulse ? 'shake' : 'none'}
              reactionKey={errorPulse}
              size={64}
              className='h-auto w-12 shrink-0 sm:w-16'
            />
            <Alert tone='danger' className='min-w-0 flex-1'>{error}</Alert>
          </div>
        )}

        <div className='flex flex-wrap items-center gap-3'>
          <Button type='submit' disabled={isSubmitting} className='min-w-38'>
            {isSubmitting ? 'Đang lưu...' : submitLabel}
          </Button>
          <ButtonLink
            href={cancelHref}
            variant='outline'
            aria-disabled={isSubmitting}
            tabIndex={isSubmitting ? -1 : undefined}
            className={
              isSubmitting ? 'pointer-events-none opacity-50' : undefined
            }
          >
            Hủy
          </ButtonLink>
        </div>
      </div>
    </form>
  );
}
