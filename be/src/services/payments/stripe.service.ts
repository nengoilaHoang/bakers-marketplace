import { InternalServerError } from '#/utils/http-errors.js';
import Stripe from 'stripe';

const STRIPE_SECRET_KEY = process.env.STRIPE_SECRET_KEY;
const STRIPE_WEBHOOK_SECRET = process.env.STRIPE_WEBHOOK_SECRET;

export class StripeService {
  private readonly stripe: Stripe;
  private readonly stripeTag = '[Stripe]';
  constructor() {
    if (!STRIPE_SECRET_KEY) {
      throw new InternalServerError(
        `${this.stripeTag} Error: Stripe secret does not exist.`,
      );
    }
    this.stripe = new Stripe(STRIPE_SECRET_KEY);
  }

  public createCustomer = async (payload: Stripe.CustomerCreateParams) => {
    return await this.stripe.customers.create({ ...payload });
  };

  public createSetupIntent = async (customerId: string) => {
    return await this.stripe.setupIntents.create({
      customer: customerId,
      automatic_payment_methods: {
        enabled: true,
      },
      usage: 'off_session',
    });
  };

  public retrievePaymentMethod = async (paymentMethodId: string) => {
    return await this.stripe.paymentMethods.retrieve(paymentMethodId);
  };

  public attachPaymentMethod = async (
    paymentMethodId: string,
    customerId: string,
  ) => {
    return await this.stripe.paymentMethods.attach(paymentMethodId, {
      customer: customerId,
    });
  };

  public detachPaymentMethod = async (paymentMethodId: string) => {
    return await this.stripe.paymentMethods.detach(paymentMethodId);
  };

  public createPayment = async (
    amount: number,
    currency: string,
    customer: string,
    paymentMethodId: string,
    offSession: boolean = false,
    manualCapture: boolean = false,
    metadata?: Record<string, string>,
  ) => {
    return await this.stripe.paymentIntents.create({
      amount,
      currency: currency.toLowerCase(),
      customer,
      payment_method: paymentMethodId,
      confirm: true,
      automatic_payment_methods: {
        enabled: true,
        allow_redirects: 'never',
      },
      ...(offSession ? { off_session: true } : {}),
      capture_method: manualCapture ? 'manual' : 'automatic',
      ...(metadata ? { metadata } : {}),
    });
  };

  public retrievePaymentIntent = async (paymentIntentId: string) => {
    return await this.stripe.paymentIntents.retrieve(paymentIntentId);
  };

  public capturePayment = async (
    paymentIntentId: string,
    amountToCapture?: number,
  ) => {
    return await this.stripe.paymentIntents.capture(
      paymentIntentId,
      amountToCapture !== undefined
        ? { amount_to_capture: Math.round(amountToCapture) }
        : undefined,
    );
  };
  public cancelPaymentIntent = async (paymentIntentId: string) => {
    return await this.stripe.paymentIntents.cancel(paymentIntentId);
  };

  public refund = async (
    paymentIntent: string,
    amount?: number,
    reason?: Stripe.RefundCreateParams.Reason,
  ) => {
    return await this.stripe.refunds.create({
      payment_intent: paymentIntent,
      amount: amount ? Math.round(amount) : undefined,
      reason,
    });
  };

  public refundByCharge = async (
    chargeId: string,
    amount?: number,
    reason?: Stripe.RefundCreateParams.Reason,
  ) => {
    return await this.stripe.refunds.create({
      charge: chargeId,
      amount: amount ? Math.round(amount) : undefined,
      reason,
    });
  };

  public constructWebhook = (
    payload: Parameters<Stripe['webhooks']['constructEvent']>[0],
    signature: string,
  ) => {
    const webhookSecret = STRIPE_WEBHOOK_SECRET;
    if (!webhookSecret) {
      throw new InternalServerError(
        `${this.stripeTag} Error: Stripe webhook secret does not exist.`,
      );
    }

    return this.stripe.webhooks.constructEvent(
      payload,
      signature,
      webhookSecret,
    );
  };
}

const stripeService = new StripeService();
export default stripeService;
