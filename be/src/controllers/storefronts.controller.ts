import storefrontReleaseService, {
	StorefrontReleaseService,
} from '#/services/storefronts/storefront-releases.service.js';
import storefrontService, {
	StorefrontService,
} from '#/services/storefronts/storefronts.service.js';
import { AuthenticatedRequest } from '#/types/request.types.js';
import asyncHandler from '#/utils/asyncHandler.js';
import { withTransaction } from '#/utils/with-transaction.js';
import { Request, Response } from 'express';

export class StorefrontController {
  constructor(
    private readonly storefrontService: StorefrontService,
    private readonly storefrontReleaseService: StorefrontReleaseService,
  ) {}

  public getPublicStorefrontPage = asyncHandler(
    async (
      req: Request<{ domain: string; slug: string }, unknown, unknown, unknown>,
      res: Response,
    ) => {
      const { domain, slug } = req.params;

      const data = await this.storefrontService.getPublicStorefrontPage(
        domain,
        slug,
      );
      return res.status(200).json({
        data,
      });
    },
  );

  public listPublicShops = asyncHandler(
    async (req: Request<unknown, unknown, unknown, { q?: unknown }>, res: Response) => {
      const query = typeof req.query.q === 'string' ? req.query.q : undefined;
      const data = await this.storefrontService.listPublicShops(query);
      return res.status(200).json({ data });
    },
  );

  public getNavPages = asyncHandler(
    async (req: Request<{ domain: string }>, res: Response) => {
      const { domain } = req.params;

      const data = await this.storefrontService.getNavPages(domain);
      return res.status(200).json({
        data,
      });
    },
  );

  public getMyStorefront = asyncHandler(
    async (req: AuthenticatedRequest, res: Response) => {
      const userId = req.user.id;
      const simpleStorefront =
        await this.storefrontService.getVendorStorefront(userId);
      return res.status(200).json({
        data: simpleStorefront,
      });
    },
  );

  public getMyBrand = asyncHandler(
    async (req: AuthenticatedRequest, res: Response) => {
      const data = await this.storefrontService.getVendorBrand(req.user.id);
      return res.set('Cache-Control', 'no-store').json({ data });
    },
  );

  public updateMyBrand = asyncHandler(
    async (req: AuthenticatedRequest, res: Response) => {
      const data = await this.storefrontService.updateVendorBrand(req.user.id, req.body);
      return res.json({ data });
    },
  );

  public getActiveRelease = asyncHandler(
    async (req: AuthenticatedRequest<{ id: string }>, res: Response) => {
      const { id: storefrontId } = req.params;
      const vendorId = req.user.id;

      const data = await this.storefrontService.getActiveRelease(
        storefrontId,
        vendorId,
      );

      return res.status(200).json({
        data,
      });
    },
  );

  public getRelease = asyncHandler(
    async (req: AuthenticatedRequest<{ releaseId: string }>, res: Response) => {
      const { releaseId } = req.params;
      const vendorId = req.user.id;

      const data = await this.storefrontReleaseService.getRelease(
        releaseId,
        vendorId,
      );

      return res.status(200).json({
        data,
      });
    },
  );

  public copyRelease = asyncHandler(
    async (req: AuthenticatedRequest<{ releaseId: string }>, res: Response) => {
      const { releaseId } = req.params;
      const vendorId = req.user.id;

      const data = await this.storefrontReleaseService.copyRelease(
        releaseId,
        vendorId,
        req.body,
      );

      return res.status(201).json({
        data,
      });
    },
  );

  public activateRelease = asyncHandler(
    async (req: AuthenticatedRequest<{ releaseId: string }>, res: Response) => {
      const { releaseId } = req.params;
      const vendorId = req.user.id;

      const data = await this.storefrontReleaseService.activateRelease(
        releaseId,
        vendorId,
      );

      return res.status(200).json({
        data,
      });
    },
  );

  public deleteRelease = asyncHandler(
    async (req: AuthenticatedRequest<{ releaseId: string }>, res: Response) => {
      const { releaseId } = req.params;
      const vendorId = req.user.id;

      const data = await this.storefrontReleaseService.deleteRelease(
        releaseId,
        vendorId,
      );

      return res.status(200).json({
        data,
      });
    },
  );

  public updateRelease = asyncHandler(
    async (req: AuthenticatedRequest<{ releaseId: string }>, res: Response) => {
      const { releaseId } = req.params;
      const vendorId = req.user.id;

      const data = await this.storefrontReleaseService.updateReleaseName(
        releaseId,
        vendorId,
        req.body,
      );

      return res.status(200).json({
        data,
      });
    },
  );

  public updateThemeSettings = asyncHandler(
    async (req: AuthenticatedRequest<{ releaseId: string }>, res: Response) => {
      const { releaseId } = req.params;
      const vendorId = req.user.id;

      const data = await this.storefrontService.updateThemeSettings(
        releaseId,
        vendorId,
        req.body,
      );

      return res.status(200).json({
        data,
      });
    },
  );

  public createReleasePage = asyncHandler(
    async (
      req: AuthenticatedRequest<{ releaseId: string }, {}>,
      res: Response,
    ) => {
      const { releaseId } = req.params;
      const payload = req.body;
      const vendorId = req.user.id;

      const [, data] = await withTransaction(async (trx) => {
        return await Promise.all([
          this.storefrontService.checkReleaseOwnership(
            releaseId,
            vendorId,
            trx,
          ),
          this.storefrontService.createReleasePage(releaseId, payload, trx),
        ]);
      });

      return res.status(200).json({
        data,
      });
    },
  );

  public getReleasePages = asyncHandler(
    async (req: AuthenticatedRequest<{ releaseId: string }>, res: Response) => {
      const { releaseId } = req.params;
      const vendorId = req.user.id;

      const [, data] = await Promise.all([
        this.storefrontService.checkReleaseOwnership(releaseId, vendorId),
        this.storefrontService.getReleasePages(releaseId),
      ]);

      return res.status(200).json({
        data,
      });
    },
  );

  public getReleaseSummaryPages = asyncHandler(
    async (req: AuthenticatedRequest<{ releaseId: string }>, res: Response) => {
      const { releaseId } = req.params;
      const vendorId = req.user.id;

      const [, data] = await Promise.all([
        this.storefrontService.checkReleaseOwnership(releaseId, vendorId),
        this.storefrontService.getReleaseSummaryPages(releaseId),
      ]);

      return res.status(200).json({
        data,
      });
    },
  );
}

const storefrontController = new StorefrontController(
  storefrontService,
  storefrontReleaseService,
);
export default storefrontController;
