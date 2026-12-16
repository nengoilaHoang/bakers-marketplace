import type { Storefront, StorefrontRelease } from '../storefront';
import type { User } from '../user';
import type { SessionMessage } from './messages';

export type AiSessionBase = {
  readonly id: string;
  title: string;
  user: User;
  messages: SessionMessage[];
  readonly createdAt: Date;
  updatedAt: Date;
};

export type ChatSession = AiSessionBase & {
  storefront: Storefront;
};

export type DesignSession = AiSessionBase & {
  release: StorefrontRelease;
};

export type AiSession = ChatSession | DesignSession;
