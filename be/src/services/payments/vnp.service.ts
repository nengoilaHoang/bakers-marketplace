import paymentDao, { type PaymentDao } from '#/daos/payment/payments.dao.js';
import { getFrontendUrl } from '#/utils/fe-url.js';
import crypto from 'node:crypto';

const VNP_TMN_CODE = process.env.VNP_TMN_CODE!;
const VNP_HASH_SECRET = process.env.VNP_HASH_SECRET!;
const VNP_URL = process.env.VNP_URL!;
const VNP_RETURN_URL =
  process.env.VNP_RETURN_URL?.trim() ||
  `${getFrontendUrl()}/payments/vnpay/return`;

const ALLOWED_VNPAY_METHODS = {
  QR_CODE: 'VNPAYQR',
  ATM: 'VNBANK',
} as const;

type AllowedMethod = keyof typeof ALLOWED_VNPAY_METHODS;

export class VNPService {
  private readonly tag = '[VNPAY]';

  constructor(private readonly paymentDao: PaymentDao) {}

  private readonly formatVnpDate = (date: Date) => {
    const vnTime = new Date(date.getTime() + 7 * 60 * 60 * 1000);
    const pad = (n: number) => String(n).padStart(2, '0');
    return (
      vnTime.getUTCFullYear() +
      pad(vnTime.getUTCMonth() + 1) +
      pad(vnTime.getUTCDate()) +
      pad(vnTime.getUTCHours()) +
      pad(vnTime.getUTCMinutes()) +
      pad(vnTime.getUTCSeconds())
    );
  };

  private sortAndEncodeParams(obj: Record<string, string | number>) {
    let sorted: Record<string, string | number> = {};
    Object.keys(obj)
      .filter(
        (key) => obj[key] !== undefined && obj[key] !== null && obj[key] !== '',
      )
      .sort((a, b) => a.localeCompare(b))
      .forEach((key) => {
        sorted[encodeURIComponent(key)] = encodeURIComponent(
          String(obj[key]),
        ).replaceAll('%20', '+');
      });

    return sorted;
  }

  private readonly createHmacSha512 = (secretKey: string, data: string) => {
    return crypto
      .createHmac('sha512', secretKey)
      .update(Buffer.from(data, 'utf-8'))
      .digest('hex');
  };

  public createPaymentUrl = (
    orderId: string,
    amountVnd: number,
    method: AllowedMethod,
    orderInfo?: string,
    ipAddr?: string,
  ) => {
    const now = new Date();
    const expire = new Date(now.getTime() + 15 * 60 * 1000);

    const vnpParams: Record<string, string | number> = {
      vnp_Version: '2.1.0',
      vnp_Command: 'pay',
      vnp_TmnCode: VNP_TMN_CODE,
      vnp_Amount: Math.round(amountVnd * 100), // VNPAY requires multiply by 100
      vnp_CurrCode: 'VND',
      vnp_TxnRef: `${orderId}_${Date.now()}`,
      vnp_OrderInfo: orderInfo || `Thanh toan don hang ${orderId}`,
      vnp_OrderType: 'other',
      vnp_Locale: 'vn',
      vnp_BankCode: ALLOWED_VNPAY_METHODS[method as AllowedMethod],
      vnp_ReturnUrl: VNP_RETURN_URL,
      vnp_IpAddr: ipAddr || '127.0.0.1',
      vnp_CreateDate: this.formatVnpDate(now),
      vnp_ExpireDate: this.formatVnpDate(expire),
    };

    const sortedParams = this.sortAndEncodeParams(vnpParams);
    const signData = Object.entries(sortedParams)
      .map(([k, v]) => `${k}=${v}`)
      .join('&');

    const secureHash = this.createHmacSha512(VNP_HASH_SECRET, signData);
    const paymentUrl = `${VNP_URL}?${signData}&vnp_SecureHash=${secureHash}`;
    return paymentUrl;
  };

  private readonly verifyAndParseParams = (query: Record<string, unknown>) => {
    const params: Record<string, string | number> = {};
    let receivedHash = '';

    for (const [key, value] of Object.entries(query)) {
      if (key === 'vnp_SecureHash') {
        receivedHash = typeof value === 'string' ? value : '';
        continue;
      }
      if (key === 'vnp_SecureHashType') {
        continue;
      }
      if (typeof value === 'string' || typeof value === 'number') {
        params[key] = value;
      }
    }

    const sortedParams = this.sortAndEncodeParams(params);
    const signData = Object.entries(sortedParams)
      .map(([k, v]) => `${k}=${v}`)
      .join('&');

    const expectedHash = this.createHmacSha512(VNP_HASH_SECRET, signData);
    const isValidSignature =
      receivedHash.length === expectedHash.length &&
      crypto.timingSafeEqual(
        Buffer.from(receivedHash.toLowerCase(), 'utf-8'),
        Buffer.from(expectedHash.toLowerCase(), 'utf-8'),
      );

    const responseCode = String(params.vnp_ResponseCode ?? '');
    const transactionStatus = String(params.vnp_TransactionStatus ?? '');
    const txnRef = String(params.vnp_TxnRef ?? '');
    const orderId = txnRef.split('_')[0] ?? '';

    const isSuccess =
      isValidSignature &&
      responseCode === '00' &&
      (!transactionStatus || transactionStatus === '00');

    return {
      isValidSignature,
      isSuccess,
      orderId,
      txnRef,
      transactionNo: String(params.vnp_TransactionNo ?? ''),
      amountVnd: Number(params.vnp_Amount ?? 0) / 100,
      responseCode,
    };
  };

  public handleReturn = (query: Record<string, unknown>) => {
    return this.verifyAndParseParams(query);
  };

  public handleIpn = async (query: Record<string, unknown>) => {
    const {
      isValidSignature,
      isSuccess,
      orderId,
      txnRef,
      transactionNo,
      amountVnd,
    } = this.verifyAndParseParams(query);

    if (!isValidSignature) {
      return {
        RspCode: '97',
        Message: 'Invalid Checksum',
      };
    }

    const payment = await this.paymentDao.getByOrderId(orderId);
    if (!payment) {
      return {
        RspCode: '01',
        Message: 'Order not found',
      };
    }

    if (Math.round(Number(payment.amount)) !== Math.round(amountVnd)) {
      return {
        RspCode: '04',
        Message: 'Invalid amount',
      };
    }

    if (payment.paymentStatus === 'SUCCESSFUL') {
      return {
        RspCode: '02',
        Message: 'Order already confirmed',
      };
    }

    await this.paymentDao.updateStatusByOrderId(orderId, {
      paymentStatus: isSuccess ? 'SUCCESSFUL' : 'FAILED',
      transactionRef: transactionNo || txnRef,
      ...(isSuccess ? { paidAt: new Date() } : {}),
    });

    return {
      RspCode: '00',
      Message: 'Confirm Success',
    };
  };
}

const vnpService = new VNPService(paymentDao);
export default vnpService;
