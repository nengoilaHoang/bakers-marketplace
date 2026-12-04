import { InternalServerError } from '#/utils/http-errors.js';
import { getSignedUrl } from '@aws-sdk/cloudfront-signer';
import fs from 'node:fs';

const VENDORS_CF_SIGNING_PRIVATE_KEY =
  process.env.VENDORS_CF_SIGNING_PRIVATE_KEY;
const CLOUDFRONT_DOMAIN = process.env.CLOUDFRONT_DOMAIN;
const VENDORS_CF_SIGNING_KEY_PAIR_ID =
  process.env.VENDORS_CF_SIGNING_KEY_PAIR_ID;

export class CloudfrontService {
  private readonly vendorsSigningPrivateKey: string;
  private readonly vendorsKeyPairId: string;

  constructor() {
    if (!VENDORS_CF_SIGNING_PRIVATE_KEY) {
      throw new InternalServerError(
        'VENDORS_CF_SIGNING_PRIVATE_KEY environment variable is not defined',
      );
    }

    if (!CLOUDFRONT_DOMAIN) {
      throw new InternalServerError(
        'CLOUDFRONT_DOMAIN environment variable is not defined',
      );
    }

    if (!VENDORS_CF_SIGNING_KEY_PAIR_ID) {
      throw new InternalServerError(
        'VENDORS_CF_SIGNING_KEY_PAIR_ID environment variable is not defined',
      );
    }

    const rawKey = fs.existsSync(VENDORS_CF_SIGNING_PRIVATE_KEY)
      ? fs.readFileSync(VENDORS_CF_SIGNING_PRIVATE_KEY, 'utf8')
      : VENDORS_CF_SIGNING_PRIVATE_KEY;
    this.vendorsSigningPrivateKey = rawKey.replace(/\\n/g, '\n').trim();
    this.vendorsKeyPairId = VENDORS_CF_SIGNING_KEY_PAIR_ID;
  }

  public signVendorUrl = (url: string) => {
    const signedUrl = getSignedUrl({
      url,
      keyPairId: this.vendorsKeyPairId,
      dateLessThan: new Date(Date.now() + 60 * 60 * 1000), // 1 hour from now
      privateKey: this.vendorsSigningPrivateKey,
      algorithm: 'SHA256',
    });

    return signedUrl;
  };
}

const cloudfrontService = new CloudfrontService();
export default cloudfrontService;
