import orderDAO from '#/daos/orders/orders.dao.js';
import paymentProfileDao, {
	PaymentProfileDao,
} from '#/daos/payment/payment-profiles.dao.js';
import paymentDao, {
	CreatePaymentRecordInput,
	PaymentDao,
} from '#/daos/payment/payments.dao.js';
import savedPaymentMethodDao, {
	SavedPaymentMethodDao,
} from '#/daos/payment/saved-payment-methods.dao.js';
import userDao, { UserDAO } from '#/daos/users/users.dao.js';
import {
	type CreateSavedPaymentMethodInput,
	type PaymentProvider,
	type PersistSavedPaymentMethodInput,
	type SavedPaymentMethod,
} from '#/models/payments/payment-profiles.model.js';
import {
	CreditCardNetwork,
	PaymentMethod,
	PaymentStatus,
} from '#/models/payments/payments.model.js';
import {
	BadRequestError,
	ConflictError,
	InternalServerError,
	NotFoundError,
} from '#/utils/http-errors.js';
import { withTransaction } from '#/utils/with-transaction.js';
import type { Knex } from 'knex';
import Stripe from 'stripe';

export type CardRemovalPlan = {
  // Active pre-orders paid with the card (they move to `replacement`)
  preOrders: { id: string; currentStatus: string; startDate: Date }[];
  replacement: { id: string; maskedNumber: string } | null;
  // Pre-orders use the card and there is no other card to move them to
  blocked: boolean;
};
import stripeService, { StripeService } from './stripe.service.js';
import vnpService, { type VNPService } from './vnp.service.js';

const FALLBACK_VND_PER_USD = 25_400;
const FX_CACHE_TTL_MS = 60 * 60 * 1000; // 1 hour
const STRIPE_USD_MIN_CENTS = 50; // $0.50 USD minimum

export class PaymentService {
  private cachedVndPerUsd: { rate: number; expiresAt: number } | null = null;

  constructor(
    private readonly stripeService: StripeService,
    private readonly vnpService: VNPService,
    private readonly paymentDao: PaymentDao,
    private readonly paymentProfileDao: PaymentProfileDao,
    private readonly savedPaymentMethodDao: SavedPaymentMethodDao,
    private readonly userDao: UserDAO,
  ) {}

  private readonly getVndPerUsdRate = async (): Promise<number> => {
    const envRate = Number(process.env.VND_PER_USD_RATE);
    if (Number.isFinite(envRate) && envRate > 0) {
      return envRate;
    }

    if (this.cachedVndPerUsd && Date.now() < this.cachedVndPerUsd.expiresAt) {
      return this.cachedVndPerUsd.rate;
    }

    try {
      const res = await fetch('https://open.er-api.com/v6/latest/USD', {
        signal: AbortSignal.timeout(3000),
      });
      if (res.ok) {
        const json = (await res.json()) as {
          rates?: Record<string, number>;
        };
        const rate = json.rates?.VND;
        if (typeof rate === 'number' && Number.isFinite(rate) && rate > 0) {
          this.cachedVndPerUsd = {
            rate,
            expiresAt: Date.now() + FX_CACHE_TTL_MS,
          };
          return rate;
        }
      }
    } catch {
      // Fallback to cached/default rate when offline or timed out
    }

    return this.cachedVndPerUsd?.rate ?? FALLBACK_VND_PER_USD;
  };

  public getFxRate = async (): Promise<{
    vndPerUsd: number;
    minUsdCents: number;
  }> => {
    const vndPerUsd = await this.getVndPerUsdRate();
    return {
      vndPerUsd,
      minUsdCents: STRIPE_USD_MIN_CENTS,
    };
  };

  private readonly convertVndToUsdCents = (
    amountVnd: number,
    vndPerUsd: number,
  ): number => {
    const usdCents = Math.round((amountVnd / vndPerUsd) * 100);
    if (usdCents < STRIPE_USD_MIN_CENTS) {
      throw new BadRequestError('Giá trị đơn quá nhỏ để thanh toán bằng thẻ.');
    }
    return usdCents;
  };

