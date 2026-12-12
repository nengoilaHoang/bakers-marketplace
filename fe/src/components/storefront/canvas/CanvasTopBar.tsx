import Icon from '@/components/ui/Icon';
import Modal from '@/components/ui/Modal';
import useStorefrontCanvasContext from '@/hooks/storefront/useStorefrontCanvasContext';
import { useOptionalStorefrontLayoutContext } from '@/hooks/storefront/useStorefrontLayoutContext';
import useVendorStorefrontContext from '@/hooks/storefront/useVendorStorefrontContext';
import { toastStore } from '@/hooks/toastStore';
import { useDropdown } from '@/hooks/useDropdown';
import {
  createStorefrontReleasePage,
  updateStorefrontPageMetadata,
} from '@/services/storefront';
import { BREAKPOINT_PRESETS, DeviceBreakpointWithFluid } from '@/types/canvas';
import { PageLayout, PageLayoutType } from '@/types/page-layout';
import { useRouter } from 'next/router';
import { useCallback, useEffect, useMemo, useState } from 'react';
import ConfigInput from '../config-sections/ConfigInput';
import ConfigLabel from '../config-sections/ConfigLabel';
import TypeableSelect from '../config-sections/inputs/TypeableSelect';

const PAGE_TYPE_OPTIONS: Record<PageLayoutType, string> = {
  ABOUT_US: 'About Us',
  COLLECTION: 'Collection',
  COLLECTION_LIST: 'Collection List',
  HOME: 'Home',
  PRODUCT: 'Product',
  SEARCH: 'Search',
  CUSTOM: 'Custom',
};

// Same rule as the API's PageSlugSchema: the slug becomes the page's URL path
const PAGE_SLUG_PATTERN = /^[a-z0-9]+(-[a-z0-9]+)*$/;
const INVALID_SLUG_MESSAGE =
  'Slug may only contain lowercase letters, numbers and single hyphens';

// The API returns a release's pages in no particular order: list them in a fixed one, home first.
const PAGE_TYPE_ORDER: PageLayoutType[] = [
  'HOME',
  'COLLECTION',
  'PRODUCT',
  'ABOUT_US',
  'COLLECTION_LIST',
  'SEARCH',
  'CUSTOM',
];
const pageTypeRank = (type: PageLayoutType) => {
  const rank = PAGE_TYPE_ORDER.indexOf(type);
  return rank === -1 ? PAGE_TYPE_ORDER.length : rank;
};

type PageSelectProps = {
  pages: Record<string, string>;
  value: string;
  onChange: (pageId: string) => void;
};

