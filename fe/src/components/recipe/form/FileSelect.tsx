import { useTranslations } from 'next-intl';
import Icon from '@/components/ui/Icon';
import PlusCircle from '@/components/ui/PlusCircle';
import { cn } from '@/lib/cn';
import { IMAGE_ACCEPT, isVideoFile, isVideoUrl } from '@/utils/media';
import {
  type ChangeEvent,
  type DragEvent,
  useEffect,
  useId,
  useMemo,
  useRef,
  useState,
} from 'react';

type FileSelectProps = Readonly<{
  id?: string;
  name?: string;
  value?: File | null;
  previewUrl?: string | null;
  accept?: string;
  label?: string;
  hint?: string;
  variant?: 'default' | 'compact';
  disabled?: boolean;
  className?: string;
  onChange: (file: File | null) => void;
  onRemoveExisting?: () => void;
}>;

export default function FileSelect({
  id,
  name,
  value = null,
  previewUrl = null,
  accept = IMAGE_ACCEPT,
  label: labelProp,
  hint: hintProp,
  variant = 'default',
  disabled = false,
  className,
  onChange,
  onRemoveExisting,
}: FileSelectProps) {
  const t = useTranslations('community.fileSelect');
  const label = labelProp ?? t('label');
  const hint = hintProp ?? t('hint');
  const generatedId = useId();
  const inputId = id ?? generatedId;
  const inputRef = useRef<HTMLInputElement>(null);
  const [isDragging, setIsDragging] = useState(false);

  const objectUrl = useMemo(
    () => (value ? URL.createObjectURL(value) : null),
    [value],
  );

  useEffect(() => {
    return () => {
      if (objectUrl) {
        URL.revokeObjectURL(objectUrl);
      }
    };
  }, [objectUrl]);

  const activePreviewUrl = objectUrl ?? previewUrl;
  // Tệp vừa chọn: xét kiểu tệp; tệp đã lưu: xét đuôi trong URL (ảnh hoặc video)
  let previewKind: 'image' | 'video' | 'file' = 'file';
  if (value) {
    if (value.type.startsWith('image/')) previewKind = 'image';
    else if (isVideoFile(value)) previewKind = 'video';
  } else if (previewUrl) {
    previewKind = isVideoUrl(previewUrl) ? 'video' : 'image';
  }

  function handleFileChange(event: ChangeEvent<HTMLInputElement>) {
    const file = event.target.files?.[0] ?? null;
    if (!file) return;
    onChange(file);
  }

  function handleDrop(event: DragEvent<HTMLLabelElement>) {
    event.preventDefault();
    setIsDragging(false);
    if (disabled) return;

    const file = event.dataTransfer.files?.[0] ?? null;
    if (!file) return;
    onChange(file);
  }

  function handleRemove() {
    if (disabled) return;

    if (inputRef.current) {
      inputRef.current.value = '';
    }

    if (value) {
      onChange(null);
    } else if (previewUrl) {
      onRemoveExisting?.();
    }
  }

  if (variant === 'compact') {
    if (activePreviewUrl) {
      return (
        <div
          className={cn(
            'group relative size-10 shrink-0 overflow-hidden rounded-control border border-accent/50 bg-card',
            className,
          )}
        >
          <label
            htmlFor={inputId}
            title={value?.name ?? label}
            className={cn(
              'block size-full cursor-pointer',
              disabled && 'cursor-not-allowed opacity-60',
            )}
          >
            {previewKind === 'image' ? (
              // eslint-disable-next-line @next/next/no-img-element
              <img
                src={activePreviewUrl}
                alt={value?.name ?? label}
                className='size-full object-cover'
              />
            ) : previewKind === 'video' ? (
              <video
                src={`${activePreviewUrl}#t=0.1`}
                muted
                playsInline
                preload='metadata'
                aria-label={value?.name ?? label}
                className='size-full object-cover'
              />
            ) : (
              <span className='grid size-full place-items-center'>
                <Icon name='file' className='size-4 text-ink-muted' />
              </span>
            )}
          </label>
          {!disabled && (
            <button
              type='button'
              onClick={handleRemove}
              aria-label={t('removeImage')}
              title={t('removeImage')}
              className='absolute top-0.5 right-0.5 grid size-4 place-items-center rounded-full bg-card/90 text-ink-muted opacity-0 shadow-rest transition-opacity group-hover:opacity-100 focus-visible:opacity-100 hover:text-ink'
            >
              <Icon name='close' className='size-2.5' />
            </button>
          )}
          <input
            ref={inputRef}
            id={inputId}
            name={name}
            type='file'
            accept={accept}
            disabled={disabled}
            onChange={handleFileChange}
            className='sr-only'
          />
        </div>
      );
    }

    return (
      <label
        htmlFor={inputId}
        title={label}
        aria-label={label}
        onDragOver={(event) => {
          event.preventDefault();
          if (!disabled) setIsDragging(true);
        }}
        onDragLeave={() => setIsDragging(false)}
        onDrop={handleDrop}
        className={cn(
          'grid size-10 shrink-0 cursor-pointer place-items-center rounded-control border border-dashed border-accent bg-card text-ink-muted transition-colors hover:bg-highlight-soft hover:text-ink focus-within:ring-2 focus-within:ring-accent',
          isDragging && 'bg-highlight-soft',
          disabled && 'cursor-not-allowed opacity-60',
          className,
        )}
      >
        <input
          ref={inputRef}
          id={inputId}
          name={name}
          type='file'
          accept={accept}
          disabled={disabled}
          onChange={handleFileChange}
          className='sr-only'
        />
        <Icon name='image' className='size-4' />
      </label>
    );
  }

  if (activePreviewUrl) {
    return (
      <div
        className={cn(
          'relative overflow-hidden rounded-card border border-line bg-card p-2 shadow-rest',
          className,
        )}
      >
        <div className='relative aspect-375/245 w-full overflow-hidden rounded-box bg-surface-soft'>
          {previewKind === 'image' ? (
            // eslint-disable-next-line @next/next/no-img-element
            <img
              src={activePreviewUrl}
              alt={value?.name ?? t('selectedImage')}
              className='size-full object-cover'
            />
          ) : previewKind === 'video' ? (
            // Xem lại video vừa chọn ngay trong khung (nút Đổi/Xoá nằm phía trên)
            <video
              src={`${activePreviewUrl}#t=0.1`}
              controls
              playsInline
              preload='metadata'
              aria-label={value?.name ?? t('selectedVideo')}
              className='size-full bg-media object-contain'
            />
          ) : (
            <div className='flex size-full flex-col items-center justify-center gap-1 p-4 text-center'>
              <Icon name='file' className='size-8 text-ink-muted' />
              <span className='max-w-full truncate text-body-sm font-medium text-ink'>
                {value?.name}
              </span>
            </div>
          )}

          {!disabled && (
            <div className='absolute top-2 right-2 flex items-center gap-1.5'>
              <label
                htmlFor={inputId}
                className='cursor-pointer rounded-full bg-card/90 px-3 py-1 text-caption font-medium text-ink shadow-rest transition-colors hover:bg-card'
              >
                {t('change')}
              </label>
              <button
                type='button'
                onClick={handleRemove}
                aria-label={t('removeFile')}
                title={t('removeFile')}
                className='grid size-7 place-items-center rounded-full bg-card/90 text-ink-muted shadow-rest transition-colors hover:bg-card hover:text-ink'
              >
                <Icon name='close' className='size-4' />
              </button>
            </div>
          )}
        </div>

        {value && (
          <p className='mt-2 truncate px-1 text-caption text-ink-muted'>
            {value.name}
          </p>
        )}

        <input
          ref={inputRef}
          id={inputId}
          name={name}
          type='file'
          accept={accept}
          disabled={disabled}
          onChange={handleFileChange}
          className='sr-only'
        />
      </div>
    );
  }

  return (
    <label
      htmlFor={inputId}
      onDragOver={(event) => {
        event.preventDefault();
        if (!disabled) setIsDragging(true);
      }}
      onDragLeave={() => setIsDragging(false)}
      onDrop={handleDrop}
      className={cn(
        'group grid aspect-375/245 w-full cursor-pointer rounded-card bg-highlight-soft/50 p-2 transition-colors hover:bg-highlight-soft focus-within:ring-2 focus-within:ring-accent',
        disabled && 'cursor-not-allowed opacity-60',
        className,
      )}
    >
      <input
        ref={inputRef}
        id={inputId}
        name={name}
        type='file'
        accept={accept}
        disabled={disabled}
        onChange={handleFileChange}
        className='sr-only'
      />
      <span
        className={cn(
          'grid place-items-center rounded-box border-2 border-dashed border-accent/70 p-4 text-center transition-colors',
          isDragging && 'bg-highlight-soft/60',
        )}
      >
        <span className='flex flex-col items-center gap-2 px-4 py-3'>
          <PlusCircle className='size-9' />
          <span className='text-body-sm font-medium text-ink'>{label}</span>
          {hint && <span className='text-caption text-ink-muted'>{hint}</span>}
        </span>
      </span>
    </label>
  );
}
