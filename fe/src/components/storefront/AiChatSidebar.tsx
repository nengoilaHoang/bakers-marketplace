import ChatMarkdown from '@/components/ui/ChatMarkdown';
import Icon from '@/components/ui/Icon';
import Modal from '@/components/ui/Modal';
import type { StorefrontLayoutContextValue } from '@/hooks/storefront/StorefrontLayoutContext';
import useStorefrontCanvasContext from '@/hooks/storefront/useStorefrontCanvasContext';
import useStorefrontLayoutContext from '@/hooks/storefront/useStorefrontLayoutContext';
import useVendorStorefrontContext from '@/hooks/storefront/useVendorStorefrontContext';
import { toastStore } from '@/hooks/toastStore';
import { useDropdown } from '@/hooks/useDropdown';
import { cn } from '@/lib/cn';
import {
  deleteAiSession,
  getAiSessionMessages,
  getReleaseAiSessions,
  rejectAiPatch,
  sendAiChat,
  updateAiSessionTitle,
  type AiDesignSessionSummary,
  type AiHistoryMessagePayload,
  type SessionMessageRecord,
} from '@/services/ai';
import {
  createStorefrontReleasePage,
  deleteStorefrontPage,
  updateStorefrontPageMetadata,
} from '@/services/storefront';
import type { JsonValue, StorefrontPatch } from '@/types/ai';
import type { NewFlattenComponent } from '@/utils/flattenLayout';
import { useTranslations } from 'next-intl';
import {
  useCallback,
  useEffect,
  useMemo,
  useRef,
  useState,
  type KeyboardEvent,
} from 'react';
import ConfigInput from './config-sections/ConfigInput';
import ConfigLabel from './config-sections/ConfigLabel';
import TypeableSelect from './config-sections/inputs/TypeableSelect';

type AiChatSidebarProps = {
  open: boolean;
  onClose: () => void;
};

type PatchEntry = {
  messageId: string;
  patch: StorefrontPatch;
  applied: boolean;
  rejected: boolean;
};

const PatchActionCard = ({
  entry,
  onRevert,
}: {
  entry: PatchEntry;
  onRevert: () => void;
}) => {
  const t = useTranslations('storefront.aiChat');
  const { ref, isOpen, toggle, close } = useDropdown();
  const canRevert = LAYOUT_PATCH_OPS.has(entry.patch.op);

  return (
    <div className='relative flex items-center justify-between gap-2 rounded-lg border border-line bg-surface px-2.5 py-2'>
      <p
        className={cn(
          'min-w-0 flex-1 text-[11px] leading-snug text-ink',
          entry.rejected && 'text-ink-muted line-through',
        )}
      >
        {entry.patch.summary}
      </p>
      {canRevert && (
        <div ref={ref} className='relative shrink-0'>
          <button
            type='button'
            aria-label={t('patchActionsAria')}
            aria-expanded={isOpen}
            onClick={toggle}
            className='inline-flex size-6 items-center justify-center rounded-md text-ink-muted transition-colors hover:bg-highlight-soft hover:text-ink'
          >
            <Icon name='ellipsis-vertical' className='size-3.5' />
          </button>
          {isOpen && (
            <div className='absolute right-0 top-full z-20 mt-1 min-w-28 rounded-md border border-line bg-surface p-1 shadow-lg'>
              <button
                type='button'
                disabled={entry.rejected}
                onClick={() => {
                  close();
                  onRevert();
                }}
                className='flex w-full items-center rounded px-2.5 py-1.5 text-left text-[11px] font-medium text-ink transition-colors hover:bg-highlight-soft disabled:pointer-events-none disabled:opacity-50'
              >
                {entry.rejected ? t('reverted') : t('revert')}
              </button>
            </div>
          )}
        </div>
      )}
    </div>
  );
};

type ChatBubbleMessage = {
  id: string;
  role: 'USER' | 'ASSISTANT';
  content: string;
  patches?: PatchEntry[];
};

const LAYOUT_PATCH_OPS = new Set<StorefrontPatch['op']>([
  'insert_component',
  'update_component',
  'move_component',
  'delete_components',
]);

const PAGE_PATCH_OPS = new Set<StorefrontPatch['op']>([
  'create_page',
  'update_page_meta',
  'delete_page',
]);