const PageSelect = ({ pages, value, onChange }: PageSelectProps) => {
  const [modalOpen, setModalOpen] = useState(false);
  const [editingPage, setEditingPage] = useState<PageLayout | null>(null);

  const { ref, isOpen, toggle, close } = useDropdown();
  const { currentRelease } = useVendorStorefrontContext();

  const availablePageTypes = useMemo(() => {
    const existingPageTypes = new Set(
      (currentRelease?.pages?.map((layout) => layout.type) || []).filter(
        (type) => PAGE_TYPE_OPTIONS[type] !== undefined && type !== 'CUSTOM',
      ),
    );
    return Object.fromEntries(
      Object.entries(PAGE_TYPE_OPTIONS).filter(
        ([type, _]) => !existingPageTypes.has(type as PageLayoutType),
      ),
    ) as Record<PageLayoutType, string>;
  }, [currentRelease?.pages]);

  const usedSlugs = new Set(
    (currentRelease?.pages?.map((layout) => layout.slug) || []).filter(Boolean),
  );
  if (!currentRelease) return null;

  return (
    <div ref={ref}>
      <TypeableSelect
        id='page-select'
        name='pageSelect'
        isOpen={isOpen}
        onValueChange={(nextValue) => {
          onChange(nextValue);
          close();
        }}
        currentValue={value}
        options={pages}
        onOpenChange={(nextOpen) => {
          // Picking a page calls close() and then onOpenChange(false) in the same event:
          // a toggle() here would read the stale isOpen and open the list again.
          if (!nextOpen) close();
          else if (!isOpen) toggle();
        }}
        isTypeable={false}
        showKey={false}
        renderOptionAction={(pageId, label) => (
          <button
            type='button'
            onClick={(e) => {
              e.stopPropagation();
              const target = currentRelease.pages.find((p) => p.id === pageId);
              if (!target) return;
              close();
              setEditingPage(target);
            }}
            title={`Edit ${label}`}
            aria-label={`Edit ${label}`}
            className='rounded p-1 text-ink-subtle transition hover:bg-highlight hover:text-ink'
          >
            <Icon name='edit' className='size-3.5' />
          </button>
        )}
        footer={
          <button
            type='button'
            onClick={(e) => {
              e.preventDefault();
              close();
              setModalOpen(true);
            }}
            className='flex w-full items-center gap-1.5 px-2.5 py-1.5 text-left font-medium text-ink hover:bg-surface-soft transition-colors cursor-pointer'
          >
            <Icon name='plus' className='size-3.5' />
            <span>Add new page</span>
          </button>
        }
      />

      <NewPageModal
        options={availablePageTypes}
        usedSlugs={usedSlugs}
        open={modalOpen}
        setOpen={setModalOpen}
      />

      {editingPage && (
        <EditPageModal
          key={editingPage.id}
          page={editingPage}
          usedSlugs={usedSlugs}
          open={Boolean(editingPage)}
          onClose={() => setEditingPage(null)}
        />
      )}
    </div>
  );
};

const NewPageModal = ({
  open,
  setOpen,
  options,
  usedSlugs,
}: {
  open: boolean;
  setOpen: (open: boolean) => void;
  options: Record<PageLayoutType, string>;
  usedSlugs: Set<string>;
}) => {
  const { currentRelease, revalidatePages } = useVendorStorefrontContext();
  const [pageType, setPageType] = useState<PageLayoutType>(
    (Object.keys(options)[0] as PageLayoutType) ?? 'CUSTOM',
  );
  const [pageName, setPageName] = useState('New Page');
  const [pageSlug, setPageSlug] = useState('new-page');
  const [isSaving, setIsSaving] = useState(false);

  const resetForm = () => {
    setPageType((Object.keys(options)[0] as PageLayoutType) ?? 'CUSTOM');
    setPageName('New Page');
    setPageSlug('new-page');
  };

  const handleSave = async () => {
    if (
      !currentRelease ||
      !pageName.trim() ||
      !pageSlug.trim() ||
      !pageType ||
      isSaving
    )
      return;

    if (!PAGE_SLUG_PATTERN.test(pageSlug.trim())) {
      toastStore.addToast({ type: 'warning', message: INVALID_SLUG_MESSAGE });
      return;
    }

    if (usedSlugs.has(pageSlug.trim())) {
      toastStore.addToast({
        type: 'warning',
        message: 'Slug already exists',
      });
      return;
    }
    setIsSaving(true);
    try {
      await createStorefrontReleasePage(currentRelease.id, {
        name: pageName.trim(),
        slug: pageSlug.trim(),
        type: pageType,
      });
      await revalidatePages();
      resetForm();
      setOpen(false);
      toastStore.addToast({
        type: 'success',
        message: 'Page created successfully',
      });
    } catch (err) {
      toastStore.addToast({
        type: 'error',
        message: err instanceof Error ? err.message : 'Failed to create page',
      });
    } finally {
      setIsSaving(false);
    }
  };

  const closeModal = () => {
    if (isSaving) return;
    resetForm();
    setOpen(false);
  };
  return (
    <Modal open={open} onClose={closeModal} title='New Page' size='content'>
      <div className='flex flex-col gap-4'>
        <div className='flex flex-col gap-1.5'>
          <ConfigLabel label='Page Type' forId='page-type-select' size='md' />
          <ConfigInput
            id='page-type-select'
            name='type'
            inputType='select'
            selectOptions={options}
            currentValue={pageType}
            onValueChange={(val) => setPageType(val as PageLayoutType)}
          />
        </div>

        <div className='flex flex-col gap-1.5'>
          <ConfigLabel label='Page Name' forId='page-name' size='md' />
          <ConfigInput
            id='page-name'
            name='name'
            inputType='text'
            currentValue={pageName}
            onValueChange={(val) => setPageName(val)}
          />
        </div>

        <div className='flex flex-col gap-1.5'>
          <ConfigLabel label='Page Slug' forId='page-slug' size='md' />
          <ConfigInput
            id='page-slug'
            name='slug'
            inputType='text'
            currentValue={pageSlug}
            onValueChange={(val) => setPageSlug(val)}
          />
        </div>

        {/* Actions */}
        <div className='flex justify-end gap-2 pt-1'>
          <button
            type='button'
            onClick={closeModal}
            disabled={isSaving}
            className='rounded-md border border-line bg-surface px-3 py-1.5 text-xs font-medium text-ink-muted transition hover:bg-highlight-soft disabled:opacity-50 select-none'
          >
            Cancel
          </button>
          <button
            type='button'
            disabled={
              !pageName.trim() || !pageSlug.trim() || !pageType || isSaving
            }
            onClick={() => void handleSave()}
            className='rounded-md bg-ink px-3 py-1.5 text-xs font-medium text-white transition hover:bg-ink-muted disabled:opacity-50 select-none'
          >
            {isSaving ? 'Saving...' : 'Save'}
          </button>
        </div>
      </div>
    </Modal>
  );
};

