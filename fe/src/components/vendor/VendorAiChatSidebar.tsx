import BarChart from '@/components/statistics/BarChart';
import BreakdownList from '@/components/statistics/BreakdownList';
import ConfigInput from '@/components/storefront/config-sections/ConfigInput';
import ConfigLabel from '@/components/storefront/config-sections/ConfigLabel';
import TypeableSelect from '@/components/storefront/config-sections/inputs/TypeableSelect';
import ChatMarkdown from '@/components/ui/ChatMarkdown';
import Icon from '@/components/ui/Icon';
import Modal from '@/components/ui/Modal';
import VendorStorefrontContext from '@/hooks/storefront/VendorStorefrontContext';
import { toastStore } from '@/hooks/toastStore';
import { useDropdown } from '@/hooks/useDropdown';
import { vendorAiChatStore } from '@/hooks/vendor/vendorAiChatStore';
import { cn } from '@/lib/cn';
import {
  deleteAiSession,
  getAiSessionMessages,
  getStorefrontAiSessions,
  sendVendorAiChat,
  updateAiSessionTitle,
  type AiChatSessionSummary,
  type AiHistoryMessagePayload,
} from '@/services/ai';
import { getMyStorefront } from '@/services/storefront';
import { useTranslations } from 'next-intl';
import Link from 'next/link';
import { useRouter } from 'next/router';
import {
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useRef,
  useState,
  useSyncExternalStore,
  type KeyboardEvent,
} from 'react';

type VendorBarChartSpec = {
  kind: 'bar';
  title: string;
  bucket?: 'day' | 'month';
  valueUnit?: 'vnd' | 'count';
  points?: Array<{ period: string; amount: number; orderCount: number }>;
  items?: Array<{
    key: string;
    label: string;
    value: number;
    display?: string | null;
  }>;
};

type VendorBreakdownChartSpec = {
  kind: 'breakdown';
  title: string;
  valueUnit?: 'vnd' | 'count';
  items: Array<{
    key: string;
    label: string;
    value: number;
    display?: string | null;
  }>;
};

type VendorChartSpec = VendorBarChartSpec | VendorBreakdownChartSpec;

type VendorChatAction = {
  label: string;
  href: string;
};

type VendorChatBubble = {
  id: string;
  role: 'USER' | 'ASSISTANT';
  content: string;
  charts?: VendorChartSpec[];
  actions?: VendorChatAction[];
  cancelled?: boolean;
};

const CANCELLED_MESSAGE_CONTENT = '[CANCELLED]';

const MAX_SINGLE_PRODUCT_ACTIONS = 3;

type ToolResultMessage = {
  sender?: string;
  toolName?: string | null;
  toolResult?: unknown;
};

function isSuccessfulToolResult(
  msg: ToolResultMessage,
): msg is ToolResultMessage & { toolResult: Record<string, unknown> } {
  return (
    msg.sender === 'TOOL' &&
    Boolean(msg.toolResult) &&
    typeof msg.toolResult === 'object' &&
    !('error' in (msg.toolResult as Record<string, unknown>))
  );
}

function extractToolActions(
  toolMessages: ToolResultMessage[],
  labels: {
    viewProduct: string;
    viewProductNamed: (name: string) => string;
    viewProducts: string;
    viewStock: string;
  },
): VendorChatAction[] {
  const actionsByHref = new Map<string, VendorChatAction>();
  let singleProductCount = 0;

  const addAction = (href: string, label: string) => {
    if (!actionsByHref.has(href)) {
      actionsByHref.set(href, { href, label });
    }
  };

  for (const msg of toolMessages) {
    if (!isSuccessfulToolResult(msg)) continue;
    const res = msg.toolResult;

    if (
      (msg.toolName === 'create_product' ||
        msg.toolName === 'update_product') &&
      typeof res.id === 'string'
    ) {
      singleProductCount += 1;
      const title =
        typeof res.title === 'string' && res.title.trim().length > 0
          ? res.title.trim()
          : null;
      addAction(
        `/vendors/products/${res.id}`,
        title ? labels.viewProductNamed(title) : labels.viewProduct,
      );
    } else if (
      msg.toolName === 'update_product_stock' &&
      typeof res.productId === 'string'
    ) {
      addAction(`/vendors/stocks/${res.productId}`, labels.viewStock);
    } else if (
      msg.toolName === 'bulk_create_products' ||
      msg.toolName === 'bulk_update_products' ||
      msg.toolName === 'bulk_delete_products' ||
      (msg.toolName === 'delete_product' && Boolean(res.deleted))
    ) {
      addAction('/vendors/products', labels.viewProducts);
    }
  }

  if (singleProductCount > MAX_SINGLE_PRODUCT_ACTIONS) {
    const filtered = Array.from(actionsByHref.values()).filter(
      (a) => !a.href.startsWith('/vendors/products/'),
    );
    if (!filtered.some((a) => a.href === '/vendors/products')) {
      filtered.unshift({
        href: '/vendors/products',
        label: labels.viewProducts,
      });
    }
    return filtered;
  }

  return Array.from(actionsByHref.values());
}

