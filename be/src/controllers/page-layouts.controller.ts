import { PutLayoutComponent } from '#/models/layout-components/layout-components.model.js';
import pageLayoutService, {
	PageLayoutService,
} from '#/services/pages/page-layouts.service.js';
import { AuthenticatedRequest } from '#/types/request.types.js';
import asyncHandler from '#/utils/asyncHandler.js';
import { Request, Response } from 'express';

export class PageLayoutController {
  constructor(private readonly pageLayoutService: PageLayoutService) {}

  public update = asyncHandler(async (req: Request, res: Response) => {
    const { id } = req.params as { id: string };
    const { root } = req.body as { root: PutLayoutComponent };

    await this.pageLayoutService.ensurePageExists(id);
    await this.pageLayoutService.updatePage(id, root);

    return res
      .status(200)
      .json({ message: 'Page layout updated successfully' });
  });

  public updateMetadata = asyncHandler(
    async (req: AuthenticatedRequest<{ id: string }>, res: Response) => {
      const { id } = req.params;
      const vendorId = req.user.id;

      const data = await this.pageLayoutService.updatePageMetadata(
        id,
        vendorId,
        req.body,
      );

      return res.status(200).json({ data });
    },
  );

  public remove = asyncHandler(
    async (req: AuthenticatedRequest<{ id: string }>, res: Response) => {
      await this.pageLayoutService.deletePage(req.params.id, req.user.id);
      return res.status(204).send();
    },
  );
}

const pageLayoutController = new PageLayoutController(pageLayoutService);
export default pageLayoutController;
