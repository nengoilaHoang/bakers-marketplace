import aiDao, { AiDao } from '#/daos/ai/ai.dao.js';
import storefrontsDao from '#/daos/storefronts/storefronts.dao.js';
import {
	AiChatRequestSchema,
	AiChatResponseSchema,
	AiEmbedRequestSchema,
	AiEmbedResponseSchema,
	UpdateAiSessionTitleSchema,
	VendorChatRequestSchema,
	type AiEmbedResponse,
} from '#/models/ai/chat.model.js';
import {
	HttpError,
	InternalServerError,
	NotFoundError,
	UnprocessableEntityError,
} from '#/utils/http-errors.js';
import camelcaseKeys from 'camelcase-keys';
import { Agent } from 'undici';
import { z } from 'zod';

const AI_SERVICE_URL = process.env.AI_SERVICE_URL ?? 'http://ai:8000';
const AI_SERVICE_SECRET = process.env.GOOGLE_API_KEY ?? '';
const CANCELLED_MESSAGE_CONTENT = '[CANCELLED]';

const aiChatDispatcher = new Agent({
  headersTimeout: 0,
  bodyTimeout: 0,
});

export class AiService {
  private readonly baseUrl: string;
  private readonly secret?: string;

  constructor(private readonly aiDao: AiDao) {
    if (!AI_SERVICE_SECRET) {
      throw new InternalServerError('AI_SERVICE_SECRET is not set.');
    }
    this.secret = AI_SERVICE_SECRET;
    this.baseUrl = AI_SERVICE_URL.replace(/\/$/, '');
  }

  private getHeaders(): Record<string, string> {
    const headers: Record<string, string> = {
      'Content-Type': 'application/json',
    };
    if (this.secret) {
      headers['Authorization'] = `Bearer ${this.secret}`;
    }
    return headers;
  }

  private async request(path: string, init?: RequestInit): Promise<unknown> {
    const isLongRunning =
      path === '/chat' || path === '/vendor-chat' || path === '/embed';
    let response: Response;
    try {
      response = await fetch(`${this.baseUrl}${path}`, {
        ...init,
        ...(isLongRunning ? { dispatcher: aiChatDispatcher } : {}),
        headers: {
          ...this.getHeaders(),
          ...(init?.headers as Record<string, string> | undefined),
        },
      } as RequestInit);
    } catch (error) {
      if (init?.signal?.aborted) {
        throw error;
      }
      console.error('[AI_SERVICE] Network error:', error);
      throw new HttpError(502, 'Không thể kết nối tới dịch vụ AI.');
    }

    if (!response.ok) {
      const detail = await response.text().catch(() => '');
      console.error(`[AI_SERVICE] ${response.status} ${path}:`, detail);
      throw new HttpError(502, 'Dịch vụ AI trả về lỗi.');
    }

    const json = await response.json();
    return json && typeof json === 'object'
      ? camelcaseKeys(json as Record<string, unknown>, { deep: true })
      : json;
  }

  private async invokeChatAndSave(
    sessionId: string,
    path: string,
    body: unknown,
    signal?: AbortSignal,
    includePatch = false,
  ) {
    let data: unknown;
    try {
      data = await this.request(path, {
        method: 'POST',
        body: JSON.stringify(body),
        signal,
      });
    } catch (err) {
      if (signal?.aborted) {
        await this.aiDao.createAiMessages(sessionId, [
          {
            sender: 'ASSISTANT',
            content: CANCELLED_MESSAGE_CONTENT,
            isInternal: false,
            toolCalls: null,
            toolCallId: null,
            toolName: null,
            toolResult: null,
            proposedPatch: null,
          },
        ]);
      }
      throw err;
    }

    const validated = AiChatResponseSchema.safeParse(data);
    if (!validated.success) {
      console.error(
        `[AI_SERVICE] Invalid ${path} response:`,
        validated.error.issues,
      );
      throw new HttpError(502, 'Phản hồi từ dịch vụ AI không hợp lệ.');
    }

    return await this.aiDao.createAiMessages(
      sessionId,
      validated.data.messages.map((msg) => ({
        sender: msg.sender,
        content: msg.content,
        isInternal:
          msg.isInternal || msg.sender === 'TOOL' || Boolean(msg.toolCalls),
        toolCalls: msg.toolCalls ?? null,
        toolCallId: msg.toolCallId ?? null,
        toolName: msg.toolName ?? null,
        toolResult: msg.toolResult ?? null,
        proposedPatch: includePatch ? (msg.proposedPatch ?? null) : null,
      })),
    );
  }

