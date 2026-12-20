import Button from '@/components/ui/Button';
import Icon from '@/components/ui/Icon';
import Modal from '@/components/ui/Modal';
import useVendorStorefrontContext from '@/hooks/storefront/useVendorStorefrontContext';
import { toastStore } from '@/hooks/toastStore';
import { ApiError } from '@/lib/api';
import { StorefrontRelease } from '@/types/storefront';
import { useTranslations } from 'next-intl';
import { useMemo, useState } from 'react';
import TypeableSelect from './config-sections/inputs/TypeableSelect';

const ReleaseSelect = () => {
  const t = useTranslations('storefront.release');
  const {
    storefront,
    currentRelease,
    setCurrentReleaseId,
    copyRelease,
    deleteRelease,
    updateReleaseName,
    activateRelease,
  } = useVendorStorefrontContext();
  const [isOpen, setIsOpen] = useState(false);
  const [isActivating, setIsActivating] = useState(false);
  const [isCopyModalOpen, setIsCopyModalOpen] = useState(false);
  const [displayName, setDisplayName] = useState('');
  const [isCopying, setIsCopying] = useState(false);
  const [copyError, setCopyError] = useState<string | null>(null);
  const [isDeleteModalOpen, setIsDeleteModalOpen] = useState(false);
  const [isDeleting, setIsDeleting] = useState(false);
  const [deleteError, setDeleteError] = useState<string | null>(null);
  const [renameTarget, setRenameTarget] = useState<StorefrontRelease | null>(
    null,
  );
  const [renameValue, setRenameValue] = useState('');
  const [isRenaming, setIsRenaming] = useState(false);
  const [renameError, setRenameError] = useState<string | null>(null);

  const handleChange = (value: string) => {
    setCurrentReleaseId(value);
  };

  const openCopyModal = () => {
    if (!currentRelease) return;
    setDisplayName(t('copyName', { name: currentRelease.displayName }));
    setCopyError(null);
    setIsCopyModalOpen(true);
  };

  const closeCopyModal = () => {
    if (isCopying) return;
    setIsCopyModalOpen(false);
    setCopyError(null);
  };

  const handleCopySubmit = async (e: React.SubmitEvent<HTMLFormElement>) => {
    e.preventDefault();
    if (!currentRelease || isCopying) return;

    const trimmedName = displayName.trim();
    if (trimmedName.length > 0 && trimmedName.length < 3) {
      setCopyError(t('nameTooShort'));
      return;
    }

    setIsCopying(true);
    setCopyError(null);
    try {
      const copied = await copyRelease(
        currentRelease.id,
        trimmedName || undefined,
      );
      setIsCopyModalOpen(false);
      toastStore.addToast({
        type: 'success',
        message: t('created', {
          version: copied.version,
          name: copied.displayName,
        }),
      });
    } catch (err) {
      const message = err instanceof ApiError ? err.message : t('copyFailed');
      setCopyError(message);
    } finally {
      setIsCopying(false);
    }
  };

  const openDeleteModal = () => {
    if (!currentRelease || currentRelease.isActive) return;
    setDeleteError(null);
    setIsDeleteModalOpen(true);
  };

  const closeDeleteModal = () => {
    if (isDeleting) return;
    setIsDeleteModalOpen(false);
    setDeleteError(null);
  };

  const handleDeleteConfirm = async () => {
    if (!currentRelease || currentRelease.isActive || isDeleting) return;
    setIsDeleting(true);
    setDeleteError(null);
    const label = `v${currentRelease.version} - ${currentRelease.displayName}`;
    try {
      await deleteRelease(currentRelease.id);
      setIsDeleteModalOpen(false);
      toastStore.addToast({
        type: 'success',
        message: t('deleted', { label }),
      });
    } catch (err) {
      const message = err instanceof ApiError ? err.message : t('deleteFailed');
      setDeleteError(message);
    } finally {
      setIsDeleting(false);
    }
  };

  const openRenameModal = (releaseId: string) => {
    const target = storefront?.releases.find((r) => r.id === releaseId);
    if (!target) return;
    setIsOpen(false);
    setRenameTarget(target);
    setRenameValue(target.displayName);
    setRenameError(null);
  };

  const closeRenameModal = () => {
    if (isRenaming) return;
    setRenameTarget(null);
    setRenameError(null);
  };

  const handleRenameSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!renameTarget || isRenaming) return;

    const trimmedName = renameValue.trim();
    if (trimmedName.length < 3) {
      setRenameError(t('nameTooShort'));
      return;
    }

    if (trimmedName === renameTarget.displayName) {
      setRenameTarget(null);
      return;
    }

    setIsRenaming(true);
    setRenameError(null);
    try {
      const updated = await updateReleaseName(renameTarget.id, trimmedName);
      setRenameTarget(null);
      toastStore.addToast({
        type: 'success',
        message: t('renamed', {
          version: updated.version,
          name: updated.displayName,
        }),
      });
    } catch (err) {
      const message = err instanceof ApiError ? err.message : t('renameFailed');
      setRenameError(message);
    } finally {
      setIsRenaming(false);
    }
  };

  const handleActivate = async () => {
    if (!currentRelease || currentRelease.isActive || isActivating) return;
    setIsActivating(true);
    try {
      const activated = await activateRelease(currentRelease.id);
      toastStore.addToast({
        type: 'success',
        message: t('activated', {
          version: activated.version,
          name: activated.displayName,
        }),
      });
    } catch (err) {
      const message =
        err instanceof ApiError ? err.message : t('activateFailed');
      toastStore.addToast({
        type: 'error',
        message,
      });
    } finally {
      setIsActivating(false);
    }
  };

  const releaseOptions = useMemo(
    () =>
      Object.fromEntries(
        (storefront?.releases || []).map((rel) => [
          rel.id,
          `v${rel.version} - ${rel.displayName}`,
        ]),
      ),
    [storefront?.releases],
  );

  if (!storefront || !currentRelease) return null;

  return (
    <>
      {/* Dưới sm: ẩn nhãn (vẫn đọc được), ô chọn giãn hết chỗ, ba nút chỉ còn icon */}
      <div className='flex items-center gap-2 max-lg:w-full max-lg:min-w-0'>
        <label
          htmlFor='release-selector'
          className='text-caption font-semibold uppercase text-ink-muted max-sm:sr-only'
        >
          {t('label')}
        </label>
        <TypeableSelect
          id='release-selector'
          name='releaseId'
          isOpen={isOpen}
          onValueChange={handleChange}
          currentValue={currentRelease.id}
          options={releaseOptions}
          onOpenChange={setIsOpen}
          isTypeable={false}
          showKey={false}
          containerClassName='max-lg:min-w-0 max-lg:flex-1'
          renderOptionAction={(releaseId, label) => (
            <button
              type='button'
              onClick={(e) => {
                e.stopPropagation();
                openRenameModal(releaseId);
              }}
              title={t('renameAria', { label })}
              aria-label={t('renameAria', { label })}
              className='rounded-tick p-1 text-ink-subtle transition hover:bg-highlight hover:text-ink'
            >
              <Icon name='edit' className='size-3.5' />
            </button>
          )}
        ></TypeableSelect>
        <button
          type='button'
          onClick={() => void handleActivate()}
          disabled={currentRelease.isActive || isActivating}
          title={currentRelease.isActive ? t('liveTitle') : t('activateTitle')}
          aria-label={
            currentRelease.isActive ? t('activeAria') : t('activateAria')
          }
          className='inline-flex items-center gap-1.5 rounded-control border border-line bg-surface px-2.5 py-1.5 text-meta font-medium text-ink-muted transition max-sm:size-9 max-sm:shrink-0 max-sm:justify-center max-sm:px-0 max-sm:py-0 hover:border-border hover:bg-highlight-soft hover:text-ink disabled:pointer-events-none disabled:opacity-75'
        >
          <Icon
            name='circle-check'
            className={`size-3.5 ${currentRelease.isActive ? 'text-success' : ''}`}
          />
          <span className='max-sm:hidden'>
            {currentRelease.isActive
              ? t('active')
              : isActivating
                ? t('activating')
                : t('activate')}
          </span>
        </button>
        <button
          type='button'
          onClick={openCopyModal}
          title={t('duplicateTitle')}
          aria-label={t('duplicateTitle')}
          className='inline-flex items-center gap-1.5 rounded-control border border-line bg-surface px-2.5 py-1.5 text-meta font-medium text-ink-muted transition max-sm:size-9 max-sm:shrink-0 max-sm:justify-center max-sm:px-0 max-sm:py-0 hover:border-border hover:bg-highlight-soft hover:text-ink'
        >
          <Icon name='copy-plus' className='size-3.5' />
          <span className='max-sm:hidden'>{t('copy')}</span>
        </button>
        <button
          type='button'
          onClick={openDeleteModal}
          disabled={currentRelease.isActive}
          title={
            currentRelease.isActive ? t('cannotDeleteActive') : t('deleteTitle')
          }
          aria-label={t('deleteTitle')}
          className='inline-flex items-center gap-1.5 rounded-control border border-line bg-surface px-2.5 py-1.5 text-meta font-medium text-ink-muted transition max-sm:size-9 max-sm:shrink-0 max-sm:justify-center max-sm:px-0 max-sm:py-0 hover:border-danger/40 hover:bg-danger/10 hover:text-danger disabled:pointer-events-none disabled:opacity-40'
        >
          <Icon name='trash' className='size-3.5' />
          <span className='max-sm:hidden'>{t('delete')}</span>
        </button>
      </div>

      <Modal
        open={isDeleteModalOpen}
        onClose={closeDeleteModal}
        title={t('deleteModalTitle')}
      >
        <div className='flex flex-col gap-4'>
          <p className='text-caption text-ink-muted'>
            {t.rich('deleteConfirm', {
              label: t('optionLabel', {
                version: currentRelease.version,
                name: currentRelease.displayName,
              }),
              strong: (chunks) => (
                <span className='font-semibold text-ink'>{chunks}</span>
              ),
            })}
          </p>

          {deleteError && <p className='text-meta text-danger'>{deleteError}</p>}

          <div className='flex justify-end gap-2 pt-2'>
            <Button
              type='button'
              variant='outline'
              size='sm'
              onClick={closeDeleteModal}
              disabled={isDeleting}
            >
              {t('cancel')}
            </Button>
            <Button
              type='button'
              variant='danger'
              size='sm'
              onClick={handleDeleteConfirm}
              disabled={isDeleting}
            >
              {isDeleting ? t('deleting') : t('deleteButton')}
            </Button>
          </div>
        </div>
      </Modal>

      <Modal
        open={isCopyModalOpen}
        onClose={closeCopyModal}
        title={t('copyModalTitle')}
      >
        <form onSubmit={handleCopySubmit} className='flex flex-col gap-4'>
          <p className='text-caption text-ink-muted'>
            {t.rich('copyDescription', {
              label: t('optionLabel', {
                version: currentRelease.version,
                name: currentRelease.displayName,
              }),
              strong: (chunks) => (
                <span className='font-semibold text-ink'>{chunks}</span>
              ),
            })}
          </p>

          <div className='flex flex-col gap-1.5'>
            <label
              htmlFor='copy-release-name'
              className='text-meta font-semibold text-ink'
            >
              {t('nameLabel')}
            </label>
            <input
              id='copy-release-name'
              type='text'
              value={displayName}
              onChange={(e) => setDisplayName(e.target.value)}
              maxLength={255}
              placeholder={t('namePlaceholder')}
              className='w-full rounded-control border border-border bg-highlight-soft/70 px-3 py-2 text-caption text-ink placeholder:text-placeholder focus:border-ink focus:bg-surface focus:outline-none focus:ring-1 focus:ring-ink'
            />
            {copyError ? (
              <p className='text-meta text-danger'>{copyError}</p>
            ) : (
              <p className='text-meta text-ink-subtle'>{t('nameHint')}</p>
            )}
          </div>

          <div className='flex justify-end gap-2 pt-2'>
            <Button
              type='button'
              variant='outline'
              size='sm'
              onClick={closeCopyModal}
              disabled={isCopying}
            >
              {t('cancel')}
            </Button>
            <Button type='submit' size='sm' disabled={isCopying}>
              {isCopying ? t('copying') : t('createCopy')}
            </Button>
          </div>
        </form>
      </Modal>

      <Modal
        open={Boolean(renameTarget)}
        onClose={closeRenameModal}
        title={t('renameModalTitle')}
      >
        <form onSubmit={handleRenameSubmit} className='flex flex-col gap-4'>
          <p className='text-caption text-ink-muted'>
            {t.rich('renameDescription', {
              label: t('optionLabel', {
                version: renameTarget?.version ?? '',
                name: renameTarget?.displayName ?? '',
              }),
              strong: (chunks) => (
                <span className='font-semibold text-ink'>{chunks}</span>
              ),
            })}
          </p>

          <div className='flex flex-col gap-1.5'>
            <label
              htmlFor='rename-release-name'
              className='text-meta font-semibold text-ink'
            >
              {t('nameLabel')}
            </label>
            <input
              id='rename-release-name'
              type='text'
              value={renameValue}
              onChange={(e) => setRenameValue(e.target.value)}
              maxLength={255}
              autoFocus
              className='w-full rounded-control border border-border bg-highlight-soft/70 px-3 py-2 text-caption text-ink placeholder:text-placeholder focus:border-ink focus:bg-surface focus:outline-none focus:ring-1 focus:ring-ink'
            />
            {renameError && (
              <p className='text-meta text-danger'>{renameError}</p>
            )}
          </div>

          <div className='flex justify-end gap-2 pt-2'>
            <Button
              type='button'
              variant='outline'
              size='sm'
              onClick={closeRenameModal}
              disabled={isRenaming}
            >
              {t('cancel')}
            </Button>
            <Button type='submit' size='sm' disabled={isRenaming}>
              {isRenaming ? t('saving') : t('saveName')}
            </Button>
          </div>
        </form>
      </Modal>
    </>
  );
};

export default ReleaseSelect;
