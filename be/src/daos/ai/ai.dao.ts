import database from '#/db/index.js';
import type {
	AiMessage,
	SessionMessageRow,
	UserMessage,
} from '#/models/ai/messages.model.js';
import type {
	AiSessionRow,
	ChatSessionRow,
	DesignSessionRow,
} from '#/models/ai/sessions.model.js';
import { withTransaction } from '#/utils/with-transaction.js';
import type { Knex } from 'knex';

export type SaveAiMessageInput = {
  sender: 'ASSISTANT' | 'TOOL';
  content?: string;
  isInternal?: boolean;
  toolCalls?: unknown | null;
  toolCallId?: string | null;
  toolName?: string | null;
  toolResult?: unknown | null;
  proposedPatch?: unknown | null;
  isAccepted?: boolean;
};

type JoinedMessageRow = SessionMessageRow & {
  isInternal: boolean | null;
  toolCalls: unknown | null;
  toolCallId: string | null;
  toolName: string | null;
  toolResultJson: string | null;
  proposedPatch: unknown | null;
  isAccepted: boolean | null;
};

function parseJsonOrNull(value: string | null | undefined): unknown | null {
  if (value == null) return null;
  try {
    return JSON.parse(value);
  } catch {
    return value;
  }
}

export class AiDao {
  constructor(private readonly knex: Knex) {}

  private readonly createBaseSession = async (
    userId: string,
    title: string,
    t: Knex.Transaction,
  ): Promise<AiSessionRow> => {
    const [session] = await t('ai_sessions')
      .insert({ userId, title })
      .returning('*');
    return session as AiSessionRow;
  };

  public createChatSession = async (
    userId: string,
    storefrontId: string,
    title: string,
    trx?: Knex.Transaction,
  ): Promise<AiSessionRow & ChatSessionRow> => {
    return await withTransaction(
      async (t) => {
        const session = await this.createBaseSession(userId, title, t);
        await t('chat_sessions').insert({ id: session.id, storefrontId });
        return { ...session, storefrontId };
      },
      trx,
      this.knex,
    );
  };

  public createDesignSession = async (
    userId: string,
    releaseId: string,
    title: string,
    trx?: Knex.Transaction,
  ): Promise<AiSessionRow & DesignSessionRow> => {
    return await withTransaction(
      async (t) => {
        const session = await this.createBaseSession(userId, title, t);
        await t('design_sessions').insert({ id: session.id, releaseId });
        return { ...session, releaseId };
      },
      trx,
      this.knex,
    );
  };

  public createUserMessage = async (
    sessionId: string,
    content: string,
    trx?: Knex.Transaction,
  ): Promise<UserMessage> => {
    return await withTransaction(
      async (t) => {
        const [sessionMsg] = await t('session_messages')
          .insert({
            sessionId,
            sender: 'USER',
            content,
          })
          .returning('*');

        await t('user_messages').insert({ id: sessionMsg.id });

        return {
          id: sessionMsg.id,
          sessionId: sessionMsg.sessionId,
          sender: 'USER',
          content: sessionMsg.content,
          createdAt: sessionMsg.createdAt,
        };
      },
      trx,
      this.knex,
    );
  };

  public createAiMessages = async (
    sessionId: string,
    messages: SaveAiMessageInput[],
    trx?: Knex.Transaction,
  ): Promise<AiMessage[]> => {
    if (messages.length === 0) return [];

    return await withTransaction(
      async (t) =>
        messages.reduce<Promise<AiMessage[]>>(async (savedPromise, msg) => {
          const saved = await savedPromise;
          const content = msg.content ?? '';
          const [sessionMsg] = await t('session_messages')
            .insert({
              sessionId,
              sender: msg.sender,
              content,
            })
            .returning('*');

          const isInternal = msg.isInternal ?? false;
          const isAccepted = msg.isAccepted ?? true;

          await t('ai_messages').insert({
            id: sessionMsg.id,
            isInternal,
            toolCalls:
              msg.toolCalls != null ? JSON.stringify(msg.toolCalls) : null,
            toolCallId: msg.toolCallId ?? null,
            toolName: msg.toolName ?? null,
            toolResultJson:
              msg.toolResult != null ? JSON.stringify(msg.toolResult) : null,
            proposedPatch:
              msg.proposedPatch != null
                ? JSON.stringify(msg.proposedPatch)
                : null,
            isAccepted,
          });

          saved.push({
            id: sessionMsg.id,
            sessionId: sessionMsg.sessionId,
            sender: msg.sender,
            content,
            createdAt: sessionMsg.createdAt,
            isInternal,
            toolCalls: (msg.toolCalls ?? null) as AiMessage['toolCalls'],
            toolCallId: msg.toolCallId ?? null,
            toolName: msg.toolName ?? null,
            toolResult: (msg.toolResult ?? null) as AiMessage['toolResult'],
            proposedPatch: (msg.proposedPatch ??
              null) as AiMessage['proposedPatch'],
            isAccepted,
          });
          return saved;
        }, Promise.resolve([])),
      trx,
      this.knex,
    );
  };