  private resolveProvider(
    methodType: CreateSavedPaymentMethodInput['methodType'],
  ): PaymentProvider {
    switch (methodType) {
      case 'INTERNATIONAL_CARD':
        return 'STRIPE';
      default:
        throw new BadRequestError(`Phương thức thanh toán này không lưu được.`);
    }
  }

  private mapStripeCardNetwork(brand?: string | null): CreditCardNetwork {
    switch (brand?.toLowerCase()) {
      case 'visa':
        return 'VISA';
      case 'mastercard':
        return 'MASTERCARD';
      default:
        throw new BadRequestError(
          `Loại thẻ này chưa được hỗ trợ. Chỉ nhận thẻ VISA và MASTERCARD.`,
        );
    }
  }

  public createPayment = async (
    customerId: string,
    orderId: string,
    payload: { amount: number; currency: string },
    paymentMethod: PaymentMethod,
    paymentMethodId?: string,
    offSession: boolean = false,
    ipAddr?: string,
    trx?: Knex.Transaction,
    manualCapture: boolean = false,
  ): Promise<
    Awaited<ReturnType<PaymentDao['create']>> & { paymentUrl?: string }
  > => {
    return await withTransaction(async (t) => {
      // 1. CASH or one-time VNPAY (ATM / QR_CODE)
      let paymentCreatePayload: CreatePaymentRecordInput = {
        orderId,
        paymentMethod,
        ...payload,
      };

      if (!paymentMethodId) {
        const payment = await this.paymentDao.create(paymentCreatePayload, t);
        if (paymentMethod === 'ATM' || paymentMethod === 'QR_CODE') {
          const paymentUrl = this.vnpService.createPaymentUrl(
            orderId,
            Number(payload.amount),
            paymentMethod,
            `Thanh toan don hang ${orderId}`,
            ipAddr,
          );
          return { ...payment, paymentUrl };
        }
        return payment;
      }

      // 2. INTERNATIONAL CARDS
      const savedPaymentMethod =
        await this.savedPaymentMethodDao.getById(paymentMethodId);
      if (!savedPaymentMethod) {
        throw new NotFoundError('Không tìm thấy thẻ đã lưu.');
      }

      const paymentProvider = this.resolveProvider(
        savedPaymentMethod.methodType,
      );
      const [paymentProfile] = await this.paymentProfileDao.getByCustomerId(
        customerId,
        paymentProvider,
      );

      if (savedPaymentMethod.paymentProfileId !== paymentProfile?.id) {
        throw new BadRequestError('Bạn chưa có thẻ thanh toán nào.');
      }

      const paymentSource: CreatePaymentRecordInput['paymentSource'] = {
        type: 'INTERNATIONAL_CARD',
        maskedNumber: savedPaymentMethod.maskedNumber,
        cardHolderName: savedPaymentMethod.cardHolderName,
        network: savedPaymentMethod.network,
      };

      paymentCreatePayload = {
        ...paymentCreatePayload,
        paymentSource,
      };

      const payment = await this.paymentDao.create(paymentCreatePayload, t);

      try {
        const isVnd = payload.currency.toUpperCase() === 'VND';
        const vndPerUsd = isVnd ? await this.getVndPerUsdRate() : undefined;
        const stripeAmount =
          isVnd && vndPerUsd
            ? this.convertVndToUsdCents(Number(payload.amount), vndPerUsd)
            : Math.round(Number(payload.amount));
        const stripeCurrency = isVnd ? 'usd' : payload.currency.toLowerCase();

        const paymentIntent = await this.stripeService.createPayment(
          stripeAmount,
          stripeCurrency,
          paymentProfile.providerCustomerId,
          savedPaymentMethod.providerMethodId,
          offSession,
          manualCapture,
          isVnd && vndPerUsd
            ? {
                orderId,
                originalAmountVnd: String(payload.amount),
                vndPerUsd: String(vndPerUsd),
              }
            : { orderId },
        );

        if (paymentIntent.status === 'requires_capture') {
          return await this.paymentDao.updateStatus(
            payment.id,
            {
              paymentStatus: 'PROCESSING',
              transactionRef: paymentIntent.id,
            },
            t,
          );
        }

        if (paymentIntent.status === 'succeeded') {
          return await this.paymentDao.updateStatus(
            payment.id,
            {
              paymentStatus: 'SUCCESSFUL',
              transactionRef: paymentIntent.id,
              paidAt: new Date(),
            },
            t,
          );
        }

        if (paymentIntent.status === 'canceled') {
          return await this.paymentDao.updateStatus(
            payment.id,
            {
              paymentStatus: 'FAILED',
              transactionRef: paymentIntent.id,
            },
            t,
          );
        }

        return await this.paymentDao.updateStatus(
          payment.id,
          {
            paymentStatus: 'PROCESSING',
            transactionRef: paymentIntent.id,
          },
          t,
        );
      } catch (error) {
        const piId =
          error instanceof Stripe.errors.StripeError &&
          error.code === 'authentication_required'
            ? (error.raw as { payment_intent?: { id?: string } } | undefined)
                ?.payment_intent?.id
            : undefined;
        if (piId) {
          return await this.paymentDao.updateStatus(
            payment.id,
            {
              paymentStatus: 'PROCESSING',
              transactionRef: piId,
            },
            t,
          );
        }
        await this.paymentDao.updateStatus(
          payment.id,
          {
            paymentStatus: 'FAILED',
          },
          t,
        );
        throw error;
      }
    }, trx);
  };

