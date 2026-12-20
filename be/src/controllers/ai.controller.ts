import aiService, { AiService } from '#/services/ai/ai.service.js';
import { AuthenticatedRequest } from '#/types/request.types.js';
import asyncHandler from '#/utils/asyncHandler.js';
import { Request, Response } from 'express';

export class AiController {
  constructor(private readonly aiService: AiService) {}

  public health = asyncHandler(async (_req: Request, res: Response) => {
    const data = await this.aiService.health();
    return res.status(200).json({ data });
  });

  private async withAbortSignal<T>(
    res: Response,
    fn: (signal: AbortSignal) => Promise<T>,
  ): Promise<void> {
    const abortController = new AbortController();
    const onClose = () => {
      if (!res.writableEnded) {
        abortController.abort();
      }
    };
    res.on('close', onClose);

    try {
      const data = await fn(abortController.signal);
      if (!res.writableEnded) {
        res.status(200).json({ data });
      }
    } catch (err) {
      if (abortController.signal.aborted) {
        return;
      }
      throw err;
    } finally {
      res.off('close', onClose);
    }
  }

  public chat = asyncHandler(
    async (req: AuthenticatedRequest, res: Response) => {
      await this.withAbortSignal(res, async (signal) => {
        req.setTimeout(0);
        res.setTimeout(0);
        return await this.aiService.chat(req.body, req.user.id, signal);
      });
    },
  );

  public vendorChat = asyncHandler(
    async (req: AuthenticatedRequest, res: Response) => {
      await this.withAbortSignal(res, async (signal) => {
        req.setTimeout(0);
        res.setTimeout(0);
        return await this.aiService.vendorChat(req.body, req.user.id, signal);
      });
    },
  );

  public getStorefrontSessions = asyncHandler(
    async (
      req: AuthenticatedRequest<{ storefrontId: string }>,
      res: Response,
    ) => {
      const data = await this.aiService.getStorefrontSessions(
        req.params.storefrontId,
        req.user.id,
      );
      return res.status(200).json({ data });
    },
  );

  public getReleaseSessions = asyncHandler(
    async (req: AuthenticatedRequest<{ releaseId: string }>, res: Response) => {
      const data = await this.aiService.getReleaseSessions(
        req.params.releaseId,
        req.user.id,
      );
      return res.status(200).json({ data });
    },
  );

  public getSessionMessages = asyncHandler(
    async (req: AuthenticatedRequest<{ sessionId: string }>, res: Response) => {
      const data = await this.aiService.getSessionMessages(
        req.params.sessionId,
        req.user.id,
      );
      return res.status(200).json({ data });
    },
  );

  public updateSessionTitle = asyncHandler(
    async (req: AuthenticatedRequest<{ sessionId: string }>, res: Response) => {
      const data = await this.aiService.updateSessionTitle(
        req.params.sessionId,
        req.user.id,
        req.body,
      );
      return res.status(200).json({ data });
    },
  );

  public deleteSession = asyncHandler(
    async (req: AuthenticatedRequest<{ sessionId: string }>, res: Response) => {
      await this.aiService.deleteSession(req.params.sessionId, req.user.id);
      return res.status(204).send();
    },
  );

  public rejectPatch = asyncHandler(
    async (req: AuthenticatedRequest<{ messageId: string }>, res: Response) => {
      const data = await this.aiService.rejectPatch(
        req.params.messageId,
        req.user.id,
      );
      return res.status(200).json({ data });
    },
  );

  public embed = asyncHandler(
    async (req: AuthenticatedRequest, res: Response) => {
      const data = await this.aiService.embed(req.body);
      return res.status(200).json({ data });
    },
  );
}

const aiController = new AiController(aiService);
export default aiController;
