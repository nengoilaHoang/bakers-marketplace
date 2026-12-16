import database from '#/db/index.js';
import { FileRow } from '#/models/files/files.model.js';
import { Knex } from 'knex';

export type CreateFileInput = {
  displayName: string;
  originalName: string;
  url: string;
  contentType: string | null;
  extName: string | null;
  size: number | null;
  checksum: string | null;
  uploadedAt: Date | null;
};

export class FilesDao {
  constructor(private readonly knex: Knex) {}

  public insertMany = async (
    files: CreateFileInput[],
    trx?: Knex.Transaction,
  ): Promise<FileRow[]> => {
    if (files.length === 0) return [];
    const queryBuilder = trx ?? this.knex;
    const insertedFiles = await queryBuilder<FileRow>('files')
      .insert(files)
      .returning('*');

    const imageRows = insertedFiles
      .filter((file) => file.contentType?.startsWith('image/'))
      .map((file) => ({ id: file.id }));

    if (imageRows.length > 0) {
      await queryBuilder('images').insert(imageRows);
    }

    const videoRows = insertedFiles
      .filter((file) => file.contentType?.startsWith('video/'))
      .map((file) => ({ id: file.id }));

    if (videoRows.length > 0) {
      await queryBuilder('videos').insert(videoRows);
    }

    return insertedFiles;
  };

  public getByIds = async (
    ids: string[],
    trx?: Knex.Transaction,
  ): Promise<Array<Pick<FileRow, 'id' | 'url'>>> => {
    if (ids.length === 0) return [];
    const queryBuilder = trx ?? this.knex;
    return await queryBuilder<FileRow>('files')
      .select('id', 'url')
      .whereIn('id', ids);
  };
}

const filesDao = new FilesDao(database.instance);
export default filesDao;