  public getOrderPaymentClientSecret = async (
    orderId: string,
    customerId: string,
  ): Promise<{ clientSecret: string | null; requiresAction: boolean }> => {
    const owner = await orderDAO.getOwner(orderId);
    if (owner?.orderedBy !== customerId) {
      throw new NotFoundError('Không tìm thấy đơn hàng.');
    }

    const payment = await this.paymentDao.getByOrderId(orderId);
    if (
      payment?.paymentMethod !== 'INTERNATIONAL_CARD' ||
      !payment.transactionRef ||
      payment.paymentStatus === 'SUCCESSFUL'
    ) {
      return { clientSecret: null, requiresAction: false };
    }

    const pi = await this.stripeService.retrievePaymentIntent(
      payment.transactionRef,
    );
    if (pi.status !== 'requires_action' || !pi.client_secret) {
      return { clientSecret: null, requiresAction: false };
    }

    return { clientSecret: pi.client_secret, requiresAction: true };
  };

  public captureStripeOrderPayment = async (
    orderId: string,
    finalAmount: number,
  ) => {
    const payment = await this.paymentDao.getByOrderId(orderId, 'PROCESSING');

    if (payment?.paymentMethod !== 'INTERNATIONAL_CARD') return;

    const pi = await this.stripeService.retrievePaymentIntent(
      payment.transactionRef!,
    );
    const lockedRate = Number(pi.metadata?.vndPerUsd);
    const amountToCapture =
      pi.currency === 'usd' && Number.isFinite(lockedRate) && lockedRate > 0
        ? Math.min(
            pi.amount,
            this.convertVndToUsdCents(finalAmount, lockedRate),
          )
        : Math.min(
            pi.amount,
            Math.round(pi.amount * (finalAmount / payment.amount)),
          );

    await this.stripeService.capturePayment(
      payment.transactionRef!,
      amountToCapture,
    );

    return await withTransaction(async (t) => {
      await this.paymentDao.updateStatus(
        payment.id,
        {
          paymentStatus: 'SUCCESSFUL',
          paidAt: new Date(),
        },
        t,
      );
    });
  };

  private ensurePaymentProfile = async (
    customerId: string,
    paymentProvider: 'STRIPE' | 'VNPAY',
    trx?: Knex.Transaction,
  ) => {
    let [profile] = await this.paymentProfileDao.getByCustomerId(
      customerId,
      paymentProvider,
      trx,
    );

    if (!profile) {
      const user = await this.userDao.getById(customerId);
      if (!user) {
        throw new NotFoundError('Không tìm thấy khách hàng.');
      }

      const providerCustomerId =
        paymentProvider === 'STRIPE'
          ? (
              await this.stripeService.createCustomer({
                name: user.displayName,
                email: user.email,
              })
            ).id
          : customerId;

      profile = await this.paymentProfileDao.createPaymentProfile(
        {
          customerId,
          paymentProvider,
          providerCustomerId,
        },
        trx,
      );
    }

    return profile;
  };

