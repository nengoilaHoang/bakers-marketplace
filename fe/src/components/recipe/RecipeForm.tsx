import { useTranslations } from 'next-intl';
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
import { isVideoFile, MAX_VIDEO_BYTES, MEDIA_ACCEPT } from '@/utils/media';
import { blockNonNumericKeys } from '@/utils/numericInput';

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
  const t = useTranslations('community.recipeForm');
  const tCommon = useTranslations('common');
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
      setError(t('errors.title'));
      return null;
    }

    if (
      parsedPortion !== null &&
      (!Number.isInteger(parsedPortion) || parsedPortion <= 0)
    ) {
      setError(t('errors.portion'));
      return null;
    }

    if (tags.some((tag) => !tag.name.trim())) {
      setError(t('errors.tagName'));
      return null;
    }

    const normalizedTagNames = tags.map((tag) => tag.name.trim());
    if (new Set(normalizedTagNames).size !== normalizedTagNames.length) {
      setError(t('errors.tagDuplicate'));
      return null;
    }

    if (ingredients.some((ingredient) => !ingredient.name.trim())) {
      setError(t('errors.ingredientName'));
      return null;
    }

    if (tools.some((tool) => !tool.name.trim())) {
      setError(t('errors.toolName'));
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
      setError(t('errors.ingredientAmount'));
      return null;
    }

    if (
      toolAmounts.some(
        (amount) => Number.isNaN(amount) || (amount !== null && amount < 0),
      )
    ) {
      setError(t('errors.toolAmount'));
      return null;
    }

    if (steps.some((step) => !step.text.trim())) {
      setError(t('errors.step'));
      return null;
    }

    if (notes.some((note) => !note.text.trim())) {
      setError(t('errors.note'));
      return null;
    }

    // Video bìa / video từng bước: chặn sớm tệp quá lớn thay vì chờ tải lên rồi mới báo lỗi
    const tooLarge = [coverFile, ...steps.map((step) => step.coverFile)].some(
      (file) => file && isVideoFile(file) && file.size > MAX_VIDEO_BYTES,
    );
    if (tooLarge) {
      setError(t('errors.videoTooLarge'));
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
          : t('errors.save'),
      );
      setErrorPulse((current) => current + 1);
      setIsSubmitting(false);
    }
  }

  return (
    <form onSubmit={handleSubmit} className='flex flex-col gap-6'>
      <FormSection step={1} title={t('general.title')} hint={t('general.hint')}>
        <div className='grid gap-7 lg:grid-cols-[minmax(0,1fr)_18rem] lg:gap-8'>
          <div className='flex min-w-0 flex-col gap-6'>
            <Field label={t('general.name')} htmlFor='recipe-title' required>
              <Input
                id='recipe-title'
                size='lg'
                value={title}
                onChange={(event) => setTitle(event.target.value)}
                required
                maxLength={255}
                disabled={isSubmitting}
                placeholder={t('general.namePlaceholder')}
              />
            </Field>
            <Field label={t('general.description')} htmlFor='recipe-description'>
              <Textarea
                id='recipe-description'
                rows={4}
                value={description}
                onChange={(event) => setDescription(event.target.value)}
                disabled={isSubmitting}
                placeholder={t('general.descriptionPlaceholder')}
              />
            </Field>
            <div className='flex flex-col gap-4 rounded-box bg-highlight-soft/50 px-4 py-4 sm:flex-row sm:items-center sm:justify-between sm:px-5'>
              <Field label={t('general.portion')} htmlFor='recipe-portion' inline>
                <div className='w-40'>
                  <Input
                    id='recipe-portion'
                    type='number'
                    min='1'
                    step='1'
                    onKeyDown={blockNonNumericKeys}
                    tone='accent'
                    size='sm'
                    value={portion}
                    onChange={(event) => setPortion(event.target.value)}
                    disabled={isSubmitting}
                    placeholder={t('general.portionPlaceholder')}
                  />
                </div>
              </Field>
              <Checkbox
                label={t('general.public')}
                labelClassName='text-body font-medium text-ink'
                checked={isPublic}
                onChange={(event) => setIsPublic(event.target.checked)}
                disabled={isSubmitting}
              />
            </div>
          </div>
          <Field label={t('general.cover')} htmlFor='recipe-cover-image'>
            <FileSelect
              id='recipe-cover-image'
              name='coverImage'
              value={coverFile}
              previewUrl={coverImgUrl}
              accept={MEDIA_ACCEPT}
              label={t('general.coverUpload')}
              hint={t('general.coverHint')}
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
        title={t('tags.title')}
        hint={t('tags.hint')}
      >
        <fieldset disabled={isSubmitting} className='min-w-0'>
          <legend className='sr-only'>{t('tags.legend')}</legend>
          <ListPanel>
            {tags.length === 0 ? (
              <EmptyRows>{t('tags.empty')}</EmptyRows>
            ) : (
              <ul className='flex flex-col gap-4'>
                {tags.map((tag, index) => (
                  <li key={tag.key} className='flex items-center gap-3'>
                    <Input
                      id={`recipe-tag-${tag.key}`}
                      aria-label={t('tags.item', { number: index + 1 })}
                      tone='accent'
                      size='sm'
                      value={tag.name}
                      onChange={(event) =>
                        updateTag(tag.key, event.target.value)
                      }
                      required
                      placeholder={t('tags.placeholder')}
                    />
                    <RemoveButton
                      label={t('tags.remove', { number: index + 1 })}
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
              label={t('tags.add')}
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
        title={t('ingredients.title')}
        hint={t('ingredients.hint')}
      >
        <fieldset disabled={isSubmitting} className='min-w-0'>
          <legend className='sr-only'>{t('ingredients.legend')}</legend>
          <ListPanel>
            {ingredients.length === 0 ? (
              <EmptyRows>{t('ingredients.empty')}</EmptyRows>
            ) : (
              <ul className='flex flex-col gap-4'>
                {ingredients.map((ingredient, index) => (
                  <li
                    key={ingredient.key}
                    className='grid grid-cols-[auto_6rem_minmax(0,1fr)_auto] items-center gap-2 sm:grid-cols-[auto_minmax(0,1fr)_7rem_8rem_auto] sm:gap-3'
                  >
                    <FileSelect
                      id={`ingredient-image-${ingredient.key}`}
                      name={`ingredient-image-${index}`}
                      variant='compact'
                      label={t('ingredients.image', { number: index + 1 })}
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
                      aria-label={t('ingredients.name', { number: index + 1 })}
                      tone='accent'
                      size='sm'
                      value={ingredient.name}
                      onChange={(event) =>
                        updateIngredient(ingredient.key, {
                          name: event.target.value,
                        })
                      }
                      required
                      placeholder={t('ingredients.namePlaceholder')}
                      className='max-sm:col-span-2'
                    />
                    <Input
                      id={`ingredient-amount-${ingredient.key}`}
                      aria-label={t('ingredients.amount', { number: index + 1 })}
                      type='number'
                      min='0'
                      step='0.001'
                      onKeyDown={(event) => blockNonNumericKeys(event, { decimal: true })}
                      tone='accent'
                      size='sm'
                      value={ingredient.amount}
                      onChange={(event) =>
                        updateIngredient(ingredient.key, {
                          amount: event.target.value,
                        })
                      }
                      placeholder={t('ingredients.amountPlaceholder')}
                      className='max-sm:col-start-2'
                    />
                    <Input
                      id={`ingredient-unit-${ingredient.key}`}
                      aria-label={t('ingredients.unit', { number: index + 1 })}
                      tone='accent'
                      size='sm'
                      value={ingredient.unit ?? ''}
                      onChange={(event) =>
                        updateIngredient(ingredient.key, {
                          unit: event.target.value,
                        })
                      }
                      placeholder={t('ingredients.unitPlaceholder')}
                      className='max-sm:col-span-2'
                    />
                    {/* Điện thoại: nút xoá lên cùng hàng với ảnh + tên, hàng dưới là số lượng + đơn vị */}
                    <div className='max-sm:col-start-4 max-sm:row-start-1'>
                      <RemoveButton
                        label={t('ingredients.remove', { number: index + 1 })}
                        onClick={() =>
                          setIngredients((current) =>
                            current.filter(
                              (item) => item.key !== ingredient.key,
                            ),
                          )
                        }
                      />
                    </div>
                  </li>
                ))}
              </ul>
            )}
            <AddRowButton
              label={t('ingredients.add')}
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
        title={t('tools.title')}
        hint={t('tools.hint')}
      >
        <fieldset disabled={isSubmitting} className='min-w-0'>
          <legend className='sr-only'>{t('tools.legend')}</legend>
          <ListPanel>
            {tools.length === 0 ? (
              <EmptyRows>{t('tools.empty')}</EmptyRows>
            ) : (
              <ul className='flex flex-col gap-4'>
                {tools.map((tool, index) => (
                  <li
                    key={tool.key}
                    className='grid grid-cols-[auto_minmax(0,1fr)_auto] items-center gap-2 sm:grid-cols-[auto_minmax(0,1fr)_7rem_auto] sm:gap-3'
                  >
                    <FileSelect
                      id={`tool-image-${tool.key}`}
                      name={`tool-image-${index}`}
                      variant='compact'
                      label={t('tools.image', { number: index + 1 })}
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
                      aria-label={t('tools.name', { number: index + 1 })}
                      tone='accent'
                      size='sm'
                      value={tool.name}
                      onChange={(event) =>
                        updateTool(tool.key, { name: event.target.value })
                      }
                      required
                      placeholder={t('tools.namePlaceholder')}
                    />
                    {/* Điện thoại: tên dụng cụ được cả dòng (cùng hàng ảnh + nút xoá), số lượng xuống dưới. */}
                    <div className='max-sm:col-start-2 max-sm:w-28'>
                      <Input
                        id={`tool-amount-${tool.key}`}
                        aria-label={t('tools.amount', { number: index + 1 })}
                        type='number'
                        min='0'
                        step='0.001'
                        onKeyDown={(event) => blockNonNumericKeys(event, { decimal: true })}
                        tone='accent'
                        size='sm'
                        value={tool.amount}
                        onChange={(event) =>
                          updateTool(tool.key, { amount: event.target.value })
                        }
                        placeholder={t('ingredients.amountPlaceholder')}
                      />
                    </div>
                    <div className='max-sm:col-start-3 max-sm:row-start-1'>
                      <RemoveButton
                        label={t('tools.remove', { number: index + 1 })}
                        onClick={() =>
                          setTools((current) =>
                            current.filter((item) => item.key !== tool.key),
                          )
                        }
                      />
                    </div>
                  </li>
                ))}
              </ul>
            )}
            <AddRowButton
              label={t('tools.add')}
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

      <FormSection step={5} title={t('steps.title')} hint={t('steps.hint')}>
        <SortableTextList
          label={t('steps.order')}
          itemLabel={t('steps.item')}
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
                {t('steps.image', { number: index + 1 })}
              </span>
              {/* Khung chọn ảnh vừa một cột hẹp, không cần to bằng cả dòng */}
              <div className='max-w-64 mx-auto'>
                <FileSelect
                  value={step.coverFile ?? null}
                  previewUrl={step.coverImgUrl ?? null}
                  accept={MEDIA_ACCEPT}
                  label={t('steps.addImage')}
                  hint={t('steps.mediaHint')}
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
          addLabel={t('steps.add')}
          emptyMessage={t('steps.empty')}
          placeholder={t('steps.placeholder')}
          required
          disabled={isSubmitting}
        />
      </FormSection>

      <FormSection step={6} title={t('notes.title')} hint={t('notes.hint')}>
        <SortableTextList
          label={t('notes.order')}
          itemLabel={t('notes.item')}
          items={notes}
          createItem={() => ({
            key: createClientKey('note'),
            text: '',
          })}
          onChange={setNotes}
          addLabel={t('notes.add')}
          emptyMessage={t('notes.empty')}
          placeholder={t('notes.placeholder')}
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
            {isSubmitting ? tCommon('states.saving') : submitLabel}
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
            {t('cancel')}
          </ButtonLink>
        </div>
      </div>
    </form>
  );
}
