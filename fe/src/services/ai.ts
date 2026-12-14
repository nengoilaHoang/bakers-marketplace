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
): Promise<SessionMessageRecord[]> => {
  const res = await request<{ data: SessionMessageRecord[] }>(
    `/ai/sessions/${sessionId}/messages`,
  );
  return res.data;
};

export const sendAiChat = async (
  payload: SendAiChatPayload,
): Promise<GeneratedAiMessage[]> => {
  const res = await request<{ data: GeneratedAiMessage[] }>('/ai/chat', {
    method: 'POST',
    body: JSON.stringify(payload),
  });
  return res.data;
};

export const getReleaseAiSessions = async (
  releaseId: string,
): Promise<AiDesignSessionSummary[]> => {
  const res = await request<{ data: AiDesignSessionSummary[] }>(
    `/ai/releases/${releaseId}/sessions`,
  );
  return res.data;
};

export const sendVendorAiChat = async (
  payload: SendVendorAiChatPayload,
): Promise<GeneratedAiMessage[]> => {
  const res = await request<{ data: GeneratedAiMessage[] }>('/ai/vendor-chat', {
    method: 'POST',
    body: JSON.stringify(payload),
  });
  return res.data;
};

export const getStorefrontAiSessions = async (
  storefrontId: string,
): Promise<AiChatSessionSummary[]> => {
  const res = await request<{ data: AiChatSessionSummary[] }>(
    `/ai/storefronts/${storefrontId}/sessions`,
  );
  return res.data;
};

export const updateAiSessionTitle = async (
  sessionId: string,
  title: string,
): Promise<{ id: string; title: string; updatedAt: string }> => {
  const res = await request<{
    data: { id: string; title: string; updatedAt: string };
  }>(`/ai/sessions/${sessionId}`, {
    method: 'PATCH',
    body: JSON.stringify({ title }),
  });
  return res.data;
};

export const deleteAiSession = async (sessionId: string): Promise<void> => {
  await request<void>(`/ai/sessions/${sessionId}`, {
    method: 'DELETE',
  });
};

export const rejectAiPatch = async (
  messageId: string,
): Promise<{ id: string; isAccepted: boolean }> => {
  const res = await request<{ data: { id: string; isAccepted: boolean } }>(
    `/ai/messages/${messageId}/reject`,
    {
      method: 'PATCH',
    },
  );
  return res.data;
};