  public createCardSetupIntent = async (
    customerId: string,
  ): Promise<{ clientSecret: string }> => {
    const profile = await withTransaction((t) =>
      this.ensurePaymentProfile(customerId, 'STRIPE', t),
    );
    const setupIntent = await this.stripeService.createSetupIntent(
      profile.providerCustomerId,
    );
    if (!setupIntent.client_secret) {
      throw new InternalServerError('Không thể tạo phiên xác thực thẻ.');
    }
    return { clientSecret: setupIntent.client_secret };
  };

  public createPaymentMethod = async (
    payload: CreateSavedPaymentMethodInput,
    customerId: string,
  ): Promise<SavedPaymentMethod> => {
    const paymentProvider = this.resolveProvider(payload.methodType);

    return await withTransaction(async (t) => {
      const profile = await this.ensurePaymentProfile(
        customerId,
        paymentProvider,
        t,
      );

      const retrieved = await this.stripeService.retrievePaymentMethod(
        payload.providerMethodId,
      );
      const stripeMethod =
        retrieved.customer === profile.providerCustomerId
          ? retrieved
          : await this.stripeService.attachPaymentMethod(
              payload.providerMethodId,
              profile.providerCustomerId,
            );

      if (!stripeMethod.card) {
        throw new BadRequestError(
          'Phương thức thanh toán này không phải là thẻ.',
        );
      }

      const persistPayload: PersistSavedPaymentMethodInput = {
        providerMethodId: stripeMethod.id,
        methodType: payload.methodType,
        maskedNumber: `**** **** **** ${stripeMethod.card.last4}`,
        cardHolderName:
          stripeMethod.billing_details?.name?.trim() || payload.cardHolderName,
        isDefault: payload.isDefault ?? false,
        network: this.mapStripeCardNetwork(stripeMethod.card.brand),
        expiryMonth: stripeMethod.card.exp_month,
        expiryYear: stripeMethod.card.exp_year,
      };

      return await this.savedPaymentMethodDao.createSavedPaymentMethod(
        profile.id,
        persistPayload,
        t,
      );
    });
  };

  public refundOrderPayments = async (orderId: string, paymentId?: string) => {
    const payment = await this.paymentDao.getByOrderId(orderId);
    if (!payment) {
      return null;
    }

    let newStatus: PaymentStatus = payment.paymentStatus;

    if (payment.paymentStatus === 'PROCESSING') {
      if (
        payment.paymentMethod === 'INTERNATIONAL_CARD' &&
        payment.transactionRef
      ) {
        await this.stripeService.cancelPaymentIntent(payment.transactionRef);
      }
      newStatus = 'FAILED';
    } else if (payment.paymentStatus === 'SUCCESSFUL') {
      if (
        payment.paymentMethod === 'INTERNATIONAL_CARD' &&
        payment.transactionRef
      ) {
        await this.stripeService.refund(payment.transactionRef);
      }
      newStatus = 'REFUNDED';
    }

    return await this.paymentDao.updateStatus(payment.id, {
      paymentStatus: newStatus,
    });
  };

  public getSavedPaymentMethods = async (customerId: string) => {
    return await this.savedPaymentMethodDao.getByCustomerId(customerId);
  };

  /**
   * What removing a saved card would do. Pre-orders paid with it move to another card of the
   * customer: the default card, or the newest one when the removed card is the default. With no
   * other card, removal is blocked while such pre-orders exist.
   */
  private planCardRemoval = async (
    customerId: string,
    methodId: string,
    trx: Knex.Transaction,
  ): Promise<CardRemovalPlan & { removedIsDefault: boolean; providerMethodId: string }> => {
    const card = await this.savedPaymentMethodDao.getOwned(methodId, customerId, trx);
    if (!card) {
      throw new NotFoundError('Không tìm thấy thẻ thanh toán.');
    }

    const others = (await this.savedPaymentMethodDao.getByCustomerId(customerId))
      .filter((method) => method.id !== card.id)
      .sort((a, b) => b.createdAt.getTime() - a.createdAt.getTime());
    const replacement = others.find((method) => method.isDefault) ?? others[0] ?? null;
    const preOrders = await this.savedPaymentMethodDao.listActivePreOrdersUsing(card.id, trx);

    return {
      preOrders: preOrders.map((p) => ({ id: p.id, currentStatus: p.currentStatus, startDate: p.startDate })),
      replacement: replacement ? { id: replacement.id, maskedNumber: replacement.maskedNumber } : null,
      blocked: preOrders.length > 0 && !replacement,
      removedIsDefault: card.isDefault,
      providerMethodId: card.providerMethodId,
    };
  };

