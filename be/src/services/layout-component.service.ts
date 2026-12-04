import layoutComponentDao, {
    LayoutComponentDao,
} from '#/daos/layouts/layout-components.dao.js';

import {
    BatchLayoutComponentPayload,
    BatchLayoutComponentPayloadSchema,
} from '#/models/layout-components/layout-components.model.js';
import { UnprocessableEntityError } from '#/utils/http-errors.js';
import { withTransaction } from '#/utils/with-transaction.js';
import { z } from 'zod';
import fileService, { FileService } from './files.service.js';

export class LayoutComponentService {
  constructor(
    private readonly layoutComponentDao: LayoutComponentDao,
    private readonly fileService: FileService,
  ) {}

  public saveBatch = async (payload: BatchLayoutComponentPayload) => {
    const result = BatchLayoutComponentPayloadSchema.safeParse(payload);
    if (!result.success) {
      throw new UnprocessableEntityError(
        `Invalid layout components payload: ${result.error}`,
      );
    }
    const { components, deleteIds } = result.data;
    if (!components?.length && !deleteIds?.length) {
      throw new UnprocessableEntityError(
        'No layout components or delete IDs provided',
      );
    }

    await withTransaction(async (trx) => {
      if (components?.length) {
        await this.layoutComponentDao.upsertBatch(
          await this.fileService.resolveObjectFiles(components, trx),
          trx,
        );
      }

      if (deleteIds?.length) {
        await this.layoutComponentDao.deleteComponents(deleteIds, trx);
      }
    });
  };

  public delete = async (ids: string[]) => {
    const result = z.uuidv4().array().safeParse(ids);
    if (!result.success) {
      throw new UnprocessableEntityError(
        `Invalid layout component IDs: ${result.error}`,
      );
    }

    await this.layoutComponentDao.deleteComponents(result.data);
  };
}

const layoutComponentService = new LayoutComponentService(
  layoutComponentDao,
  fileService,
);
export default layoutComponentService;