const applyPagePatch = async (
  patch: StorefrontPatch,
  releaseId: string,
  pages: Array<{ id: string; type: string }>,
): Promise<boolean> => {
  switch (patch.op) {
    case 'create_page':
      await createStorefrontReleasePage(releaseId, {
        name: patch.payload.name,
        slug: patch.payload.slug,
        type: patch.payload.type,
        root: patch.payload.root as Parameters<
          typeof createStorefrontReleasePage
        >[1]['root'],
      });
      return true;
    case 'update_page_meta':
      await updateStorefrontPageMetadata(patch.pageId, {
        name: patch.payload.name,
        slug: patch.payload.slug,
      });
      return true;
    case 'delete_page': {
      const target = pages.find((p) => p.id === patch.pageId);
      if (target?.type === 'HOME') {
        throw new Error('Cannot delete the HOME page.');
      }
      await deleteStorefrontPage(patch.pageId);
      return true;
    }
    default:
      return false;
  }
};

const findParentComponentId = (
  components: StorefrontLayoutContextValue['state']['components'],
  targetId: string,
): string | null => {
  for (const component of Object.values(components)) {
    if (component.componentCategory === 'COMPOSITE') {
      if (component.children?.includes(targetId)) {
        return component.id;
      }
      if (component.slots) {
        for (const bp of ['desktop', 'tablet', 'mobile'] as const) {
          const slotMap = component.slots[bp];
          if (slotMap && Object.values(slotMap).includes(targetId)) {
            return component.id;
          }
        }
      }
    } else if (
      component.componentCategory === 'REPEATER' &&
      component.itemTemplate === targetId
    ) {
      return component.id;
    }
  }
  return null;
};

function applyLayoutPatch(
  patch: StorefrontPatch,
  layoutCtx: StorefrontLayoutContextValue,
): boolean {
  switch (patch.op) {
    case 'insert_component':
      layoutCtx.addNewComponent(
        patch.targetParentId,
        patch.component as unknown as NewFlattenComponent,
        patch.breakpoint,
        patch.slot,
        true,
      );
      return true;
    case 'update_component': {
      // Non-responsive string fields break if bp wraps them into { desktop: value }
      const isNonResponsive =
        patch.pathname === 'config.content.body' ||
        patch.pathname === 'config.label' ||
        patch.pathname === 'config.url' ||
        patch.pathname === 'config.altText';
      layoutCtx.updateComponent(
        patch.targetComponentId,
        patch.pathname,
        patch.value,
        isNonResponsive ? undefined : (patch.bp ?? undefined),
      );
      return true;
    }
    case 'move_component':
      layoutCtx.moveComponent(
        patch.breakpoint,
        patch.sourceParentId,
        patch.sourceSlot,
        patch.targetParentId,
        patch.targetSlot,
      );
      return true;
    case 'delete_components': {
      for (const targetId of patch.deleteIds) {
        const parentId = findParentComponentId(
          layoutCtx.state.components,
          targetId,
        );
        if (parentId) {
          layoutCtx.removeComponent(parentId, targetId);
        }
      }
      return true;
    }
    default:
      return false;
  }
}

