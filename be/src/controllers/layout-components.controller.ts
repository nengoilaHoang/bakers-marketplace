import { BatchLayoutComponentPayload } from '#/models/layout-components/layout-components.model.js';
import { CollectionDataSourceSchema } from '#/models/layout-components/repeater/base-repeater-components.model.js';
import layoutComponentService, {
    LayoutComponentService,
} from '#/services/pages/layout-component.service.js';
import type { AuthenticatedRequest } from '#/types/request.types.js';
import asyncHandler from '#/utils/asyncHandler.js';
import { Request, Response } from 'express';

export class LayoutComponentController {
  constructor(
    private readonly layoutComponentService: LayoutComponentService,
  ) {}

  public saveBatch = asyncHandler(
    async (
      req: Request<undefined, undefined, BatchLayoutComponentPayload>,
      res: Response,
    ) => {
      const payload = req.body;
      await this.layoutComponentService.saveBatch(payload);
      return res.status(200).json({
        message: 'Layout components saved successfully',
      });
    },
  );

  public deleteBatch = asyncHandler(async (req: Request, res: Response) => {
    const { ids } = req.body as { ids: string[] };

    // 1. Validate the components belong to vendor
    // TODO: Implement validation logic

    // 2. Delete
    await this.layoutComponentService.delete(ids);

    return res.status(200).json({
      message: 'Layout components deleted successfully',
    });
  });

  public testDataSource = asyncHandler(
    async (req: AuthenticatedRequest, res: Response) => {
      const dataSource = CollectionDataSourceSchema.parse(req.body);
      const data = await this.layoutComponentService.testDataSource(
        req.user.id,
        dataSource,
      );
      return res.status(200).json({ data });
    },
  );
}

const layoutComponentController = new LayoutComponentController(
  layoutComponentService,
);
export default layoutComponentController;
