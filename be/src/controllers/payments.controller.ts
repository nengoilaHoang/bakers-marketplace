import { CreateSavedPaymentMethodSchema } from '#/models/payments/payment-profiles.model.js';
import paymentService from '#/services/payments/payments.service.js';
import stripeService from '#/services/payments/stripe.service.js';
import vnpService from '#/services/payments/vnp.service.js';
import type { AuthenticatedRequest } from '#/types/request.types.js';
import asyncHandler from '#/utils/asyncHandler.js';
import { BadRequestError } from '#/utils/http-errors.js';
import type { Request, Response } from 'express';
import z from 'zod';

const IdParamsSchema = z.object({ id: z.uuid() });

class PaymentController {
  private readonly paymentService = paymentService;
  private readonly vnpService = vnpService;
  private readonly stripeService = stripeService;

  public getSavedPaymentMethods = asyncHandler(
    async (req: AuthenticatedRequest, res: Response): Promise<void> => {
      const methods = await this.paymentService.getSavedPaymentMethods(
        req.user.id,
      );

      res.status(200).json({ data: methods });
    },
  );

  public getCardRemovalPlan = asyncHandler(
    async (req: AuthenticatedRequest, res: Response): Promise<void> => {
      const data = await this.paymentService.getCardRemovalPlan(
        req.user.id,
        IdParamsSchema.parse(req.params).id,
      );
      res.status(200).json({ data });
    },
  );

  public deletePaymentMethod = asyncHandler(
    async (req: AuthenticatedRequest, res: Response): Promise<void> => {
      const data = await this.paymentService.deletePaymentMethod(
        req.user.id,
        IdParamsSchema.parse(req.params).id,
      );
      res.status(200).json({ data });
    },
  );

  public createSetupIntent = asyncHandler(
    async (req: AuthenticatedRequest, res: Response): Promise<void> => {
      const result = await this.paymentService.createCardSetupIntent(
        req.user.id,
      );
      res.status(201).json({ data: result });
    },
  );

  public getOrderPaymentClientSecret = asyncHandler(
    async (req: AuthenticatedRequest, res: Response): Promise<void> => {
      const orderId = String(req.params.orderId);
      const result = await this.paymentService.getOrderPaymentClientSecret(
        orderId,
        req.user.id,
      );
      res.status(200).json({ data: result });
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
          message: 'Chữ ký VNPay không hợp lệ.',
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

  public handleStripeIpn = asyncHandler(
    async (req: Request, res: Response): Promise<void> => {
      const signature = req.headers['stripe-signature'] as string | undefined;
      if (!signature) {
        throw new BadRequestError('Thiếu chữ ký xác thực thanh toán.');
      }
      let event: ReturnType<typeof stripeService.constructWebhook>;
      try {
        event = this.stripeService.constructWebhook(req.body, signature);
      } catch {
        throw new BadRequestError('Chữ ký xác thực thanh toán không hợp lệ.');
      }

      await this.paymentService.handleStripeWebhookEvent(event);

      res.status(200).json({ received: true });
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