  public sessionBelongsToUser = async (
    sessionId: string,
    userId: string,
  ): Promise<boolean> => {
    const row = await this.knex('ai_sessions')
      .where({ id: sessionId, userId })
      .first('id');
    return Boolean(row);
  };

  public getSessionMessages = async (
    sessionId: string,
    options: { includeInternal?: boolean } = {},
  ): Promise<Array<UserMessage | AiMessage>> => {
    const { includeInternal = true } = options;

    const query = this.knex('session_messages as sm')
      .leftJoin('ai_messages as am', 'am.id', 'sm.id')
      .where('sm.sessionId', sessionId)
      .select(
        'sm.id',
        'sm.sessionId',
        'sm.sender',
        'sm.content',
        'sm.createdAt',
        'am.isInternal',
        'am.toolCalls',
        'am.toolCallId',
        'am.toolName',
        'am.toolResultJson',
        'am.proposedPatch',
        'am.isAccepted',
      )
      .orderBy('sm.createdAt', 'asc')
      .orderBy('sm.id', 'asc');

    if (!includeInternal) {
      query.andWhere((qb) => {
        qb.where('sm.sender', 'USER').orWhere('am.isInternal', false);
      });
    }

    const rows = (await query) as JoinedMessageRow[];

    return rows.map((row) => {
      if (row.sender === 'USER') {
        return {
          id: row.id,
          sessionId: row.sessionId,
          sender: 'USER' as const,
          content: row.content,
          createdAt: row.createdAt,
        };
      }

      return {
        id: row.id,
        sessionId: row.sessionId,
        sender: row.sender as 'ASSISTANT' | 'TOOL',
        content: row.content,
        createdAt: row.createdAt,
        isInternal: Boolean(row.isInternal),
        toolCalls: (row.toolCalls ?? null) as AiMessage['toolCalls'],
        toolCallId: row.toolCallId ?? null,
        toolName: row.toolName ?? null,
        toolResult: parseJsonOrNull(
          row.toolResultJson,
        ) as AiMessage['toolResult'],
        proposedPatch: (row.proposedPatch ??
          null) as AiMessage['proposedPatch'],
        isAccepted: Boolean(row.isAccepted),
      };
    });
  };

  public getDesignSessionsByReleaseId = async (
    releaseId: string,
    userId: string,
  ): Promise<Array<AiSessionRow & DesignSessionRow>> => {
    const rows = await this.knex('design_sessions as ds')
      .join('ai_sessions as s', 's.id', 'ds.id')
      .where({
        'ds.releaseId': releaseId,
        's.userId': userId,
      })
      .select(
        's.id',
        's.title',
        's.userId',
        's.createdAt',
        's.updatedAt',
        'ds.releaseId',
      )
      .orderBy('s.updatedAt', 'desc');

    return rows as Array<AiSessionRow & DesignSessionRow>;
  };

  public getChatSessionsByStorefrontId = async (
    storefrontId: string,
    userId: string,
  ): Promise<Array<AiSessionRow & ChatSessionRow>> => {
    const rows = await this.knex('chat_sessions as cs')
      .join('ai_sessions as s', 's.id', 'cs.id')
      .where({
        'cs.storefrontId': storefrontId,
        's.userId': userId,
      })
      .select(
        's.id',
        's.title',
        's.userId',
        's.createdAt',
        's.updatedAt',
        'cs.storefrontId',
      )
      .orderBy('s.updatedAt', 'desc');

    return rows as Array<AiSessionRow & ChatSessionRow>;
  };

  public updateSessionTitle = async (
    sessionId: string,
    userId: string,
    title: string,
    trx?: Knex.Transaction,
  ): Promise<AiSessionRow | null> => {
    const db = trx ?? this.knex;
    const [updated] = await db('ai_sessions')
      .where({ id: sessionId, userId })
      .update({
        title,
        updatedAt: db.fn.now(),
      })
      .returning('*');

    return (updated as AiSessionRow | undefined) ?? null;
  };

  public deleteSession = async (
    sessionId: string,
    userId: string,
    trx?: Knex.Transaction,
  ): Promise<boolean> => {
    const db = trx ?? this.knex;
    const deleted = await db('ai_sessions')
      .where({ id: sessionId, userId })
      .del();
    return deleted > 0;
  };

  public markPatchRejected = async (
    messageId: string,
    userId: string,
    trx?: Knex.Transaction,
  ): Promise<boolean> => {
    const db = trx ?? this.knex;
    const updated = await db('ai_messages')
      .where({ id: messageId })
      .whereIn(
        'id',
        db('session_messages as sm')
          .join('ai_sessions as s', 's.id', 'sm.sessionId')
          .where('s.userId', userId)
          .select('sm.id'),
      )
      .update({ isAccepted: false });
    return updated > 0;
  };
}

const aiDao = new AiDao(database.instance);
export default aiDao;