const EditPageModal = ({
  page,
  usedSlugs,
  open,
  onClose,
}: {
  page: PageLayout;
  usedSlugs: Set<string>;
  open: boolean;
  onClose: () => void;
}) => {
  const router = useRouter();
  const { revalidatePages } = useVendorStorefrontContext();
  const [pageName, setPageName] = useState(page.name);
  const [pageSlug, setPageSlug] = useState(page.slug);
  const [isSaving, setIsSaving] = useState(false);

  const handleSave = async () => {
    const trimmedName = pageName.trim();
    const trimmedSlug = pageSlug.trim();
    if (!trimmedName || !trimmedSlug || isSaving) return;

    if (trimmedSlug !== page.slug && !PAGE_SLUG_PATTERN.test(trimmedSlug)) {
      toastStore.addToast({ type: 'warning', message: INVALID_SLUG_MESSAGE });
      return;
    }

    if (trimmedSlug !== page.slug && usedSlugs.has(trimmedSlug)) {
      toastStore.addToast({
        type: 'warning',
        message: 'Slug already exists',
      });
      return;
    }

    if (trimmedName === page.name && trimmedSlug === page.slug) {
      onClose();
      return;
    }

    setIsSaving(true);
    try {
      await updateStorefrontPageMetadata(page.id, {
        name: trimmedName,
        slug: trimmedSlug,
      });
      await revalidatePages();

      if (trimmedSlug !== page.slug && router.query.page === page.slug) {
        void router.replace(
          {
            pathname: router.pathname,
            query: { ...router.query, page: trimmedSlug },
          },
          undefined,
          { shallow: true },
        );
      }

      onClose();
      toastStore.addToast({
        type: 'success',
        message: 'Page updated successfully',
      });
    } catch (err) {
      toastStore.addToast({
        type: 'error',
        message: err instanceof Error ? err.message : 'Failed to update page',
      });
    } finally {
      setIsSaving(false);
    }
  };

  return (
    <Modal
      open={open}
      onClose={() => {
        if (!isSaving) onClose();
      }}
      title='Edit Page'
      size='content'
    >
      <div className='flex flex-col gap-4'>
        <div className='flex flex-col gap-1.5'>
          <ConfigLabel label='Page Name' forId='edit-page-name' size='md' />
          <ConfigInput
            id='edit-page-name'
            name='name'
            inputType='text'
            currentValue={pageName}
            onValueChange={(val) => setPageName(val)}
          />
        </div>

        <div className='flex flex-col gap-1.5'>
          <ConfigLabel label='Page Slug' forId='edit-page-slug' size='md' />
          <ConfigInput
            id='edit-page-slug'
            name='slug'
            inputType='text'
            currentValue={pageSlug}
            disabled={page.type === 'HOME'}
            onValueChange={(val) => setPageSlug(val)}
          />
        </div>

        <div className='flex justify-end gap-2 pt-1'>
          <button
            type='button'
            onClick={onClose}
            disabled={isSaving}
            className='rounded-md border border-line bg-surface px-3 py-1.5 text-xs font-medium text-ink-muted transition hover:bg-highlight-soft disabled:opacity-50 select-none'
          >
            Cancel
          </button>
          <button
            type='button'
            disabled={!pageName.trim() || !pageSlug.trim() || isSaving}
            onClick={() => void handleSave()}
            className='rounded-md bg-ink px-3 py-1.5 text-xs font-medium text-white transition hover:bg-ink-muted disabled:opacity-50 select-none'
          >
            {isSaving ? 'Saving...' : 'Save Changes'}
          </button>
        </div>
      </div>
    </Modal>
  );
};