  /** Preview for the confirm step: which pre-orders would move, and to which card. */
  public getCardRemovalPlan = async (
    customerId: string,
    methodId: string,
  ): Promise<CardRemovalPlan> => {
    const { preOrders, replacement, blocked } = await withTransaction((t) =>
      this.planCardRemoval(customerId, methodId, t),
    );
    return { preOrders, replacement, blocked };
  };

  /**
   * Removes a saved card. Active pre-orders paid with it move to the replacement card first
   * (409 CARD_IN_USE when there is none), and the replacement becomes the default card when the
   * removed one was the default. The card is then detached from the Stripe customer.
   */
  public deletePaymentMethod = async (
    customerId: string,
    methodId: string,
  ): Promise<CardRemovalPlan> => {
    const plan = await withTransaction(async (t) => {
      const result = await this.planCardRemoval(customerId, methodId, t);
      if (result.blocked) {
        throw new ConflictError(
          'Thẻ này đang dùng để thanh toán cho đơn định kỳ và bạn chưa có thẻ nào khác. Hãy thêm một thẻ khác (các kỳ còn lại sẽ chuyển sang thẻ đó) hoặc huỷ đơn định kỳ trước khi gỡ thẻ.',
          'CARD_IN_USE',
        );
      }
      if (result.replacement) {
        await this.savedPaymentMethodDao.movePreOrders(
          result.preOrders.map((p) => p.id),
          result.replacement.id,
          t,
        );
        if (result.removedIsDefault) {
          await this.savedPaymentMethodDao.setDefault(result.replacement.id, t);
        }
      }
      await this.savedPaymentMethodDao.deleteById(methodId, t);
      return result;
    });

    try {
      await this.stripeService.detachPaymentMethod(plan.providerMethodId);
    } catch (error) {
      // The card is already gone from the platform; a leftover Stripe attachment is harmless
      console.error('[Stripe] detach failed for removed card', methodId, error);
    }

    return { preOrders: plan.preOrders, replacement: plan.replacement, blocked: false };
  };

  public handleStripeWebhookEvent = async (
    event: Stripe.Event,
  ): Promise<void> => {
    switch (event.type) {
      case 'payment_intent.succeeded': {
        const paymentIntent = event.data.object;
        const payment = await this.paymentDao.getByTransactionRef(
          paymentIntent.id,
        );
        if (
          !payment ||
          payment.paymentStatus === 'SUCCESSFUL' ||
          payment.paymentStatus === 'REFUNDED'
        ) {
          return;
        }
        await this.paymentDao.updateStatus(payment.id, {
          paymentStatus: 'SUCCESSFUL',
          transactionRef: paymentIntent.id,
          paidAt: new Date(),
        });
        return;
      }

      case 'payment_intent.payment_failed':
      case 'payment_intent.canceled': {
        const paymentIntent = event.data.object;
        const payment = await this.paymentDao.getByTransactionRef(
          paymentIntent.id,
        );
        if (payment?.paymentStatus !== 'PROCESSING') {
          return;
        }
        await this.paymentDao.updateStatus(payment.id, {
          paymentStatus: 'FAILED',
          transactionRef: paymentIntent.id,
        });
        return;
      }

      case 'charge.refunded': {
        const charge = event.data.object;
        const paymentIntentId =
          typeof charge.payment_intent === 'string'
            ? charge.payment_intent
            : charge.payment_intent?.id;
        if (!paymentIntentId) return;

        const payment =
          await this.paymentDao.getByTransactionRef(paymentIntentId);
        if (!payment || payment.paymentStatus === 'REFUNDED') {
          return;
        }
        await this.paymentDao.updateStatus(payment.id, {
          paymentStatus: 'REFUNDED',
        });
        return;
      }

      default:
        return;
    }
  };
}

const paymentService = new PaymentService(
  stripeService,
  vnpService,
  paymentDao,
  paymentProfileDao,
  savedPaymentMethodDao,
  userDao,
);
export default paymentService;
