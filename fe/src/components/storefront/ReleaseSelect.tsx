import Button from '@/components/ui/Button';
import Icon from '@/components/ui/Icon';
import Modal from '@/components/ui/Modal';
import useVendorStorefrontContext from '@/hooks/storefront/useVendorStorefrontContext';
import { toastStore } from '@/hooks/toastStore';
import { ApiError } from '@/lib/api';
import { StorefrontRelease } from '@/types/storefront';
import { useMemo, useState } from 'react';
import TypeableSelect from './config-sections/inputs/TypeableSelect';

const ReleaseSelect = () => {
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
    setDisplayName(`${currentRelease.displayName} (Copy)`);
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
      setCopyError('Release name must be at least 3 characters.');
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
        message: `Created release v${copied.version} - ${copied.displayName}.`,
      });
    } catch (err) {
      const message =
        err instanceof ApiError
          ? err.message
          : 'Failed to copy release. Please try again.';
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
        message: `Deleted release ${label}.`,
      });
    } catch (err) {
      const message =
        err instanceof ApiError
          ? err.message
          : 'Failed to delete release. Please try again.';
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
      setRenameError('Release name must be at least 3 characters.');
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
        message: `Renamed release v${updated.version} to ${updated.displayName}.`,
      });
    } catch (err) {
      const message =
        err instanceof ApiError
          ? err.message
          : 'Failed to update release name. Please try again.';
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
        message: `Activated release v${activated.version} - ${activated.displayName}.`,
      });
    } catch (err) {
      const message =
        err instanceof ApiError
          ? err.message
          : 'Failed to activate release. Please try again.';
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
      <div className='flex items-center gap-2'>
        <label
          htmlFor='release-selector'
          className='text-sm font-semibold uppercase text-ink-muted'
        >
          Release:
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
          renderOptionAction={(releaseId, label) => (
            <button
              type='button'
              onClick={(e) => {
                e.stopPropagation();
                openRenameModal(releaseId);
              }}
              title={`Rename ${label}`}
              aria-label={`Rename ${label}`}
              className='rounded p-1 text-ink-subtle transition hover:bg-highlight hover:text-ink'
            >
              <Icon name='edit' className='size-3.5' />
            </button>
          )}
        ></TypeableSelect>
        <button
          type='button'
          onClick={() => void handleActivate()}
          disabled={currentRelease.isActive || isActivating}
          title={
            currentRelease.isActive
              ? 'This release is currently live'
              : 'Set as active storefront release'
          }
          aria-label={
            currentRelease.isActive
              ? 'Active release'
              : 'Activate current release'
          }
          className='inline-flex items-center gap-1.5 rounded-lg border border-line bg-surface px-2.5 py-1.5 text-xs font-medium text-ink-muted transition hover:border-border hover:bg-highlight-soft hover:text-ink disabled:pointer-events-none disabled:opacity-75'
        >
          <Icon
            name='circle-check'
            className={`size-3.5 ${currentRelease.isActive ? 'text-success' : ''}`}
          />
          <span>
            {currentRelease.isActive
              ? 'Active'
              : isActivating
                ? 'Activating...'
                : 'Activate'}
          </span>
        </button>
        <button
          type='button'
          onClick={openCopyModal}
          title='Duplicate current release'
          aria-label='Duplicate current release'
          className='inline-flex items-center gap-1.5 rounded-lg border border-line bg-surface px-2.5 py-1.5 text-xs font-medium text-ink-muted transition hover:border-border hover:bg-highlight-soft hover:text-ink'
        >
          <Icon name='copy-plus' className='size-3.5' />
          <span>Copy</span>
        </button>
        <button
          type='button'
          onClick={openDeleteModal}
          disabled={currentRelease.isActive}
          title={
            currentRelease.isActive
              ? 'Cannot delete the active release'
              : 'Delete current release'
          }
          aria-label='Delete current release'
          className='inline-flex items-center gap-1.5 rounded-lg border border-line bg-surface px-2.5 py-1.5 text-xs font-medium text-ink-muted transition hover:border-danger/40 hover:bg-danger/10 hover:text-danger disabled:pointer-events-none disabled:opacity-40'
        >
          <Icon name='trash' className='size-3.5' />
          <span>Delete</span>
        </button>
      </div>

      <Modal
        open={isDeleteModalOpen}
        onClose={closeDeleteModal}
        title='Delete Release'
      >
        <div className='flex flex-col gap-4'>
          <p className='text-sm text-ink-muted'>
            Are you sure you want to delete{' '}
            <span className='font-semibold text-ink'>
              v{currentRelease.version} - {currentRelease.displayName}
            </span>
            ? This action cannot be undone.
          </p>

          {deleteError && <p className='text-xs text-danger'>{deleteError}</p>}

          <div className='flex justify-end gap-2 pt-2'>
            <Button
              type='button'
              variant='outline'
              size='sm'
              onClick={closeDeleteModal}
              disabled={isDeleting}
            >
              Cancel
            </Button>
            <Button
              type='button'
              variant='danger'
              size='sm'
              onClick={handleDeleteConfirm}
              disabled={isDeleting}
            >
              {isDeleting ? 'Deleting...' : 'Delete Release'}
            </Button>
          </div>
        </div>
      </Modal>

      <Modal
        open={isCopyModalOpen}
        onClose={closeCopyModal}
        title='Copy Release'
      >
        <form onSubmit={handleCopySubmit} className='flex flex-col gap-4'>
          <p className='text-sm text-ink-muted'>
            Create a new draft release copied from{' '}
            <span className='font-semibold text-ink'>
              v{currentRelease.version} - {currentRelease.displayName}
            </span>
            .
          </p>

          <div className='flex flex-col gap-1.5'>
            <label
              htmlFor='copy-release-name'
              className='text-xs font-semibold text-ink'
            >
              Release name
            </label>
            <input
              id='copy-release-name'
              type='text'
              value={displayName}
              onChange={(e) => setDisplayName(e.target.value)}
              maxLength={255}
              placeholder='Optional display name'
              className='w-full rounded-lg border border-border bg-highlight-soft/70 px-3 py-2 text-sm text-ink placeholder:text-placeholder focus:border-ink focus:bg-surface focus:outline-none focus:ring-1 focus:ring-ink'
            />
            {copyError ? (
              <p className='text-xs text-danger'>{copyError}</p>
            ) : (
              <p className='text-xs text-ink-subtle'>
                Leave blank to let the server generate a name automatically.
              </p>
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
              Cancel
            </Button>
            <Button type='submit' size='sm' disabled={isCopying}>
              {isCopying ? 'Copying...' : 'Create Copy'}
            </Button>
          </div>
        </form>
      </Modal>

      <Modal
        open={Boolean(renameTarget)}
        onClose={closeRenameModal}
        title='Rename Release'
      >
        <form onSubmit={handleRenameSubmit} className='flex flex-col gap-4'>
          <p className='text-sm text-ink-muted'>
            Update the display name for{' '}
            <span className='font-semibold text-ink'>
              v{renameTarget?.version} - {renameTarget?.displayName}
            </span>
            .
          </p>

          <div className='flex flex-col gap-1.5'>
            <label
              htmlFor='rename-release-name'
              className='text-xs font-semibold text-ink'
            >
              Release name
            </label>
            <input
              id='rename-release-name'
              type='text'
              value={renameValue}
              onChange={(e) => setRenameValue(e.target.value)}
              maxLength={255}
              autoFocus
              className='w-full rounded-lg border border-border bg-highlight-soft/70 px-3 py-2 text-sm text-ink placeholder:text-placeholder focus:border-ink focus:bg-surface focus:outline-none focus:ring-1 focus:ring-ink'
            />
            {renameError && (
              <p className='text-xs text-danger'>{renameError}</p>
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
              Cancel
            </Button>
            <Button type='submit' size='sm' disabled={isRenaming}>
              {isRenaming ? 'Saving...' : 'Save Name'}
            </Button>
          </div>
        </form>
      </Modal>
    </>
  );
};

export default ReleaseSelect;