const EditSessionTitleModal = ({
  session,
  open,
  onClose,
  onSaved,
}: {
  session: AiDesignSessionSummary;
  open: boolean;
  onClose: () => void;
  onSaved: () => Promise<void>;
}) => {
  const t = useTranslations('storefront.aiChat');
  const [title, setTitle] = useState(session.title);
  const [isSaving, setIsSaving] = useState(false);

  const handleSave = async () => {
    const trimmed = title.trim();
    if (!trimmed || isSaving) return;
    if (trimmed === session.title) {
      onClose();
      return;
    }

    setIsSaving(true);
    try {
      await updateAiSessionTitle(session.id, trimmed);
      await onSaved();
      onClose();
      toastStore.addToast({
        type: 'success',
        message: t('titleUpdated'),
      });
    } catch (err) {
      toastStore.addToast({
        type: 'error',
        message:
          err instanceof Error ? err.message : t('titleUpdateFailed'),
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
      title={t('renameTitle')}
      size='content'
    >
      <div className='flex flex-col gap-4'>
        <div className='flex flex-col gap-1.5'>
          <ConfigLabel
            label={t('sessionTitleLabel')}
            forId='edit-ai-session-title'
            size='md'
          />
          <ConfigInput
            id='edit-ai-session-title'
            name='title'
            inputType='text'
            currentValue={title}
            onValueChange={(val) => setTitle(val)}
          />
        </div>

        <div className='flex justify-end gap-2 pt-1'>
          <button
            type='button'
            onClick={onClose}
            disabled={isSaving}
            className='rounded-md border border-line bg-surface px-3 py-1.5 text-xs font-medium text-ink-muted transition hover:bg-highlight-soft disabled:opacity-50 select-none'
          >
            {t('cancel')}
          </button>
          <button
            type='button'
            disabled={!title.trim() || isSaving}
            onClick={() => void handleSave()}
            className='rounded-md bg-ink px-3 py-1.5 text-xs font-medium text-white transition hover:bg-ink-muted disabled:opacity-50 select-none'
          >
            {isSaving ? t('saving') : t('saveChanges')}
          </button>
        </div>
      </div>
    </Modal>
  );
};

const NEW_CHAT_OPTION_KEY = '__new__';

const SessionSelect = ({
  sessions,
  value,
  onChange,
  onNewChat,
  onSessionsChanged,
  onSessionDeleted,
}: {
  sessions: AiDesignSessionSummary[];
  value: string;
  onChange: (sessionId: string) => void;
  onNewChat: () => void;
  onSessionsChanged: () => Promise<void>;
  onSessionDeleted: (sessionId: string) => void;
}) => {
  const [editingSession, setEditingSession] =
    useState<AiDesignSessionSummary | null>(null);
  const [deletingId, setDeletingId] = useState<string | null>(null);
  const t = useTranslations('storefront.aiChat');
  const { ref, isOpen, toggle, close } = useDropdown();

  const handleDelete = async (session: AiDesignSessionSummary) => {
    if (deletingId) return;
    setDeletingId(session.id);
    try {
      await deleteAiSession(session.id);
      onSessionDeleted(session.id);
      await onSessionsChanged();
      toastStore.addToast({
        type: 'success',
        message: t('sessionDeleted'),
      });
    } catch (err) {
      toastStore.addToast({
        type: 'error',
        message:
          err instanceof Error ? err.message : t('sessionDeleteFailed'),
      });
    } finally {
      setDeletingId(null);
    }
  };

  const options = useMemo(
    () =>
      sessions.reduce(
        (acc, s) => ({
          ...acc,
          [s.id]: s.title,
        }),
        { [NEW_CHAT_OPTION_KEY]: t('newChat') } as Record<string, string>,
      ),
    [sessions, t],
  );

  return (
    <div ref={ref} className='w-full'>
      <TypeableSelect
        id='ai-session-select'
        name='aiSessionSelect'
        isOpen={isOpen}
        onValueChange={(nextValue) => {
          if (nextValue === NEW_CHAT_OPTION_KEY) {
            onNewChat();
          } else {
            onChange(nextValue);
          }
          close();
        }}
        currentValue={value || NEW_CHAT_OPTION_KEY}
        options={options}
        onOpenChange={(nextOpen) => {
          if (!nextOpen) close();
          else if (!isOpen) toggle();
        }}
        isTypeable={false}
        showKey={false}
        renderOptionAction={(sessionId, label) => {
          if (sessionId === NEW_CHAT_OPTION_KEY) return null;
          const target = sessions.find((s) => s.id === sessionId);
          return (
            <div className='flex items-center gap-0.5'>
              <button
                type='button'
                onClick={(e) => {
                  e.stopPropagation();
                  if (!target) return;
                  close();
                  setEditingSession(target);
                }}
                title={t('renameAria', { name: label })}
                aria-label={t('renameAria', { name: label })}
                className='rounded p-1 text-ink-subtle transition hover:bg-highlight hover:text-ink'
              >
                <Icon name='edit' className='size-3.5' />
              </button>
              <button
                type='button'
                disabled={deletingId === sessionId}
                onClick={(e) => {
                  e.stopPropagation();
                  if (!target) return;
                  void handleDelete(target);
                }}
                title={t('deleteAria', { name: label })}
                aria-label={t('deleteAria', { name: label })}
                className='rounded p-1 text-ink-subtle transition hover:bg-red-50 hover:text-red-600 disabled:opacity-40'
              >
                <Icon name='trash' className='size-3.5' />
              </button>
            </div>
          );
        }}
        footer={
          <button
            type='button'
            onClick={(e) => {
              e.preventDefault();
              close();
              onNewChat();
            }}
            className='flex w-full items-center gap-1.5 px-2.5 py-1.5 text-left font-medium text-ink hover:bg-surface-soft transition-colors cursor-pointer'
          >
            <Icon name='plus' className='size-3.5' />
            <span>{t('newChat')}</span>
          </button>
        }
      />

      {editingSession && (
        <EditSessionTitleModal
          key={editingSession.id}
          session={editingSession}
          open={Boolean(editingSession)}
          onClose={() => setEditingSession(null)}
          onSaved={onSessionsChanged}
        />
      )}
    </div>
  );
};

const AiChatSidebar = ({ open, onClose }: AiChatSidebarProps) => {
  const t = useTranslations('storefront.aiChat');
  const { currentRelease, revalidatePages } = useVendorStorefrontContext();
  const layoutCtx = useStorefrontLayoutContext();
  const { state: layoutState } = layoutCtx;
  const { breakpoint, selectedComponentId, selectComponent, setPanelOpen } =
    useStorefrontCanvasContext();

  useEffect(() => {
    setPanelOpen('aiChat', open);
    return () => setPanelOpen('aiChat', false);
  }, [open, setPanelOpen]);
  const selectedComponent = selectedComponentId
    ? (layoutState.components[selectedComponentId] ?? null)
    : null;
  const [sessions, setSessions] = useState<AiDesignSessionSummary[]>([]);
  const [activeSessionId, setActiveSessionId] = useState('');
  const [messages, setMessages] = useState<ChatBubbleMessage[]>([]);
  const [history, setHistory] = useState<AiHistoryMessagePayload[]>([]);
  const [input, setInput] = useState('');
  const [isSending, setIsSending] = useState(false);
  const [isLoadingSession, setIsLoadingSession] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const endRef = useRef<HTMLDivElement | null>(null);

  const fetchSessions = useCallback(async () => {
    if (!currentRelease?.id) {
      setSessions([]);
      return;
    }
    try {
      const list = await getReleaseAiSessions(currentRelease.id);
      setSessions(list);
    } catch (err) {
      console.error('Failed to load AI sessions:', err);
    }
  }, [currentRelease]);

  useEffect(() => {
    if (open && currentRelease?.id) {
      queueMicrotask(() => void fetchSessions());
    }
  }, [open, currentRelease?.id, fetchSessions]);

  useEffect(() => {
    queueMicrotask(() => {
      setActiveSessionId('');
      setMessages([]);
      setHistory([]);
      setError(null);
    });
  }, [currentRelease?.id]);

  useEffect(() => {
    endRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [messages, isSending]);

  const buildBubblesFromSessionMessages = (
    records: SessionMessageRecord[],
  ): ChatBubbleMessage[] => {
    const bubbles: ChatBubbleMessage[] = [];
    let pendingPatches: PatchEntry[] = [];

    const flushPendingPatches = () => {
      if (pendingPatches.length === 0) return;
      bubbles.push({
        id: crypto.randomUUID(),
        role: 'ASSISTANT',
        content:
          pendingPatches.length === 1
            ? pendingPatches[0].patch.summary
            : `Proposed ${pendingPatches.length} changes:`,
        patches: pendingPatches,
      });
      pendingPatches = [];
    };

    for (const rec of records) {
      if (rec.sender === 'USER') {
        flushPendingPatches();
        bubbles.push({
          id: rec.id,
          role: 'USER',
          content: rec.content,
        });
      } else if (rec.proposedPatch) {
        pendingPatches.push({
          messageId: rec.id,
          patch: rec.proposedPatch,
          applied: Boolean(rec.isAccepted),
          rejected: rec.isAccepted === false,
        });
      } else if (
        rec.sender === 'ASSISTANT' &&
        !rec.toolCalls &&
        rec.content.trim().length > 0
      ) {
        bubbles.push({
          id: rec.id,
          role: 'ASSISTANT',
          content: rec.content,
          patches: pendingPatches.length > 0 ? pendingPatches : undefined,
        });
        pendingPatches = [];
      }
    }

    flushPendingPatches();
    return bubbles;
  };

  const handleSelectSession = async (sessionId: string) => {
    setActiveSessionId(sessionId);
    setMessages([]);
    setHistory([]);
    setError(null);
    setIsLoadingSession(true);

    try {
      const records = await getAiSessionMessages(sessionId);
      setHistory(
        records.map((rec) => ({
          id: rec.id,
          sender: rec.sender,
          content: rec.content ?? '',
          toolCalls: rec.toolCalls ?? null,
          toolCallId: rec.toolCallId ?? null,
          toolName: rec.toolName ?? null,
          toolResult: rec.toolResult ?? null,
        })),
      );
      setMessages(buildBubblesFromSessionMessages(records));
    } catch (err) {
      setError(
        err instanceof Error ? err.message : t('loadSessionFailed'),
      );
    } finally {
      setIsLoadingSession(false);
    }
  };

  const handleNewChat = () => {
    setActiveSessionId('');
    setMessages([]);
    setHistory([]);
    setError(null);
  };

  const handleSend = async () => {
    const trimmed = input.trim();
    if (!trimmed || isSending) return;
    if (!currentRelease?.id) {
      setError(t('missingRelease'));
      return;
    }

    const userMsg: AiHistoryMessagePayload = {
      id: crypto.randomUUID(),
      sender: 'USER',
      content: trimmed,
    };
    const nextHistory = [...history, userMsg];

    setInput('');
    setError(null);
    setHistory(nextHistory);
    setMessages((prev) => [
      ...prev,
      { id: crypto.randomUUID(), role: 'USER', content: trimmed },
    ]);
    setIsSending(true);

    const context: Record<string, JsonValue> = {
      releaseId: currentRelease.id,
      pageId: layoutState.id,
      pageType: layoutState.type,
      breakpoint: breakpoint === 'fluid' ? 'desktop' : breakpoint,
      selectedComponentId,
      rootId: layoutState.rootId,
      components: layoutState.components as unknown as JsonValue,
      themeSettings: currentRelease.themeSettings as unknown as JsonValue,
      pages: currentRelease.pages.map(({ id, name, slug, type }) => ({
        id,
        name,
        slug,
        type,
      })) as unknown as JsonValue,
    };

    try {
      const generated = await sendAiChat(
        activeSessionId
          ? { sessionId: activeSessionId, messages: nextHistory, context }
          : { releaseId: currentRelease.id, messages: nextHistory, context },
      );

      if (!activeSessionId) {
        const newSessionId = generated.find((m) => m.sessionId)?.sessionId;
        if (newSessionId) {
          setActiveSessionId(newSessionId);
        }
        void fetchSessions();
      }

      const returnedHistory: AiHistoryMessagePayload[] = generated.map(
        (msg) => ({
          id: msg.id,
          sender: msg.sender,
          content: msg.content ?? '',
          toolCalls: msg.toolCalls ?? null,
          toolCallId: msg.toolCallId ?? null,
          toolName: msg.toolName ?? null,
          toolResult: msg.toolResult ?? null,
        }),
      );

      setHistory((prev) => [...prev, ...returnedHistory]);

      const patchMessages = generated.filter(
        (msg) => msg.proposedPatch != null,
      );

      const patchEntries: PatchEntry[] = [];
      let needsPageRevalidate = false;
      for (const pm of patchMessages) {
        const patch = pm.proposedPatch!;
        let applied = false;
        if (LAYOUT_PATCH_OPS.has(patch.op)) {
          applied = applyLayoutPatch(patch, layoutCtx);
        } else if (PAGE_PATCH_OPS.has(patch.op)) {
          try {
            applied = await applyPagePatch(
              patch,
              currentRelease.id,
              currentRelease.pages,
            );
            if (applied) {
              needsPageRevalidate = true;
            }
          } catch (pageErr) {
            toastStore.addToast({
              type: 'error',
              message:
                pageErr instanceof Error
                  ? pageErr.message
                  : t('patchApplyFailed', { op: patch.op }),
            });
          }
        }
        patchEntries.push({
          messageId: pm.id,
          patch,
          applied,
          rejected: false,
        });
      }

      if (needsPageRevalidate) {
        await revalidatePages();
      }

      const appliedCount = patchEntries.filter((e) => e.applied).length;
      if (appliedCount > 0) {
        toastStore.addToast({
          type: 'success',
          message:
            appliedCount === 1
              ? t('patchAppliedSingle')
              : t('patchAppliedMultiple', { count: appliedCount }),
        });
      }

      const visibleReplies = generated.filter(
        (msg) =>
          msg.sender === 'ASSISTANT' &&
          !msg.toolCalls &&
          msg.content.trim().length > 0,
      );

      if (visibleReplies.length > 0) {
        setMessages((prev) => [
          ...prev,
          ...visibleReplies.map((msg, idx) => ({
            id: msg.id,
            role: 'ASSISTANT' as const,
            content: msg.content,
            patches:
              idx === visibleReplies.length - 1 ? patchEntries : undefined,
          })),
        ]);
      } else if (patchEntries.length > 0) {
        setMessages((prev) => [
          ...prev,
          {
            id: crypto.randomUUID(),
            role: 'ASSISTANT' as const,
            content:
              patchEntries.length === 1
                ? patchEntries[0].patch.summary
                : `Proposed ${patchEntries.length} changes:`,
            patches: patchEntries,
          },
        ]);
      }
    } catch (err) {
      setError(err instanceof Error ? err.message : t('sendFailed'));
    } finally {
      setIsSending(false);
    }
  };

  const handleRevertPatch = async (
    bubbleId: string,
    patchMessageId: string,
    wasApplied: boolean,
  ) => {
    try {
      await rejectAiPatch(patchMessageId);

      if (wasApplied && layoutCtx.canUndo) {
        layoutCtx.undo();
      }

      setMessages((prev) =>
        prev.map((m) =>
          m.id === bubbleId
            ? {
                ...m,
                patches: m.patches?.map((p) =>
                  p.messageId === patchMessageId
                    ? { ...p, applied: false, rejected: true }
                    : p,
                ),
              }
            : m,
        ),
      );
      toastStore.addToast({
        type: 'success',
        message: wasApplied ? t('patchReverted') : t('patchRejected'),
      });
    } catch (err) {
      toastStore.addToast({
        type: 'error',
        message: err instanceof Error ? err.message : t('patchRevertFailed'),
      });
    }
  };

  const handleKeyDown = (e: KeyboardEvent<HTMLTextAreaElement>) => {
    if (e.key === 'Enter' && !e.shiftKey) {
      e.preventDefault();
      void handleSend();
    }
  };

  return (
    <aside
      aria-label={t('title')}
      aria-hidden={!open}
      className={cn(
        'absolute top-0 bottom-0 right-0 z-50 min-w-0 w-90 max-w-full flex flex-col border-l border-line bg-surface shadow-xl transition-transform duration-200 ease-out',
        open ? 'translate-x-0' : 'pointer-events-none translate-x-full',
      )}
    >
      <div className='flex h-12 shrink-0 items-center justify-between gap-2 border-b border-line px-4'>
        <div className='flex shrink-0 items-center gap-2 whitespace-nowrap text-sm font-medium text-ink'>
          <Icon name='message' className='size-4 shrink-0 text-ink-muted' />
          <span>{t('title')}</span>
        </div>
        {/* Past sessions dropdown */}
        {sessions.length > 0 && (
          <div className='min-w-0 pl-10 flex-1'>
            <SessionSelect
              sessions={sessions}
              value={activeSessionId}
              onChange={(sessionId) => void handleSelectSession(sessionId)}
              onNewChat={handleNewChat}
              onSessionsChanged={fetchSessions}
              onSessionDeleted={(deletedId) => {
                if (activeSessionId === deletedId) {
                  handleNewChat();
                }
              }}
            />
          </div>
        )}
        <button
          type='button'
          aria-label={t('closeAria')}
          onClick={onClose}
          className='inline-flex shrink-0 items-center justify-center rounded-md p-1 text-ink-muted transition-colors hover:bg-highlight-soft hover:text-ink'
        >
          <Icon name='close' className='size-4' />
        </button>
      </div>

      {/* Message list */}
      <div className='flex flex-1 flex-col gap-3 overflow-y-auto p-4'>
        {messages.length === 0 && !isSending && (
          <p className='my-auto text-center text-xs text-ink-muted'>
            {t('emptyPrompt')}
          </p>
        )}

        {messages.map((msg) => (
          <div
            key={msg.id}
            className={cn(
              'flex w-full',
              msg.role === 'USER' ? 'justify-end' : 'justify-start',
            )}
          >
            <div
              className={cn(
                'max-w-[85%] wrap-break-word rounded-2xl px-3.5 py-2 text-xs leading-relaxed',
                msg.role === 'USER'
                  ? 'whitespace-pre-wrap rounded-br-sm bg-ink text-white'
                  : 'rounded-bl-sm border border-line bg-surface-soft text-ink',
              )}
            >
              {msg.role === 'USER' ? (
                msg.content
              ) : (
                <ChatMarkdown content={msg.content} />
              )}
              {msg.patches && msg.patches.length > 0 && (
                <div className='mt-2 flex flex-col gap-2'>
                  {msg.patches.map((entry) => (
                    <PatchActionCard
                      key={entry.messageId}
                      entry={entry}
                      onRevert={() =>
                        void handleRevertPatch(
                          msg.id,
                          entry.messageId,
                          entry.applied,
                        )
                      }
                    />
                  ))}
                </div>
              )}
            </div>
          </div>
        ))}

        {(isSending || isLoadingSession) && (
          <div className='flex justify-start'>
            <div
              role='status'
              aria-label={
                isLoadingSession ? t('loadingSessionAria') : t('thinkingAria')
              }
              className='flex items-center gap-1 rounded-2xl rounded-bl-sm border border-line bg-surface-soft px-3.5 py-2.5'
            >
              {[0, 200, 400].map((delay) => (
                <span
                  key={delay}
                  className='size-1.5 rounded-full'
                  style={{
                    animation: 'ai-dot-color 1.2s infinite ease-in-out',
                    animationDelay: `${delay}ms`,
                  }}
                />
              ))}
            </div>
          </div>
        )}

        {error && (
          <div className='rounded-lg border border-red-200 bg-red-50 px-3 py-2 text-xs text-red-700'>
            {error}
          </div>
        )}

        <div ref={endRef} />
      </div>

      {/* Input bar */}
      <div className='shrink-0 border-t border-line p-3'>
        {selectedComponent && (
          <div className='mb-2 flex items-center justify-between gap-2 rounded-md border border-line bg-surface-soft px-2.5 py-1.5 text-[11px]'>
            <div className='flex min-w-0 items-center gap-1.5'>
              <span className='shrink-0 rounded bg-highlight px-1.5 py-0.5 font-mono text-[10px] font-medium text-ink-muted'>
                {selectedComponent.componentType}
              </span>
              <span className='truncate font-medium text-ink'>
                {selectedComponent.name}
              </span>
            </div>
            <button
              type='button'
              aria-label={t('clearSelectedAria')}
              onClick={() => selectComponent(null)}
              className='inline-flex shrink-0 items-center justify-center rounded p-0.5 text-ink-muted transition-colors hover:bg-highlight hover:text-ink'
            >
              <Icon name='close' className='size-3' />
            </button>
          </div>
        )}
        <div className='flex items-end gap-2'>
          <textarea
            rows={1}
            value={input}
            onChange={(e) => setInput(e.target.value)}
            onKeyDown={handleKeyDown}
            disabled={isSending}
            placeholder={t('placeholder')}
            className='max-h-32 min-h-9 flex-1 resize-none rounded-lg border border-line bg-page px-3 py-2 text-xs text-ink placeholder:text-ink-muted focus:border-ink focus:outline-none disabled:opacity-50'
          />
          <button
            type='button'
            onClick={() => void handleSend()}
            disabled={!input.trim() || isSending}
            className='inline-flex h-9 shrink-0 items-center justify-center rounded-lg bg-ink px-3 text-xs font-medium text-white transition-colors hover:bg-ink-muted disabled:pointer-events-none disabled:opacity-40'
          >
            <Icon name='send' className='size-4' />
          </button>
        </div>
      </div>
    </aside>
  );
};

export default AiChatSidebar;
