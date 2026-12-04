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
import { BadRequestError, NotFoundError } from '#/utils/http-errors.js';
import { withTransaction } from '#/utils/with-transaction.js';
import type { Knex } from 'knex';
import type Stripe from 'stripe';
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

  private getVndPerUsdRate = async (): Promise<number> => {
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

  private convertVndToUsdCents = (
    amountVnd: number,
    vndPerUsd: number,
  ): number => {
    const usdCents = Math.round((amountVnd / vndPerUsd) * 100);
    if (usdCents < STRIPE_USD_MIN_CENTS) {
      throw new BadRequestError(
        'Order amount is below Stripe minimum ($0.50 USD)',
      );
    }
    return usdCents;
  };

  private resolveProvider(
    methodType: CreateSavedPaymentMethodInput['methodType'],
  ): PaymentProvider {
    switch (methodType) {
      case 'INTERNATIONAL_CARD':
        return 'STRIPE';
      case 'DOMESTIC_CARD':
        return 'VNPAY';
      default:
        throw new BadRequestError(
          `Payment method type "${methodType}" cannot be saved as a payment method`,
        );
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
          `Unsupported card network: ${brand ?? 'unknown'}. Only VISA and MASTERCARD are supported.`,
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
      // 1. CASH, VIETQR, or one-time VNPAY (DOMESTIC_CARD)
      let paymentCreatePayload: CreatePaymentRecordInput = {
        orderId,
        paymentMethod,
        ...payload,
      };

      if (!paymentMethodId) {
        const payment = await this.paymentDao.create(paymentCreatePayload, t);
        if (paymentMethod === 'DOMESTIC_CARD') {
          const paymentUrl = this.vnpService.createPaymentUrl(
            orderId,
            Number(payload.amount),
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
        throw new NotFoundError('Saved payment method not found');
      }

      const paymentProvider = this.resolveProvider(
        savedPaymentMethod.methodType,
      );
      const [paymentProfile] = await this.paymentProfileDao.getByCustomerId(
        customerId,
        paymentProvider,
      );

      if (savedPaymentMethod.paymentProfileId !== paymentProfile?.id) {
        throw new BadRequestError(
          'Payment profile not found for this customer',
        );
      }

      const paymentSource: CreatePaymentRecordInput['paymentSource'] =
        savedPaymentMethod.methodType === 'INTERNATIONAL_CARD'
          ? {
              type: 'INTERNATIONAL_CARD',
              maskedNumber: savedPaymentMethod.maskedNumber,
              cardHolderName: savedPaymentMethod.cardHolderName,
              network: savedPaymentMethod.network,
            }
          : {
              type: 'DOMESTIC_CARD',
              maskedNumber: savedPaymentMethod.maskedNumber,
              cardHolderName: savedPaymentMethod.cardHolderName,
              bankCode: savedPaymentMethod.bankCode,
              bankBin: savedPaymentMethod.bankBin,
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

  public createPaymentMethod = async (
    payload: CreateSavedPaymentMethodInput,
    customerId: string,
  ): Promise<SavedPaymentMethod> => {
    const paymentProvider = this.resolveProvider(payload.methodType);

    return await withTransaction(async (t) => {
      let [profile] = await this.paymentProfileDao.getByCustomerId(
        customerId,
        paymentProvider,
        t,
      );

      if (!profile) {
        const user = await this.userDao.getById(customerId);
        if (!user) {
          throw new NotFoundError('Customer not found');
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
          t,
        );
      }

      let persistPayload: PersistSavedPaymentMethodInput;

      if (payload.methodType === 'INTERNATIONAL_CARD') {
        const stripeMethod = await this.stripeService.attachPaymentMethod(
          payload.providerMethodId,
          profile.providerCustomerId,
        );

        if (!stripeMethod.card) {
          throw new BadRequestError('Attached payment method is not a card');
        }

        persistPayload = {
          providerMethodId: stripeMethod.id,
          methodType: payload.methodType,
          maskedNumber: `**** **** **** ${stripeMethod.card.last4}`,
          cardHolderName:
            stripeMethod.billing_details?.name?.trim() ||
            payload.cardHolderName,
          isDefault: payload.isDefault ?? false,
          network: this.mapStripeCardNetwork(stripeMethod.card.brand),
          expiryMonth: stripeMethod.card.exp_month,
          expiryYear: stripeMethod.card.exp_year,
        };
      } else {
        persistPayload = payload;
      }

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
