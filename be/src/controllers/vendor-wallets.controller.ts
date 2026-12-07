import type { Response } from 'express';

import { WalletEntryQuerySchema } from '#/models/payouts/payouts.model.js';
import vendorWalletService from '#/services/payments/vendor-wallets.service.js';
import { AuthenticatedRequest } from '#/types/request.types.js';
import asyncHandler from '#/utils/asyncHandler.js';

class VendorWalletController {
  private readonly vendorWalletService = vendorWalletService;

  public getWallet = asyncHandler(
    async (req: AuthenticatedRequest, res: Response): Promise<void> => {
      res
        .status(200)
        .json({ data: await this.vendorWalletService.getWallet(req.user.id) });
    },
  );

  public getEntries = asyncHandler(
    async (req: AuthenticatedRequest, res: Response): Promise<void> => {
      const query = WalletEntryQuerySchema.parse(req.query);
      res
        .status(200)
        .json(await this.vendorWalletService.getEntries(req.user.id, query));
    },
  );
}

export default new VendorWalletController();