async function refreshAffectedRouteIfActive(
  toolMessages: ToolResultMessage[],
  router: ReturnType<typeof useRouter>,
): Promise<void> {
  const currentPath = router.asPath.split(/[?#]/)[0];
  let touchedProducts = false;
  let touchedStocks = false;
  const affectedProductIds = new Set<string>();
  const deletedProductIds = new Set<string>();

  for (const msg of toolMessages) {
    if (!isSuccessfulToolResult(msg)) continue;
    const res = msg.toolResult;
    if (
      msg.toolName === 'create_product' ||
      msg.toolName === 'update_product'
    ) {
      touchedProducts = true;
      if (typeof res.id === 'string') affectedProductIds.add(res.id);
    } else if (
      msg.toolName === 'bulk_create_products' ||
      msg.toolName === 'bulk_update_products'
    ) {
      touchedProducts = true;
      if (msg.toolName === 'bulk_update_products') touchedStocks = true;
    } else if (msg.toolName === 'update_product_stock') {
      touchedStocks = true;
      if (typeof res.productId === 'string') {
        affectedProductIds.add(res.productId);
      }
    } else if (msg.toolName === 'delete_product' && res.deleted) {
      touchedProducts = true;
      if (typeof res.id === 'string') deletedProductIds.add(res.id);
    } else if (msg.toolName === 'bulk_delete_products') {
      touchedProducts = true;
      if (Array.isArray(res.deletedIds)) {
        for (const id of res.deletedIds) {
          if (typeof id === 'string') deletedProductIds.add(id);
        }
      }
    }
  }

  // If the vendor is currently viewing a product they just deleted, redirect to the catalog list to avoid a 404.
  for (const deletedId of deletedProductIds) {
    if (
      currentPath === `/vendors/products/${deletedId}` ||
      currentPath === `/vendors/products/${deletedId}/edit`
    ) {
      await router.replace('/vendors/products');
      return;
    }
  }

  const onProductList =
    currentPath === '/vendors/products' ||
    currentPath === '/vendors/products/search';
  const onAffectedProductDetail = Array.from(affectedProductIds).some(
    (id) =>
      currentPath === `/vendors/products/${id}` ||
      currentPath === `/vendors/products/${id}/edit`,
  );
  const onStockList = currentPath === '/vendors/stocks';
  const onAffectedStockDetail = Array.from(affectedProductIds).some(
    (id) => currentPath === `/vendors/stocks/${id}`,
  );

  if (
    (touchedProducts && (onProductList || onAffectedProductDetail)) ||
    (touchedStocks && (onStockList || onAffectedStockDetail))
  ) {
    await router.replace(router.asPath);
  }
}

function parseChartItems(rawItems: unknown[]) {
  return rawItems.map((item, idx) => {
    const it = (item ?? {}) as Record<string, unknown>;
    return {
      key: String(it.key ?? `item-${idx}`),
      label: String(it.label ?? ''),
      value: Number(it.value ?? 0),
      display: typeof it.display === 'string' ? it.display : null,
    };
  });
}

function parseChartSpec(raw: unknown): VendorChartSpec | null {
  if (!raw || typeof raw !== 'object') return null;
  const obj = raw as Record<string, unknown>;
  if (obj.kind === 'bar') {
    if (Array.isArray(obj.points)) {
      return {
        kind: 'bar',
        title: typeof obj.title === 'string' ? obj.title : '',
        bucket: obj.bucket === 'month' ? 'month' : 'day',
        valueUnit: obj.valueUnit === 'count' ? 'count' : 'vnd',
        points: obj.points.map((p) => {
          const pt = (p ?? {}) as Record<string, unknown>;
          return {
            period: String(pt.period ?? ''),
            amount: Number(pt.amount ?? 0),
            orderCount: Number(pt.orderCount ?? 0),
          };
        }),
      };
    }
    if (Array.isArray(obj.items)) {
      return {
        kind: 'bar',
        title: typeof obj.title === 'string' ? obj.title : '',
        valueUnit: obj.valueUnit === 'count' ? 'count' : 'vnd',
        items: parseChartItems(obj.items),
      };
    }
  }
  if (obj.kind === 'breakdown' && Array.isArray(obj.items)) {
    return {
      kind: 'breakdown',
      title: typeof obj.title === 'string' ? obj.title : '',
      valueUnit: obj.valueUnit === 'count' ? 'count' : 'vnd',
      items: parseChartItems(obj.items),
    };
  }
  return null;
}

const formatChartValue = (value: number, unit?: 'vnd' | 'count') =>
  unit === 'count'
    ? value.toLocaleString('vi-VN')
    : `${Math.round(value).toLocaleString('vi-VN')} ₫`;

const NEW_CHAT_OPTION_KEY = '__new__';

const RenameSessionModal = ({
  session,
  open,
  onClose,
  onSaved,
}: {
  session: AiChatSessionSummary;
  open: boolean;
  onClose: () => void;
  onSaved: () => Promise<void>;
}) => {
  const t = useTranslations('vendor.aiChat');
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
        message: err instanceof Error ? err.message : t('titleUpdateFailed'),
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
            forId='edit-vendor-ai-session-title'
            size='md'
          />
          <ConfigInput
            id='edit-vendor-ai-session-title'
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
            className='border-line bg-surface text-ink-muted hover:bg-highlight-soft rounded-media border px-3 py-1.5 text-meta font-medium transition select-none disabled:opacity-50'
          >
            {t('cancel')}
          </button>
          <button
            type='button'
            disabled={!title.trim() || isSaving}
            onClick={() => void handleSave()}
            className='bg-ink hover:bg-ink-muted rounded-media px-3 py-1.5 text-meta font-medium text-on-primary transition select-none disabled:opacity-50'
          >
            {isSaving ? t('saving') : t('saveChanges')}
          </button>
        </div>
      </div>
    </Modal>
  );
};

const VendorSessionSelect = ({
  sessions,
  value,
  onChange,
  onNewChat,
  onSessionsChanged,
  onSessionDeleted,
}: {
  sessions: AiChatSessionSummary[];
  value: string;
  onChange: (sessionId: string) => void;
  onNewChat: () => void;
  onSessionsChanged: () => Promise<void>;
  onSessionDeleted: (sessionId: string) => void;
}) => {
  const t = useTranslations('vendor.aiChat');
  const { ref, isOpen, toggle, close } = useDropdown();
  const [editingSession, setEditingSession] =
    useState<AiChatSessionSummary | null>(null);
  const [deletingId, setDeletingId] = useState<string | null>(null);

  const handleDelete = async (target: AiChatSessionSummary) => {
    if (deletingId) return;
    setDeletingId(target.id);
    try {
      await deleteAiSession(target.id);
      onSessionDeleted(target.id);
      await onSessionsChanged();
      toastStore.addToast({
        type: 'success',
        message: t('sessionDeleted'),
      });
    } catch (err) {
      toastStore.addToast({
        type: 'error',
        message: err instanceof Error ? err.message : t('sessionDeleteFailed'),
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
        id='vendor-ai-session-select'
        name='vendorAiSessionSelect'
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
                className='text-ink-subtle hover:bg-highlight hover:text-ink rounded-tick p-1 transition'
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
                className='text-ink-subtle rounded-tick p-1 transition hover:bg-danger-soft hover:text-danger disabled:opacity-40'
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
            className='text-ink hover:bg-surface-soft flex w-full cursor-pointer items-center gap-1.5 px-2.5 py-1.5 text-left font-medium transition-colors'
          >
            <Icon name='plus' className='size-3.5' />
            <span>{t('newChat')}</span>
          </button>
        }
      />

      {editingSession && (
        <RenameSessionModal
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

export default function VendorAiChatSidebar() {
  const router = useRouter();

  const t = useTranslations('vendor.aiChat');
  const open = useSyncExternalStore(
    vendorAiChatStore.subscribe,
    vendorAiChatStore.getSnapshot,
    () => false,
  );

  const vendorCtx = useContext(VendorStorefrontContext);
  const [fallbackStorefrontId, setFallbackStorefrontId] = useState<string>('');
  const storefrontId = vendorCtx?.storefront?.id ?? fallbackStorefrontId;

  const [sessions, setSessions] = useState<AiChatSessionSummary[]>([]);
  const [activeSessionId, setActiveSessionId] = useState('');
  const [messages, setMessages] = useState<VendorChatBubble[]>([]);
  const [history, setHistory] = useState<AiHistoryMessagePayload[]>([]);
  const [input, setInput] = useState('');
  const [isSending, setIsSending] = useState(false);
  const [isLoadingSession, setIsLoadingSession] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const endRef = useRef<HTMLDivElement | null>(null);
  const abortRef = useRef<AbortController | null>(null);

  const handleStop = useCallback(() => {
    abortRef.current?.abort('user_cancelled');
  }, []);

  useEffect(() => {
    return () => {
      abortRef.current?.abort('cleanup');
    };
  }, []);

  useEffect(() => {
    if (!open || storefrontId) return;
    const controller = new AbortController();
    getMyStorefront(controller.signal)
      .then((sf) => {
        if (sf?.id) setFallbackStorefrontId(sf.id);
      })
      .catch(() => {});
    return () => controller.abort('cleanup');
  }, [open, storefrontId]);

  const fetchSessions = useCallback(async () => {
    if (!storefrontId) return;
    try {
      const list = await getStorefrontAiSessions(storefrontId);
      setSessions(list);
    } catch (err) {
      console.error('Failed to load vendor AI sessions:', err);
    }
  }, [storefrontId]);

  useEffect(() => {
    if (open && storefrontId) {
      queueMicrotask(() => void fetchSessions());
    }
  }, [open, storefrontId, fetchSessions]);

  useEffect(() => {
    endRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [messages, isSending, isLoadingSession]);

  const handleNewChat = () => {
    abortRef.current?.abort('user_cancelled');
    setActiveSessionId('');
    setMessages([]);
    setHistory([]);
    setError(null);
  };

  const handleSelectSession = async (sessionId: string) => {
    abortRef.current?.abort('user_cancelled');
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
      const bubbles: VendorChatBubble[] = [];
      let pendingCharts: VendorChartSpec[] = [];
      let pendingToolMsgs: ToolResultMessage[] = [];
      const actionLabels = {
        viewProduct: t('actions.viewProduct'),
        viewProductNamed: (name: string) =>
          t('actions.viewProductNamed', { name }),
        viewProducts: t('actions.viewProducts'),
        viewStock: t('actions.viewStock'),
      };
      const flushPendingToolsToLastAssistant = () => {
        if (pendingCharts.length === 0 && pendingToolMsgs.length === 0) return;
        const lastBubble = bubbles.at(-1);
        if (
          lastBubble &&
          lastBubble.role === 'ASSISTANT' &&
          !lastBubble.cancelled
        ) {
          if (pendingCharts.length > 0) {
            lastBubble.charts = [
              ...(lastBubble.charts ?? []),
              ...pendingCharts,
            ];
          }
          const extraActions = extractToolActions(
            pendingToolMsgs,
            actionLabels,
          );
          if (extraActions.length > 0) {
            const seen = new Set((lastBubble.actions ?? []).map((a) => a.href));
            lastBubble.actions = [
              ...(lastBubble.actions ?? []),
              ...extraActions.filter((a) => !seen.has(a.href)),
            ];
          }
        }
        pendingCharts = [];
        pendingToolMsgs = [];
      };
      for (const rec of records) {
        if (rec.sender === 'USER') {
          flushPendingToolsToLastAssistant();
          bubbles.push({
            id: rec.id,
            role: 'USER',
            content: rec.content,
          });
        } else if (rec.sender === 'TOOL') {
          pendingToolMsgs.push(rec);
          if (rec.toolName === 'render_chart') {
            const chart = parseChartSpec(rec.toolResult);
            if (chart) pendingCharts.push(chart);
          }
        } else if (
          rec.sender === 'ASSISTANT' &&
          !rec.isInternal &&
          !rec.toolCalls &&
          rec.content.trim().length > 0
        ) {
          const actions = extractToolActions(pendingToolMsgs, actionLabels);
          bubbles.push({
            id: rec.id,
            role: 'ASSISTANT',
            content: rec.content,
            charts: pendingCharts.length > 0 ? pendingCharts : undefined,
            actions: actions.length > 0 ? actions : undefined,
            cancelled: rec.content === CANCELLED_MESSAGE_CONTENT,
          });
          pendingCharts = [];
          pendingToolMsgs = [];
        }
      }
      flushPendingToolsToLastAssistant();
      setMessages(bubbles);
    } catch (err) {
      setError(err instanceof Error ? err.message : t('loadSessionFailed'));
    } finally {
      setIsLoadingSession(false);
    }
  };

  const sendMessage = async (rawText: string) => {
    const trimmed = rawText.trim();
    if (!trimmed || isSending) return;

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

    const controller = new AbortController();
    abortRef.current = controller;

    try {
      const generated = await sendVendorAiChat(
        {
          ...(activeSessionId
            ? { sessionId: activeSessionId }
            : storefrontId
              ? { storefrontId }
              : {}),
          messages: nextHistory,
        },
        controller.signal,
      );

      await refreshAffectedRouteIfActive(generated, router);

      const actions = extractToolActions(generated, {
        viewProduct: t('actions.viewProduct'),
        viewProductNamed: (name: string) =>
          t('actions.viewProductNamed', { name }),
        viewProducts: t('actions.viewProducts'),
        viewStock: t('actions.viewStock'),
      });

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

      const charts = generated
        .filter(
          (msg) => msg.sender === 'TOOL' && msg.toolName === 'render_chart',
        )
        .map((msg) => parseChartSpec(msg.toolResult))
        .filter((c): c is VendorChartSpec => c !== null);

      const visibleReplies = generated.filter(
        (msg) =>
          msg.sender === 'ASSISTANT' &&
          !msg.isInternal &&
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
            charts:
              idx === visibleReplies.length - 1 && charts.length > 0
                ? charts
                : undefined,
            actions:
              idx === visibleReplies.length - 1 && actions.length > 0
                ? actions
                : undefined,
          })),
        ]);
      }
    } catch (err) {
      if (controller.signal.aborted) {
        setMessages((prev) => [
          ...prev,
          {
            id: crypto.randomUUID(),
            role: 'ASSISTANT',
            content: CANCELLED_MESSAGE_CONTENT,
            cancelled: true,
          },
        ]);
        if (!activeSessionId) {
          void fetchSessions();
        }
        return;
      }
      setError(err instanceof Error ? err.message : t('sendFailed'));
    } finally {
      if (abortRef.current === controller) {
        abortRef.current = null;
      }
      setIsSending(false);
    }
  };

  const handleKeyDown = (e: KeyboardEvent<HTMLTextAreaElement>) => {
    if (e.key === 'Enter' && !e.shiftKey) {
      e.preventDefault();
      void sendMessage(input);
    }
  };

  const quickPrompts = [
    t('quickPrompts.wallet'),
    t('quickPrompts.sales'),
    t('quickPrompts.orders'),
  ];

  return (
    <>
      {!open && (
        <button
          type='button'
          aria-label={t('launcherAria')}
          onClick={() => vendorAiChatStore.setOpen(true)}
          className='border-line bg-ink hover:bg-ink-muted fixed right-5 bottom-5 z-40 max-sm:right-4 max-sm:bottom-4 inline-flex items-center gap-2 rounded-full border px-4 py-2.5 text-meta font-medium text-on-primary shadow-raised transition-transform hover:scale-[1.02]'
        >
          <Icon name='message' className='size-4' />
          <span>{t('launcher')}</span>
        </button>
      )}

      <aside
        aria-label={t('title')}
        aria-hidden={!open}
        className={cn(
          'border-line bg-surface fixed right-5 bottom-5 z-50 flex h-[min(36rem,calc(100vh-5rem))] w-[min(28rem,calc(100vw-2rem))] flex-col overflow-x-visible rounded-panel border shadow-raised transition-all duration-200 ease-out',
          // Điện thoại: mở toàn màn hình (khung nổi 28rem không đủ chỗ), không bo góc.
          'max-sm:inset-0 max-sm:h-dvh max-sm:w-full max-sm:rounded-none max-sm:border-0',
          open
            ? 'translate-y-0 opacity-100'
            : 'pointer-events-none invisible translate-y-4 opacity-0',
        )}
      >
        <div className='border-line flex h-12 shrink-0 items-center justify-between gap-2 border-b px-4 max-sm:h-14 max-sm:pr-2'>
          <div className='text-ink flex shrink-0 items-center gap-2 text-caption font-medium whitespace-nowrap'>
            <Icon name='message' className='text-ink-muted size-4 shrink-0' />
            <span>{t('title')}</span>
          </div>
          {sessions.length > 0 && (
            <div className='min-w-0 flex-1 pl-4'>
              <VendorSessionSelect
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
            onClick={() => vendorAiChatStore.setOpen(false)}
            className='text-ink-muted hover:bg-highlight-soft hover:text-ink inline-flex shrink-0 items-center justify-center rounded-media p-1 transition-colors max-sm:size-10 max-sm:p-0'
          >
            <Icon name='close' className='size-4 max-sm:size-5' />
          </button>
        </div>

        <div className='flex flex-1 flex-col gap-3 overflow-y-auto p-4'>
          {messages.length === 0 && !isSending && !isLoadingSession && (
            <div className='my-auto flex flex-col items-center gap-3 text-center'>
              <p className='text-ink-muted text-meta'>{t('emptyPrompt')}</p>
              <div className='flex flex-wrap justify-center gap-1.5'>
                {quickPrompts.map((prompt) => (
                  <button
                    key={prompt}
                    type='button'
                    onClick={() => void sendMessage(prompt)}
                    className='border-line bg-surface-soft text-ink hover:bg-highlight-soft rounded-full border px-3 py-1.5 text-micro font-medium transition-colors'
                  >
                    {prompt}
                  </button>
                ))}
              </div>
            </div>
          )}

          {messages.map((msg) =>
            msg.cancelled ? (
              <div
                key={msg.id}
                className='text-ink-muted my-1 flex items-center gap-2 text-micro'
              >
                <span className='bg-line h-px flex-1' />
                <span>{t('cancelled')}</span>
                <span className='bg-line h-px flex-1' />
              </div>
            ) : (
              <div
                key={msg.id}
                className={cn(
                  'flex w-full',
                  msg.role === 'USER' ? 'justify-end' : 'justify-start',
                )}
              >
                <div
                  className={cn(
                    'rounded-panel px-3.5 py-2 text-meta leading-relaxed wrap-break-word',
                    msg.role === 'USER'
                      ? 'bg-ink max-w-[85%] rounded-br-tick whitespace-pre-wrap text-on-primary'
                      : msg.charts?.length
                        ? 'border-line bg-surface-soft text-ink w-full rounded-bl-tick border'
                        : 'border-line bg-surface-soft text-ink max-w-[85%] rounded-bl-tick border',
                  )}
                >
                  {msg.role === 'USER' ? (
                    msg.content
                  ) : (
                    <ChatMarkdown content={msg.content} />
                  )}
                  {msg.charts && msg.charts.length > 0 && (
                    <div className='mt-3 flex flex-col gap-3 whitespace-normal'>
                      {msg.charts.map((chart, idx) => (
                        <div
                          key={`${msg.id}-chart-${idx}`}
                          className='border-line bg-surface rounded-box border p-3'
                        >
                          {chart.title && (
                            <p className='text-ink mb-2 text-meta font-semibold'>
                              {chart.title}
                            </p>
                          )}
                          {chart.kind === 'breakdown' ? (
                            <BreakdownList
                              items={chart.items.map((it) => ({
                                key: it.key,
                                label: it.label,
                                value: it.value,
                                display:
                                  it.display ??
                                  formatChartValue(it.value, chart.valueUnit),
                              }))}
                            />
                          ) : (
                            <BarChart
                              points={chart.points}
                              bucket={chart.bucket}
                              items={chart.items?.map((it) => ({
                                key: it.key,
                                label: it.label,
                                value: it.value,
                                display:
                                  it.display ??
                                  formatChartValue(it.value, chart.valueUnit),
                              }))}
                              label={chart.title || 'Chart'}
                              heightClassName='h-40'
                              formatValue={(val) =>
                                formatChartValue(val, chart.valueUnit)
                              }
                            />
                          )}
                        </div>
                      ))}
                    </div>
                  )}
                  {msg.actions && msg.actions.length > 0 && (
                    <div className='mt-2.5 flex flex-wrap gap-1.5'>
                      {msg.actions.map((action) => (
                        <Link
                          key={action.href}
                          href={action.href}
                          className='border-line bg-surface hover:bg-highlight text-ink inline-flex items-center gap-1 rounded-full border px-2.5 py-1 text-micro font-medium transition-colors'
                        >
                          <span>{action.label}</span>
                          <span aria-hidden='true'>
                            <Icon name='chevron-right' className='size-4' />
                          </span>
                        </Link>
                      ))}
                    </div>
                  )}
                </div>
              </div>
            ),
          )}

          {(isSending || isLoadingSession) && (
            <div className='flex justify-start'>
              <div
                role='status'
                aria-label={
                  isLoadingSession ? t('loadingSessionAria') : t('thinkingAria')
                }
                className='border-line bg-surface-soft flex items-center gap-1 rounded-panel rounded-bl-tick border px-3.5 py-2.5'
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
            <div className='rounded-control border border-danger-border bg-danger-soft px-3 py-2 text-meta text-danger-strong'>
              {error}
            </div>
          )}

          <div ref={endRef} />
        </div>

        <div className='border-line shrink-0 border-t p-3'>
          <div className='flex items-end gap-2'>
            <textarea
              rows={1}
              value={input}
              onChange={(e) => setInput(e.target.value)}
              onKeyDown={handleKeyDown}
              disabled={isSending}
              placeholder={t('placeholder')}
              className='border-line bg-page text-ink placeholder:text-ink-muted focus:border-ink max-h-[6lh] min-h-lh flex-1 resize-none rounded-control border px-3 py-2 text-meta focus:outline-none max-sm:text-body disabled:opacity-50'
            />
            {isSending ? (
              <button
                type='button'
                onClick={handleStop}
                aria-label={t('stopAria')}
                title={t('stopAria')}
                className='bg-ink hover:bg-ink-muted inline-flex h-9 shrink-0 items-center justify-center rounded-control px-3 text-meta font-medium text-on-primary transition-colors'
              >
                <span className='size-3 rounded-tick bg-current' />
              </button>
            ) : (
              <button
                type='button'
                onClick={() => void sendMessage(input)}
                disabled={!input.trim()}
                className='bg-ink hover:bg-ink-muted inline-flex h-9 shrink-0 items-center justify-center rounded-control px-3 text-meta font-medium text-on-primary transition-colors disabled:pointer-events-none disabled:opacity-40'
              >
                <Icon name='send' className='size-4' />
              </button>
            )}
          </div>
        </div>
      </aside>
    </>
  );
}