  public health = async (): Promise<{ status: string }> => {
    const data = await this.request('/health', { method: 'GET' });
    return z.object({ status: z.string() }).parse(data);
  };

  public chat = async (
    payload: unknown,
    userId: string,
    signal?: AbortSignal,
  ) => {
    const parsed = AiChatRequestSchema.safeParse(payload);

    if (!parsed.success) {
      throw new UnprocessableEntityError(
        `Invalid request payload: ${parsed.error.issues[0]?.message ?? 'Unknown error'}`,
      );
    }

    // Get the last message and save (user message)
    const lastMessage = parsed.data.messages.at(-1);
    if (lastMessage?.sender !== 'USER') {
      throw new UnprocessableEntityError(
        `Invalid request payload: Last message must be USER`,
      );
    }

    let sessionId = 'sessionId' in parsed.data ? parsed.data.sessionId : '';
    const releaseId = 'releaseId' in parsed.data ? parsed.data.releaseId : '';

    // Create the session if it doesn't exist
    if (!sessionId && releaseId) {
      const title =
        lastMessage.content.trim().slice(0, 80) || 'New Design Session';
      const session = await this.aiDao.createDesignSession(
        userId,
        releaseId,
        title,
      );
      sessionId = session.id;
    }

    await this.aiDao.createUserMessage(sessionId, lastMessage.content);

    const storefront = await storefrontsDao.getVendorStorefront(userId);
    const contextWithBrand = storefront?.brand
      ? {
          ...parsed.data.context,
          brand: {
            name: storefront.brand.name,
            domain: storefront.brand.domain,
            logoUrl: storefront.brand.logoUrl ?? null,
          },
        }
      : parsed.data.context;

    return await this.invokeChatAndSave(
      sessionId,
      '/chat',
      {
        session_id: sessionId,
        vendor_id: userId,
        messages: parsed.data.messages.map((msg) => ({
          sender: msg.sender,
          content: msg.content,
          tool_calls: msg.toolCalls ?? null,
          tool_call_id: msg.toolCallId ?? null,
          tool_name: msg.toolName ?? null,
          tool_result: msg.toolResult ?? null,
        })),
        context: contextWithBrand,
      },
      signal,
      true,
    );
  };

  public getReleaseSessions = async (releaseId: string, userId: string) => {
    const parsedId = z.uuidv4().safeParse(releaseId);
    if (!parsedId.success) {
      throw new UnprocessableEntityError('Invalid release ID.');
    }

    return await this.aiDao.getDesignSessionsByReleaseId(parsedId.data, userId);
  };

  public vendorChat = async (
    payload: unknown,
    userId: string,
    signal?: AbortSignal,
  ) => {
    const parsed = VendorChatRequestSchema.safeParse(payload);
    if (!parsed.success) {
      throw new UnprocessableEntityError(
        `Invalid request payload: ${parsed.error.issues[0]?.message ?? 'Unknown error'}`,
      );
    }

    const lastMessage = parsed.data.messages.at(-1);
    if (lastMessage?.sender !== 'USER') {
      throw new UnprocessableEntityError(
        'Invalid request payload: Last message must be USER',
      );
    }

    const storefront = await storefrontsDao.getVendorStorefront(userId);
    if (!storefront) {
      throw new NotFoundError('Storefront not found for vendor.');
    }

    let sessionId = parsed.data.sessionId ?? '';
    if (sessionId) {
      const owns = await this.aiDao.sessionBelongsToUser(sessionId, userId);
      if (!owns) {
        throw new NotFoundError('AI session not found.');
      }
    } else {
      const title = lastMessage.content.trim().slice(0, 80) || 'New Store Chat';
      const session = await this.aiDao.createChatSession(
        userId,
        storefront.id,
        title,
      );
      sessionId = session.id;
    }

    await this.aiDao.createUserMessage(sessionId, lastMessage.content);

    return await this.invokeChatAndSave(
      sessionId,
      '/vendor-chat',
      {
        session_id: sessionId,
        vendor_id: userId,
        storefront_id: storefront.id,
        messages: parsed.data.messages.map((msg) => ({
          sender: msg.sender,
          content: msg.content,
          tool_calls: msg.toolCalls ?? null,
          tool_call_id: msg.toolCallId ?? null,
          tool_name: msg.toolName ?? null,
          tool_result: msg.toolResult ?? null,
        })),
      },
      signal,
      false,
    );
  };

