import filesDao, { CreateFileInput, FilesDao } from '#/daos/files/files.dao.js';
import { isPlainObject } from '#/utils/layoutMedia.js';
import { Knex } from 'knex';
import crypto from 'node:crypto';
import path from 'node:path';
import s3Service, { S3Service } from './s3.service.js';

// S3 folder of the seed images (see db/seeds/seed.ts).
const SEED_IMAGE_PREFIX = 'community/seed/';

export class FileService {
  constructor(
    private readonly s3Service: S3Service,
    private readonly filesDao: FilesDao,
  ) {}

  /**
   * Extract all the values as files from the `object`
   */
  private readonly extractFiles = (
    object: unknown,
    collected: Set<File> = new Set(),
  ): File[] => {
    if (object instanceof File) {
      collected.add(object);
      return Array.from(collected);
    }

    if (Array.isArray(object)) {
      for (const item of object) {
        this.extractFiles(item, collected);
      }
      return Array.from(collected);
    }

    if (isPlainObject(object)) {
      for (const value of Object.values(object)) {
        this.extractFiles(value, collected);
      }
    }

    return Array.from(collected);
  };

  private readonly defaultTargetKey = (key: string): string => {
    if (/url$/i.test(key)) return key.replace(/url$/i, 'Id');
    if (/id$/i.test(key)) return key;
    return `${key}Id`;
  };

  /**
   * Replace all File values with their db-created ids
   */
  private readonly replaceFiles = <T>(
    object: T,
    fileIdMap: Map<File, string>,
    mapKey: (key: string) => string = this.defaultTargetKey,
  ): T => {
    if (object instanceof File) {
      const id = fileIdMap.get(object);
      if (!id) {
        throw new Error(`Missing inserted file ID for file: ${object.name}`);
      }
      return id as unknown as T;
    }

    if (Array.isArray(object)) {
      return object.map((item) =>
        this.replaceFiles(item, fileIdMap, mapKey),
      ) as unknown as T;
    }

    if (isPlainObject(object)) {
      const cloned: Record<string, unknown> = {};
      for (const [key, value] of Object.entries(object)) {
        if (value instanceof File) {
          const id = fileIdMap.get(value);
          if (!id) {
            throw new Error(`Missing inserted file ID for file: ${value.name}`);
          }
          const targetKey = mapKey(key);
          cloned[targetKey] = id;
        } else if (!(key in cloned)) {
          cloned[key] = this.replaceFiles(value, fileIdMap, mapKey);
        }
      }
      return cloned as T;
    }

    return object;
  };

  /**
   * Upload `files` to S3, create their DB records, and return the created file IDs in order.
   */
  public uploadFiles = async (
    files: File[],
    trx?: Knex.Transaction,
    prefix: string = this.s3Service.communityPrefix,
  ): Promise<string[]> => {
    if (files.length === 0) {
      return [];
    }

    const normalizedPrefix = prefix.replace(/^\/+|\/+$/g, '');
    const keyPrefix = normalizedPrefix ? `${normalizedPrefix}/` : '';

    const uploadResults = await this.s3Service.uploadFiles(files, prefix);
    const uploadedEntries: Array<{ file: File; url: string }> = [];
    const failures: string[] = [];

    uploadResults.forEach((result, index) => {
      const file = files[index];
      if (result.status === 'fulfilled') {
        uploadedEntries.push({ file, url: result.value.cloudfrontUrl });
      } else {
        failures.push(`${file.name}: ${String(result.reason)}`);
      }
    });

    if (failures.length > 0) {
      await Promise.allSettled(
        uploadedEntries.map(({ file }) =>
          this.s3Service.deleteFile(`${keyPrefix}${file.name}`),
        ),
      );

      throw new Error(
        `Failed to upload component files:\n${failures.join('\n')}`,
      );
    }

    const now = new Date();
    const fileInputs: CreateFileInput[] = await Promise.all(
      uploadedEntries.map(async ({ file, url }) => {
        const buffer = Buffer.from(await file.arrayBuffer());
        const checksum = crypto
          .createHash('sha256')
          .update(buffer)
          .digest('hex');

        return {
          displayName: file.name,
          originalName: file.name,
          url,
          contentType: file.type || null,
          extName: path.extname(file.name) || null,
          size: file.size,
          checksum,
          uploadedAt: now,
        };
      }),
    );

    const insertedFiles = await this.filesDao.insertMany(fileInputs, trx);
    return files.map((file, index) => {
      const inserted = insertedFiles[index];
      if (!inserted?.id) {
        throw new Error(`Missing inserted file ID for: ${file.name}`);
      }
      return inserted.id;
    });
  };

  /**
   * Extract the File values, create records and insert them into db.
   * After that, replace those values with their respective db-created ids
   */
  public resolveObjectFiles = async <T>(
    object: T,
    trx?: Knex.Transaction,
    mapKey?: (key: string) => string,
    prefix?: string,
  ): Promise<T> => {
    const files = this.extractFiles(object);
    if (files.length === 0) {
      return object;
    }

    const insertedIds = await this.uploadFiles(files, trx, prefix);
    const fileIdMap = new Map<File, string>(
      files.map((file, index) => [file, insertedIds[index]]),
    );

    return this.replaceFiles(object, fileIdMap, mapKey);
  };

  public getFiles = async (ids: string[]) => {
    return await this.filesDao.getByIds(ids);
  };

  public getUserMedia = async (
    userId: string,
    mediaType: 'all' | 'image' | 'video' = 'all',
  ) => {
    return await this.filesDao.getByUserId(userId, mediaType);
  };

  /**
   * Delete S3 objects for the given file IDs (ignoring external/non-CloudFront URLs).
   */
  public deleteS3FilesByIds = async (fileIds: string[]): Promise<void> => {
    if (fileIds.length === 0) return;

    const files = await this.filesDao.getByIds(fileIds);
    // Seed images (community/seed/) are shared by many rows and by every re-seed: never delete them.
    const keys = files
      .map((file) => this.s3Service.extractKeyFromUrl(file.url))
      .filter((key): key is string => Boolean(key) && !key?.startsWith(SEED_IMAGE_PREFIX));

    if (keys.length === 0) return;
    await Promise.allSettled(keys.map((key) => this.s3Service.deleteFile(key)));
  };
}

const fileService = new FileService(s3Service, filesDao);
export default fileService;
