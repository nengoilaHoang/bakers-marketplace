import type { Request, Response } from 'express';

import { CreateSavedPaymentMethodSchema } from '#/models/payments/payment-profiles.model.js';
import paymentService from '#/services/payments.service.js';
import vnpService from '#/services/vnp.service.js';
import type { AuthenticatedRequest } from '#/types/request.types.js';
import asyncHandler from '#/utils/asyncHandler.js';

class PaymentController {
  private readonly paymentService = paymentService;
  private readonly vnpService = vnpService;

  public getSavedPaymentMethods = asyncHandler(
    async (req: AuthenticatedRequest, res: Response): Promise<void> => {
      const methods = await this.paymentService.getSavedPaymentMethods(
        req.user.id,
      );

      res.status(200).json({ data: methods });
    },
  );

  public createPaymentMethod = asyncHandler(
    async (req: AuthenticatedRequest, res: Response): Promise<void> => {
      const input = CreateSavedPaymentMethodSchema.parse(req.body);
      const method = await this.paymentService.createPaymentMethod(
        input,
        req.user.id,
      );

      res.status(201).json({ data: method });
    },
  );

  public handleVnpayReturn = asyncHandler(
    async (req: Request, res: Response): Promise<void> => {
      const result = this.vnpService.handleReturn(
        req.query as Record<string, unknown>,
      );

      if (!result.isValidSignature) {
        res.status(400).json({
          message: 'Invalid VNPay signature',
          data: result,
        });
        return;
      }

      res.status(200).json({ data: result });
    },
  );

  public handleVnpIpn = asyncHandler(
    async (req: Request, res: Response): Promise<void> => {
      const result = await this.vnpService.handleIpn(
        req.query as Record<string, unknown>,
      );

      res.status(200).json(result);
    },
  );

  public getFxRate = asyncHandler(
    async (_req: AuthenticatedRequest, res: Response): Promise<void> => {
      const data = await this.paymentService.getFxRate();
      res.status(200).json({ data });
    },
  );
}

export default new PaymentController();
