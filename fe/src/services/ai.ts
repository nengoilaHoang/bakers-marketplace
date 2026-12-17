import request from '@/lib/api';
import type { JsonValue, MessageSender, StorefrontPatch } from '@/types/ai';

export type AiHistoryMessagePayload = {
  id: string;
  sender: MessageSender;
  content: string;
  toolCalls?: JsonValue | null;
  toolCallId?: string | null;
  toolName?: string | null;
  toolResult?: JsonValue | null;
};

export type SendAiChatPayload = {
  releaseId?: string;
  sessionId?: string;
  messages: AiHistoryMessagePayload[];
  context?: Record<string, JsonValue>;
};

export type GeneratedAiMessage = {
  id: string;
  sessionId: string;
  sender: 'ASSISTANT' | 'TOOL';
  content: string;
  isInternal: boolean;
  toolCalls?: JsonValue | null;
  toolCallId?: string | null;
  toolName?: string | null;
  toolResult?: JsonValue | null;
  proposedPatch?: StorefrontPatch | null;
  isAccepted: boolean;
  createdAt: string;
};

export type AiDesignSessionSummary = {
  id: string;
  title: string;
  userId: string;
  releaseId: string;
  createdAt: string;
  updatedAt: string;
};

export type AiChatSessionSummary = {
  id: string;
  title: string;
  userId: string;
  storefrontId: string;
  createdAt: string;
  updatedAt: string;
};

export type SendVendorAiChatPayload = {
  storefrontId?: string;
  sessionId?: string;
  messages: AiHistoryMessagePayload[];
};

export type SessionMessageRecord = {
  id: string;
  sessionId: string;
  sender: MessageSender;
  content: string;
  createdAt: string;
  isInternal?: boolean;
  toolCalls?: JsonValue | null;
  toolCallId?: string | null;
  toolName?: string | null;
  toolResult?: JsonValue | null;
  proposedPatch?: StorefrontPatch | null;
  isAccepted?: boolean;
};

export const getAiSessionMessages = async (
  sessionId: string,
  signal?: AbortSignal,
): Promise<SessionMessageRecord[]> => {
  const res = await request<{ data: SessionMessageRecord[] }>(
    `/ai/sessions/${sessionId}/messages`,
    { signal },
  );
  return res.data;
};

export const sendAiChat = async (
  payload: SendAiChatPayload,
  signal?: AbortSignal,
): Promise<GeneratedAiMessage[]> => {
  const res = await request<{ data: GeneratedAiMessage[] }>('/ai/chat', {
    method: 'POST',
    body: JSON.stringify(payload),
    signal,
  });
  return res.data;
};

export const getReleaseAiSessions = async (
  releaseId: string,
  signal?: AbortSignal,
): Promise<AiDesignSessionSummary[]> => {
  const res = await request<{ data: AiDesignSessionSummary[] }>(
    `/ai/releases/${releaseId}/sessions`,
    { signal },
  );
  return res.data;
};

export const sendVendorAiChat = async (
  payload: SendVendorAiChatPayload,
  signal?: AbortSignal,
): Promise<GeneratedAiMessage[]> => {
  const res = await request<{ data: GeneratedAiMessage[] }>('/ai/vendor-chat', {
    method: 'POST',
    body: JSON.stringify(payload),
    signal,
  });
  return res.data;
};

export const getStorefrontAiSessions = async (
  storefrontId: string,
  signal?: AbortSignal,
): Promise<AiChatSessionSummary[]> => {
  const res = await request<{ data: AiChatSessionSummary[] }>(
    `/ai/storefronts/${storefrontId}/sessions`,
    { signal },
  );
  return res.data;
};

export const updateAiSessionTitle = async (
  sessionId: string,
  title: string,
  signal?: AbortSignal,
): Promise<{ id: string; title: string; updatedAt: string }> => {
  const res = await request<{
    data: { id: string; title: string; updatedAt: string };
  }>(`/ai/sessions/${sessionId}`, {
    method: 'PATCH',
    body: JSON.stringify({ title }),
    signal,
  });
  return res.data;
};

export const deleteAiSession = async (
  sessionId: string,
  signal?: AbortSignal,
): Promise<void> => {
  await request<void>(`/ai/sessions/${sessionId}`, {
    method: 'DELETE',
    signal,
  });
};

export const rejectAiPatch = async (
  messageId: string,
  signal?: AbortSignal,
): Promise<{ id: string; isAccepted: boolean }> => {
  const res = await request<{ data: { id: string; isAccepted: boolean } }>(
    `/ai/messages/${messageId}/reject`,
    {
      method: 'PATCH',
      signal,
    },
  );
  return res.data;
};

export type DataSourceTestPayload =
  | { type: 'collection'; collectionSlug: string }
  | {
      type: 'query';
      tags?: string[];
      minPrice?: number;
      maxPrice?: number;
      sort?: 'newest' | 'price_asc' | 'price_desc' | 'popular';
      inStockOnly?: boolean;
    };

export type DataSourceTestResult = {
  valid: boolean;
  exists?: boolean;
  matchCount?: number;
};

export const testVendorDataSource = async (
  dataSource: DataSourceTestPayload,
  signal?: AbortSignal,
): Promise<DataSourceTestResult> => {
  const res = await request<{ data: DataSourceTestResult }>(
    '/layout-components/test-data-source',
    {
      method: 'POST',
      body: JSON.stringify(dataSource),
      signal,
    },
  );
  return res.data;
};