  public getStorefrontSessions = async (
    storefrontId: string,
    userId: string,
  ) => {
    const parsedId = z.uuidv4().safeParse(storefrontId);
    if (!parsedId.success) {
      throw new UnprocessableEntityError('Invalid storefront ID.');
    }

    return await this.aiDao.getChatSessionsByStorefrontId(
      parsedId.data,
      userId,
    );
  };

  public getSessionMessages = async (sessionId: string, userId: string) => {
    const parsedId = z.uuidv4().safeParse(sessionId);
    if (!parsedId.success) {
      throw new UnprocessableEntityError('Invalid session ID.');
    }

    const exists = await this.aiDao.sessionBelongsToUser(parsedId.data, userId);
    if (!exists) {
      throw new NotFoundError('AI session not found.');
    }

    return await this.aiDao.getSessionMessages(parsedId.data);
  };

  public updateSessionTitle = async (
    sessionId: string,
    userId: string,
    payload: unknown,
  ) => {
    const parsedId = z.uuidv4().safeParse(sessionId);
    if (!parsedId.success) {
      throw new UnprocessableEntityError('Invalid session ID.');
    }

    const parsedBody = UpdateAiSessionTitleSchema.safeParse(payload);
    if (!parsedBody.success) {
      throw new UnprocessableEntityError(
        `Invalid session title: ${parsedBody.error.issues[0]?.message ?? 'Unknown error'}`,
      );
    }

    const updated = await this.aiDao.updateSessionTitle(
      parsedId.data,
      userId,
      parsedBody.data.title,
    );
    if (!updated) {
      throw new NotFoundError('AI session not found.');
    }

    return updated;
  };

  public deleteSession = async (
    sessionId: string,
    userId: string,
  ): Promise<void> => {
    const parsedId = z.uuidv4().safeParse(sessionId);
    if (!parsedId.success) {
      throw new UnprocessableEntityError('Invalid session ID.');
    }

    const deleted = await this.aiDao.deleteSession(parsedId.data, userId);
    if (!deleted) {
      throw new NotFoundError('AI session not found.');
    }
  };

  public rejectPatch = async (
    messageId: string,
    userId: string,
  ): Promise<{ id: string; isAccepted: boolean }> => {
    const parsedId = z.uuidv4().safeParse(messageId);
    if (!parsedId.success) {
      throw new UnprocessableEntityError('Invalid message ID.');
    }

    const updated = await this.aiDao.markPatchRejected(parsedId.data, userId);
    if (!updated) {
      throw new NotFoundError('AI message not found.');
    }

    return { id: parsedId.data, isAccepted: false };
  };

  public embed = async (payload: unknown): Promise<AiEmbedResponse> => {
    const parsed = AiEmbedRequestSchema.safeParse(payload);
    if (!parsed.success) {
      throw new UnprocessableEntityError(
        `Invalid request payload: ${parsed.error.issues[0]?.message ?? 'Unknown error'}`,
      );
    }

    const data = await this.request('/embed', {
      method: 'POST',
      body: JSON.stringify(parsed.data),
    });

    return AiEmbedResponseSchema.parse(data);
  };
}

const aiService = new AiService(aiDao);
export default aiService;
