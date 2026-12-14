import Icon from '@/components/ui/Icon';
import {
  getBlobFile,
  registerBlobFile,
  unregisterBlobFile,
} from '@/utils/blobFileRegistry';
import { useTranslations } from 'next-intl';
import Image from 'next/image';
import { useCallback, useEffect, useRef, useState } from 'react';

type FilePickerProps = {
  id: string;
  name: string;
  disabled?: boolean;
  currentValue: string | null;
  onValueChange: (value: string | null) => void;
  isOpen: boolean;
  onOpenChange: (isOpen: boolean) => void;
};

const ALLOWED_MIME_TYPES = [
  'image/jpeg',
  'image/png',
  'image/gif',
  'image/webp',
];

const FilePicker = ({
  id,
  name,
  disabled,
  currentValue,
  onValueChange,
  isOpen,
  onOpenChange,
}: FilePickerProps) => {
  const t = useTranslations('storefront.inputs');
  const inputRef = useRef<HTMLInputElement>(null);
  const [mimeType, setMimeType] = useState<string | null>(null);
  const [blobUrl, setBlobUrl] = useState<string | null>(null);

  const handleClick = useCallback(() => {
    const input = inputRef.current;
    if (!input || disabled) return;
    onOpenChange(!isOpen);
    input.click();
  }, [disabled, onOpenChange, isOpen]);

  const handleImageChange = useCallback(() => {
    const input = inputRef.current;
    if (!input?.files || input.files.length === 0) return;
    const selectedFile = input.files[0];
    const fileUrl = URL.createObjectURL(selectedFile);
    registerBlobFile(fileUrl, selectedFile);
    setBlobUrl(fileUrl);
    setMimeType(selectedFile.type);
    onValueChange(fileUrl);
  }, [onValueChange]);

  const handleRemove = useCallback(
    (e: React.MouseEvent<HTMLButtonElement>) => {
      e.stopPropagation();

      if (blobUrl) {
        unregisterBlobFile(blobUrl);
        URL.revokeObjectURL(blobUrl);
      }

      setBlobUrl(null);
      setMimeType(null);
      onValueChange(null);

      if (inputRef.current) {
        inputRef.current.value = '';
      }
    },
    [blobUrl, onValueChange],
  );

  useEffect(() => {
    if (!currentValue) {
      queueMicrotask(() => {
        setBlobUrl(null);
        setMimeType(null);
      });
      return;
    }

    if (!currentValue.startsWith('blob:')) {
      queueMicrotask(() => {
        setBlobUrl(currentValue);
        setMimeType('image/*');
      });
      return;
    }

    const cachedFile = getBlobFile(currentValue);
    if (cachedFile) {
      queueMicrotask(() => {
        setBlobUrl(currentValue);
        setMimeType(cachedFile.type || 'image/*');
      });
      return;
    }

    void fetch(currentValue)
      .then((res) => res.blob())
      .then((fetchedBlob) => {
        setBlobUrl(currentValue);
        setMimeType(fetchedBlob.type || 'image/*');
      })
      .catch(() => {
        setBlobUrl(null);
        setMimeType(null);
      });
  }, [currentValue]);

  return (
    <>
      {blobUrl && mimeType ? (
        (() => {
          switch (mimeType.split('/')[0]) {
            case 'image': {
              return (
                <div className='relative h-32 w-full overflow-hidden rounded-md border border-line bg-highlight-soft'>
                  <Image
                    className='object-contain'
                    src={blobUrl}
                    alt={t('imageAlt')}
                    fill
                    unoptimized
                  />
                  <button
                    type='button'
                    onClick={handleRemove}
                    aria-label={t('removeImage')}
                    title={t('removeImage')}
                    className='absolute top-2 right-2 z-10 grid size-6 place-items-center rounded-full bg-surface/90 text-ink-muted shadow-sm transition hover:bg-surface hover:text-ink focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ink'
                  >
                    <Icon name='close' className='size-3.5' />
                  </button>
                </div>
              );
            }
            default:
              return <></>;
          }
        })()
      ) : (
        <div
          onClick={handleClick}
          className='flex cursor-pointer items-center justify-center rounded-md border border-line bg-highlight-soft/50 p-2.5 text-xs text-ink-muted transition hover:bg-surface focus-within:ring-1 focus-within:ring-ink'
        >
          <span>{t('selectFile')}</span>
          <input
            id={id}
            name={name}
            disabled={disabled}
            ref={inputRef}
            type='file'
            onChange={handleImageChange}
            onFocus={() => onOpenChange(true)}
            onBlur={() => onOpenChange(false)}
            className='sr-only'
            accept={ALLOWED_MIME_TYPES.join(',')}
          />
        </div>
      )}
    </>
  );
};

export default FilePicker;
