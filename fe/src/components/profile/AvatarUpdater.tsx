import {
  useCallback,
  useEffect,
  useId,
  useRef,
  useState,
  type ChangeEvent,
} from 'react';

import type { AlertTone } from '@/components/ui/Alert';
import Avatar from '@/components/ui/Avatar';
import Button from '@/components/ui/Button';
import request, { ApiError } from '@/lib/api';
import type { User } from '@/types/user';
import { extractBlobs } from '@/utils/extractBlobs';

const MAX_AVATAR_BYTES = 5 * 1024 * 1024;

type AvatarUpdaterProps = Readonly<{
  account: User | null;
  currentAvatarUrl?: string | null;
  disabled?: boolean;
  onUpdated?: (user: User) => void;
  onNotice?: (notice: { tone: AlertTone; message: string } | null) => void;
}>;

const AvatarUpdater = ({
  account,
  currentAvatarUrl = null,
  disabled = false,
  onUpdated,
  onNotice,
}: AvatarUpdaterProps) => {
  const inputId = useId();
  const inputRef = useRef<HTMLInputElement | null>(null);
  const pendingRef = useRef<AbortController | null>(null);
  const [selectedFile, setSelectedFile] = useState<File | null>(null);
  const [objectUrl, setObjectUrl] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    if (!selectedFile) {
      queueMicrotask(() => setObjectUrl(null));
      return;
    }

    const url = URL.createObjectURL(selectedFile);
    queueMicrotask(() => {
      setObjectUrl(url);
    });

    return () => {
      URL.revokeObjectURL(url);
    };
  }, [selectedFile]);

  useEffect(
    () => () => {
      pendingRef.current?.abort('cleanup');
      pendingRef.current = null;
    },
    [],
  );

  const previewUrl = objectUrl ?? currentAvatarUrl;
  const isBusy = disabled || saving || !account;

  const openPicker = () => {
    if (isBusy) return;
    inputRef.current?.click();
  };

  const handleFileChange = useCallback(
    (event: ChangeEvent<HTMLInputElement>) => {
      const file = event.target.files?.[0] ?? null;
      event.target.value = '';
      if (!file) return;

      if (!file.type.startsWith('image/')) {
        onNotice?.({
          tone: 'danger',
          message: 'Vui lòng chọn tệp hình ảnh hợp lệ.',
        });
        return;
      }

      if (file.size > MAX_AVATAR_BYTES) {
        onNotice?.({
          tone: 'danger',
          message: 'Ảnh đại diện không được vượt quá 5MB.',
        });
        return;
      }

      onNotice?.(null);
      setSelectedFile(file);
    },
    [onNotice],
  );

  const handleCancel = () => {
    setSelectedFile(null);
    onNotice?.(null);
  };

  const handleSave = useCallback(async () => {
    if (!account || !selectedFile || pendingRef.current) return;

    const formData = new FormData();
    const serialized = extractBlobs(
      { avatarFile: selectedFile },
      formData,
    ) as Record<string, unknown>;
    for (const [key, value] of Object.entries(serialized)) {
      if (value === undefined) continue;
      formData.append(key, JSON.stringify(value));
    }

    const controller = new AbortController();
    pendingRef.current = controller;
    setSaving(true);
    onNotice?.(null);

    try {
      const { data } = await request<{ data: User }>('/users/me', {
        method: 'PATCH',
        body: formData,
        signal: controller.signal,
      });
      if (controller.signal.aborted) return;
      onUpdated?.(data);
      setSelectedFile(null);
      onNotice?.({
        tone: 'success',
        message: 'Đã cập nhật ảnh đại diện.',
      });
    } catch (error) {
      if (!controller.signal.aborted) {
        onNotice?.({
          tone: 'danger',
          message:
            error instanceof ApiError
              ? error.message
              : 'Không thể cập nhật ảnh đại diện. Vui lòng thử lại.',
        });
      }
    } finally {
      if (pendingRef.current === controller) {
        pendingRef.current = null;
        setSaving(false);
      }
    }
  }, [account, onNotice, onUpdated, selectedFile]);

  return (
    <div className='flex flex-wrap items-center gap-5 rounded-box bg-page/70 p-4 sm:p-5'>
      <input
        ref={inputRef}
        id={inputId}
        type='file'
        accept='image/*'
        disabled={isBusy}
        onChange={handleFileChange}
        className='sr-only'
      />
      <Avatar
        size='md'
        src={previewUrl}
        editable
        disabled={isBusy}
        onEditClick={openPicker}
        label={
          account?.displayName
            ? `Ảnh đại diện ${account.displayName}`
            : 'Ảnh đại diện'
        }
      />
      <div className='flex min-w-0 flex-1 flex-col items-start gap-2'>
        <div>
          <p className='text-body-sm font-semibold text-ink'>Ảnh đại diện</p>
          <p className='text-body-sm text-ink-muted'>
            Chọn ảnh PNG, JPG hoặc WEBP (tối đa 5MB).
          </p>
        </div>
        <div className='flex flex-wrap items-center gap-2'>
          <Button
            type='button'
            variant='outline'
            size='sm'
            disabled={isBusy}
            onClick={openPicker}
          >
            {selectedFile ? 'Chọn ảnh khác' : 'Chọn ảnh'}
          </Button>
          {selectedFile && (
            <>
              <Button
                type='button'
                size='sm'
                disabled={isBusy}
                onClick={() => void handleSave()}
              >
                {saving ? 'Đang lưu…' : 'Lưu ảnh đại diện'}
              </Button>
              <Button
                type='button'
                variant='ghost'
                size='sm'
                disabled={saving}
                onClick={handleCancel}
              >
                Hủy
              </Button>
            </>
          )}
        </div>
      </div>
    </div>
  );
};

export default AvatarUpdater;