type PendingNavigation = { kind: 'page'; pageId: string } | { kind: 'back' };

const UnsavedChangesModal = ({
  open,
  leavingLabel,
  onCancel,
  onDiscard,
  onSave,
}: {
  open: boolean;
  leavingLabel: string;
  onCancel: () => void;
  onDiscard: () => void;
  onSave: () => Promise<void>;
}) => {
  const [isSaving, setIsSaving] = useState(false);

  const handleSave = async () => {
    setIsSaving(true);
    try {
      await onSave();
    } catch {
      toastStore.addToast({
        type: 'error',
        message: 'Could not save the changes. Please try again.',
      });
    } finally {
      setIsSaving(false);
    }
  };

  return (
    <Modal
      open={open}
      onClose={() => {
        if (!isSaving) onCancel();
      }}
      title='Unsaved changes'
    >
      <div className='flex flex-col gap-4'>
        <p className='text-sm text-ink-muted'>
          This page has changes that are not saved yet. They will be lost when{' '}
          {leavingLabel}.
        </p>
        <div className='flex justify-end gap-2 pt-1'>
          <button
            type='button'
            onClick={onCancel}
            disabled={isSaving}
            className='rounded-md border border-line bg-surface px-3 py-1.5 text-xs font-medium text-ink-muted transition hover:bg-highlight-soft disabled:opacity-50 select-none'
          >
            Cancel
          </button>
          <button
            type='button'
            onClick={onDiscard}
            disabled={isSaving}
            className='rounded-md border border-danger-border bg-danger-soft px-3 py-1.5 text-xs font-medium text-danger-strong transition hover:border-danger-strong disabled:opacity-50 select-none'
          >
            Discard changes
          </button>
          <button
            type='button'
            onClick={() => void handleSave()}
            disabled={isSaving}
            className='rounded-md bg-ink px-3 py-1.5 text-xs font-medium text-white transition hover:bg-ink-muted disabled:opacity-50 select-none'
          >
            {isSaving ? 'Saving...' : 'Save and continue'}
          </button>
        </div>
      </div>
    </Modal>
  );
};

