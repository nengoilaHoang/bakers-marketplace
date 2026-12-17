import type { JsonValue, MessageSender } from './enums';

export type SessionMessage = {
  readonly id: string;
  sender: MessageSender;
  content: string;
  readonly createdAt: Date;
};

export type AiMessage = SessionMessage & {
  isInternal: boolean;
  toolCalls?: JsonValue | null;
  toolCallId?: string | null;
  toolName?: string | null;
  toolResultJson?: string | null;
  proposedPatch?: JsonValue | null;
  isAccepted: boolean;
};

export type UserMessage = SessionMessage;
