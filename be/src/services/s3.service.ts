import { InternalServerError } from '#/utils/http-errors.js';
import {
	DeleteObjectCommand,
	PutObjectCommand,
	S3Client,
} from '@aws-sdk/client-s3';

const BUCKET_NAME = process.env.S3_BUCKET_NAME;
const REGION = process.env.AWS_REGION;
const CLOUDFRONT_DOMAIN = process.env.CLOUDFRONT_DOMAIN;

export class S3Service {
  private readonly s3: S3Client;
  private readonly bucketName: string;
  private readonly cloudfrontDomain: string;
  public readonly communityPrefix: string = 'community';
  constructor() {
    if (!BUCKET_NAME) {
      throw new InternalServerError(
        'S3_BUCKET_NAME environment variable is not defined',
      );
    }

    if (!REGION) {
      throw new InternalServerError(
        'AWS_REGION environment variable is not defined',
      );
    }

    if (!CLOUDFRONT_DOMAIN) {
      throw new InternalServerError(
        'CLOUDFRONT_DOMAIN environment variable is not defined',
      );
    }
    this.s3 = new S3Client({
      region: REGION,
    });
    this.bucketName = BUCKET_NAME;
    this.cloudfrontDomain = CLOUDFRONT_DOMAIN;
  }

  public uploadFiles = async (files: File[], prefix?: string) => {
    const normalizedPrefix = prefix?.replace(/\/+$/, '');
    const keyPrefix = normalizedPrefix ? `${normalizedPrefix}/` : '';

    const commands = files.map(async (file) => {
      const key = `${keyPrefix}${file.name}`;
      const command = new PutObjectCommand({
        Bucket: this.bucketName,
        Body: Buffer.from(await file.arrayBuffer()), // avoids stream-length errors
        Key: key,
        ContentType: file.type,
      });
      const result = await this.s3.send(command);
      return {
        ...result,
        cloudfrontUrl: `${this.cloudfrontDomain}/${key}`,
      };
    });

    const results = await Promise.allSettled(commands);
    return results;
  };

  public extractKeyFromUrl = (url: string): string | null => {
    const base = this.cloudfrontDomain.replace(/\/+$/, '');
    if (!base || !url.startsWith(`${base}/`)) {
      return null;
    }
    return url.slice(base.length + 1);
  };

  public deleteFile = async (key: string) => {
    const command = new DeleteObjectCommand({
      Bucket: this.bucketName,
      Key: key,
    });
    return await this.s3.send(command);
  };
}

const s3Service = new S3Service();
export default s3Service;