const CanvasTopBar = () => {
  const canvasCtx = useStorefrontCanvasContext();
  const layoutCtx = useOptionalStorefrontLayoutContext();

  const {
    breakpoint: currentBreakpoint,
    setBreakpoint: onBreakpointChange,
    zoom,
    setZoom: onZoomChange,
    currentPageId,
    hasUnsavedChanges,
    saveLayout,
  } = canvasCtx;

  const canUndo = layoutCtx?.canUndo ?? canvasCtx.canUndo;
  const canRedo = layoutCtx?.canRedo ?? canvasCtx.canRedo;
  const undo = layoutCtx?.undo ?? canvasCtx.undo;
  const redo = layoutCtx?.redo ?? canvasCtx.redo;

  const { pathname, query, replace } = useRouter();
  const { currentRelease } = useVendorStorefrontContext();
  const [vpWidth, setVpWidth] = useState<number>(0);

  // Observe viewport width
  useEffect(() => {
    const observer = new ResizeObserver((entries) => {
      setVpWidth(entries[0].contentRect.width ?? window.innerWidth);
    });
    observer.observe(document.body);

    return () => observer.disconnect();
  }, []);

  // Watch for keystrokes
  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      const target = e.target as HTMLElement | null;
      if (
        target &&
        (target.tagName === 'INPUT' ||
          target.tagName === 'TEXTAREA' ||
          target.tagName === 'SELECT' ||
          target.isContentEditable)
      ) {
        return;
      }

      const isMod = e.ctrlKey || e.metaKey;
      if (!isMod) return;

      if (e.key.toLowerCase() === 'z' && !e.shiftKey) {
        if (!canUndo) return;
        e.preventDefault();
        undo();
      } else if (
        (e.key.toLowerCase() === 'z' && e.shiftKey) ||
        e.key.toLowerCase() === 'y'
      ) {
        if (!canRedo) return;
        e.preventDefault();
        redo();
      }
    };

    document.addEventListener('keydown', handleKeyDown);
    return () => {
      document.removeEventListener('keydown', handleKeyDown);
    };
  }, [canRedo, canUndo, redo, undo]);

  // Switching page or leaving the editor drops unsaved edits, so ask first
  const [pendingNavigation, setPendingNavigation] =
    useState<PendingNavigation | null>(null);

  useEffect(() => {
    if (!hasUnsavedChanges) return;
    const warnBeforeUnload = (e: BeforeUnloadEvent) => {
      e.preventDefault();
    };
    window.addEventListener('beforeunload', warnBeforeUnload);
    return () => window.removeEventListener('beforeunload', warnBeforeUnload);
  }, [hasUnsavedChanges]);

  const goToPage = useCallback(
    (pageId: string) => {
      if (!currentRelease) return;
      const nextPage = currentRelease.pages.find((l) => l.id === pageId)?.slug;
      if (!nextPage) return;
      void replace(
        {
          pathname,
          query: {
            ...query,
            page: nextPage,
          },
        },
        undefined,
        {
          shallow: true,
        },
      );
    },
    [currentRelease, pathname, query, replace],
  );

  const leaveEditor = useCallback(() => {
    const opener = window.opener;
    if (!opener) {
      void replace('/vendors/storefronts');
      return;
    }
    opener.open();
    window.close();
  }, [replace]);

  const runNavigation = useCallback(
    (navigation: PendingNavigation) => {
      if (navigation.kind === 'page') goToPage(navigation.pageId);
      else leaveEditor();
    },
    [goToPage, leaveEditor],
  );

  const requestNavigation = useCallback(
    (navigation: PendingNavigation) => {
      if (hasUnsavedChanges) setPendingNavigation(navigation);
      else runNavigation(navigation);
    },
    [hasUnsavedChanges, runNavigation],
  );

  const handlePageChange = useCallback(
    (pageId: string) => {
      if (pageId === currentPageId) return;
      requestNavigation({ kind: 'page', pageId });
    },
    [currentPageId, requestNavigation],
  );

  const handleBackClick = useCallback(() => {
    requestNavigation({ kind: 'back' });
  }, [requestNavigation]);

  const pages: Record<string, string> = [...(currentRelease?.pages ?? [])]
    .sort(
      (a, b) =>
        pageTypeRank(a.type) - pageTypeRank(b.type) ||
        a.name.localeCompare(b.name, 'vi'),
    )
    .reduce(
      (acc, page) => ({
        ...acc,
        [page.id]: page.name,
      }),
      {} as Record<string, string>,
    );

  const activePageId =
    (currentPageId && pages[currentPageId] ? currentPageId : null) ??
    currentRelease?.pages.find((l) => l.type === 'HOME')?.id ??
    currentRelease?.pages[0]?.id ??
    '';

  if (!currentRelease) return null;

  return (
    <div className='flex h-12 w-full shrink-0 items-center justify-between border-b border-line bg-surface px-4 z-20 shadow-sx'>
      <div className='flex items-center gap-3'>
        <button
          aria-label='Back to storefront'
          onClick={handleBackClick}
          className='inline-flex items-center gap-1 rounded-md border border-line px-2.5 py-1 text-xs font-medium text-ink-muted transition-colors hover:bg-highlight-soft hover:text-ink'
        >
          <Icon name='chevron-left' className='size-3.5' />
          <span>Back</span>
        </button>

        <div className='flex items-center gap-1 rounded-lg border border-line bg-surface-soft p-1'>
          {(Object.keys(BREAKPOINT_PRESETS) as DeviceBreakpointWithFluid[]).map(
            (bp) => (
              <button
                key={bp}
                disabled={vpWidth < Number(BREAKPOINT_PRESETS[bp].width) + 80}
                type='button'
                onClick={() => onBreakpointChange(bp)}
                className={`rounded-md px-2.5 py-1 text-xs font-medium transition-colors disabled:opacity-50 ${currentBreakpoint === bp ? 'bg-surface text-ink shadow-xs' : 'text-ink-muted not-disabled:hover:text-ink'} `}
              >
                {bp.charAt(0).toUpperCase() + bp.slice(1)}
              </button>
            ),
          )}
        </div>
      </div>

      <div className='flex items-center gap-3'>
        {/* Undo / Redo */}
        <div className='flex items-center gap-1'>
          <button
            type='button'
            aria-label='Undo'
            title='Undo (Ctrl+Z)'
            disabled={!canUndo}
            onClick={undo}
            className='inline-flex items-center justify-center rounded border border-line p-1.5 text-ink-muted transition-colors hover:bg-highlight-soft disabled:pointer-events-none disabled:opacity-40'
          >
            <Icon name='rotate-ccw' className='size-3.5' />
          </button>
          <button
            type='button'
            aria-label='Redo'
            title='Redo (Ctrl+Shift+Z)'
            disabled={!canRedo}
            onClick={redo}
            className='inline-flex items-center justify-center rounded border border-line p-1.5 text-ink-muted transition-colors hover:bg-highlight-soft disabled:pointer-events-none disabled:opacity-40'
          >
            <Icon name='rotate-cw' className='size-3.5' />
          </button>
        </div>

        {/* Page Select */}
        <PageSelect
          pages={pages}
          value={activePageId}
          onChange={handlePageChange}
        />
        <div className='flex items-center gap-1 text-xs text-ink-muted'>
          <button
            type='button'
            aria-label='Zoom out'
            onClick={() => onZoomChange(zoom - 0.1)}
            className='rounded border border-line px-2 py-0.5 hover:bg-highlight-soft'
          >
            -
          </button>
          <button
            type='button'
            aria-label='Reset zoom'
            title='Reset zoom (Ctrl+0)'
            disabled={zoom === 1}
            onClick={() => onZoomChange(1)}
            className='font-mono w-12 rounded px-1 py-0.5 text-center transition-colors hover:bg-surface-soft hover:text-ink disabled:pointer-events-none disabled:opacity-60'
          >
            {Math.round(zoom * 100)}%
          </button>
          <button
            type='button'
            aria-label='Zoom in'
            onClick={() => onZoomChange(zoom + 0.1)}
            className='rounded border border-line px-2 py-0.5 hover:bg-highlight-soft'
          >
            +
          </button>
        </div>
      </div>

      <UnsavedChangesModal
        open={pendingNavigation !== null}
        leavingLabel={
          pendingNavigation?.kind === 'back'
            ? 'leaving the editor'
            : 'switching pages'
        }
        onCancel={() => setPendingNavigation(null)}
        onDiscard={() => {
          const navigation = pendingNavigation;
          setPendingNavigation(null);
          if (navigation) runNavigation(navigation);
        }}
        onSave={async () => {
          const navigation = pendingNavigation;
          await saveLayout();
          setPendingNavigation(null);
          if (navigation) runNavigation(navigation);
        }}
      />
    </div>
  );
};

export default CanvasTopBar;
