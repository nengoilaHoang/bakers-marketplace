import aiDao, { AiDao } from '#/daos/ai/ai.dao.js';
import { MessageSenderSchema } from '#/models/ai/enums.model.js';
import { StorefrontPatchSchema } from '#/models/ai/patches.model.js';
import {
	HttpError,
	InternalServerError,
	NotFoundError,
	UnprocessableEntityError,
} from '#/utils/http-errors.js';
import camelcaseKeys from 'camelcase-keys';
import { z } from 'zod';

export const AiHistoryMessageSchema = z.object({
  sender: MessageSenderSchema,
  content: z.string().default(''),
  toolCalls: z.json().nullable().optional(),
  toolCallId: z.string().nullable().optional(),
  toolName: z.string().nullable().optional(),
  toolResult: z.json().nullable().optional(),
});

export const AiChatRequestSchema = z.union([
  z.object({
    releaseId: z.uuidv4(),
    messages: z.array(AiHistoryMessageSchema).min(1),
    context: z.record(z.string(), z.json()).default({}),
  }),
  z.object({
    sessionId: z.uuidv4(),
    messages: z.array(AiHistoryMessageSchema).min(1),
    context: z.record(z.string(), z.json()).default({}),
  }),
]);

export const GeneratedMessageSchema = z.object({
  sender: z.enum(['TOOL', 'ASSISTANT']),
  content: z.string().default(''),
  isInternal: z.boolean().default(false),
  toolCalls: z.json().nullable().optional(),
  toolCallId: z.string().nullable().optional(),
  toolName: z.string().nullable().optional(),
  toolResult: z.json().nullable().optional(),
  proposedPatch: StorefrontPatchSchema.nullable().optional(),
});

export const AiChatResponseSchema = z.object({
  messages: z.array(GeneratedMessageSchema),
});

export const UpdateAiSessionTitleSchema = z.object({
  title: z.string().trim().min(1).max(255),
});

export type UpdateAiSessionTitle = z.infer<typeof UpdateAiSessionTitleSchema>;

export const AiEmbedRequestSchema = z.object({
  texts: z.array(z.string().min(1)).min(1),
});

export const AiEmbedResponseSchema = z.object({
  embeddings: z.array(z.array(z.number())),
});

export type AiChatRequest = z.infer<typeof AiChatRequestSchema>;
export type AiChatResponse = z.infer<typeof AiChatResponseSchema>;
export type AiEmbedRequest = z.infer<typeof AiEmbedRequestSchema>;
export type AiEmbedResponse = z.infer<typeof AiEmbedResponseSchema>;

const AI_SERVICE_URL = process.env.AI_SERVICE_URL ?? 'http://ai:8000';
const AI_SERVICE_SECRET = process.env.GOOGLE_API_KEY ?? '';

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
    let response: Response;
    try {
      response = await fetch(`${this.baseUrl}${path}`, {
        ...init,
        headers: {
          ...this.getHeaders(),
          ...(init?.headers as Record<string, string> | undefined),
        },
      });
    } catch (error) {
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

  public health = async (): Promise<{ status: string }> => {
    const data = await this.request('/health', { method: 'GET' });
    return z.object({ status: z.string() }).parse(data);
  };

  public chat = async (
    payload: unknown,
    userId: string,
  ): Promise<AiChatResponse> => {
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

    const data = await this.request('/chat', {
      method: 'POST',
      body: JSON.stringify({
        session_id: sessionId,
        messages: parsed.data.messages.map((msg) => ({
          sender: msg.sender,
          content: msg.content,
          tool_calls: msg.toolCalls ?? null,
          tool_call_id: msg.toolCallId ?? null,
          tool_name: msg.toolName ?? null,
          tool_result: msg.toolResult ?? null,
        })),
        context: parsed.data.context,
      }),
    });

    const validated = AiChatResponseSchema.safeParse(data);
    if (!validated.success) {
      console.error(
        '[AI_SERVICE] Invalid chat response:',
        validated.error.issues,
      );
      throw new HttpError(502, 'Phản hồi từ dịch vụ AI không hợp lệ.');
    }

    // Save the session messages to the database
    const savedMessages = await this.aiDao.createAiMessages(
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
        proposedPatch: msg.proposedPatch ?? null,
      })),
    );

    return savedMessages;
  };

  public getReleaseSessions = async (releaseId: string, userId: string) => {
    const parsedId = z.uuidv4().safeParse(releaseId);
    if (!parsedId.success) {
      throw new UnprocessableEntityError('Invalid release ID.');
    }

    return await this.aiDao.getDesignSessionsByReleaseId(parsedId.data, userId);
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
