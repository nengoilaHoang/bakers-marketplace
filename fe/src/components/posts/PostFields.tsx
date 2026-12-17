import { useTranslations } from 'next-intl';

import Field from '@/components/ui/Field';
import Input, { Textarea } from '@/components/ui/Input';

type PostFieldsProps = Readonly<{
  title: string;
  content: string;
  tagsInput: string;
  onTitleChange: (value: string) => void;
  onContentChange: (value: string) => void;
  onTagsInputChange: (value: string) => void;
  disabled?: boolean;
}>;

// Các ô nhập chung của form tạo / sửa bài viết.
export default function PostFields({
  title,
  content,
  tagsInput,
  onTitleChange,
  onContentChange,
  onTagsInputChange,
  disabled,
}: PostFieldsProps) {
  const t = useTranslations('community.postFields');
  return (
    <>
      <Field label={t('title')} htmlFor='post-title' required>
        <Input
          id='post-title'
          size='lg'
          value={title}
          onChange={(event) => onTitleChange(event.target.value)}
          required
          maxLength={255}
          disabled={disabled}
          placeholder={t('titlePlaceholder')}
        />
      </Field>
      <Field label={t('content')} htmlFor='post-content' required>
        <Textarea
          id='post-content'
          rows={8}
          value={content}
          onChange={(event) => onContentChange(event.target.value)}
          required
          disabled={disabled}
          placeholder={t('contentPlaceholder')}
        />
      </Field>
      <Field label={t('tags')} htmlFor='post-tags' hint={t('tagsHint')}>
        <Input
          id='post-tags'
          value={tagsInput}
          onChange={(event) => onTagsInputChange(event.target.value)}
          disabled={disabled}
          placeholder={t('tagsPlaceholder')}
        />
      </Field>
    </>
  );
}
