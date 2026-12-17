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

  public getByUserId = async (
    userId: string,
    mediaType: 'all' | 'image' | 'video' = 'all',
  ): Promise<FileRow[]> => {
    const typeFilter =
      mediaType === 'image'
        ? "AND f.content_type LIKE 'image/%'"
        : mediaType === 'video'
          ? "AND f.content_type LIKE 'video/%'"
          : '';

    const result = await this.knex.raw<{ rows: FileRow[] }>(
      `
      WITH RECURSIVE storefront_component_ids AS (
        SELECT pl.root_component_id AS id
        FROM storefronts sf
        JOIN storefront_releases sr ON sr.storefront_id = sf.id
        JOIN page_layouts pl ON pl.storefront_release_id = sr.id
        WHERE sf.vendor_id = :userId
        UNION
        SELECT ccc.child_id AS id
        FROM storefront_component_ids sci
        JOIN composite_component_children ccc ON ccc.parent_id = sci.id
      ),
      storefront_media_ids AS (
        SELECT (m)[1]::uuid AS file_id
        FROM storefront_component_ids sci
        JOIN layout_components lc ON lc.id = sci.id
        CROSS JOIN LATERAL regexp_matches(
          lc.config::text,
          '"(?:desktopMediaId|mobileMediaId|posterMediaId|mediaId|imageId)"\\s*:\\s*"([0-9a-fA-F]{8}-[0-9a-fA-F]{4}-[0-9a-fA-F]{4}-[0-9a-fA-F]{4}-[0-9a-fA-F]{12})"',
          'g'
        ) AS m
      ),
      user_file_ids AS (
        SELECT avatar_img_id AS file_id FROM users WHERE id = :userId AND avatar_img_id IS NOT NULL
        UNION
        SELECT r.cover_img_id FROM recipes r JOIN posts p ON p.id = r.id WHERE p.author_id = :userId AND r.cover_img_id IS NOT NULL
        UNION
        SELECT rs.cover_img_id FROM recipe_steps rs JOIN posts p ON p.id = rs.recipe_id WHERE p.author_id = :userId AND rs.cover_img_id IS NOT NULL
        UNION
        SELECT ri.cover_img_id FROM recipe_ingredients ri JOIN posts p ON p.id = ri.recipe_id WHERE p.author_id = :userId AND ri.cover_img_id IS NOT NULL
        UNION
        SELECT rt.cover_img_id FROM recipe_tools rt JOIN posts p ON p.id = rt.recipe_id WHERE p.author_id = :userId AND rt.cover_img_id IS NOT NULL
        UNION
        SELECT ri.image_id FROM rating_images ri JOIN ratings ra ON ra.id = ri.rating_id WHERE ra.rater_id = :userId
        UNION
        SELECT rm.image_id FROM rating_media rm JOIN ratings ra ON ra.id = rm.rating_id WHERE ra.rater_id = :userId
        UNION
        SELECT pi.image_id FROM product_images pi JOIN products pr ON pr.id = pi.product_id WHERE pr.vendor_id = :userId
        UNION
        SELECT b.logo FROM brands b WHERE b.vendor_id = :userId AND b.logo IS NOT NULL
        UNION
        SELECT b.favicon FROM brands b WHERE b.vendor_id = :userId AND b.favicon IS NOT NULL
        UNION
        SELECT sl.logo FROM social_links sl JOIN brands b ON b.id = sl.brand_id WHERE b.vendor_id = :userId AND sl.logo IS NOT NULL
        UNION
        SELECT iv.identity_card_front_doc_id FROM individual_vendors iv WHERE iv.id = :userId AND iv.identity_card_front_doc_id IS NOT NULL
        UNION
        SELECT iv.identity_card_back_doc_id FROM individual_vendors iv WHERE iv.id = :userId AND iv.identity_card_back_doc_id IS NOT NULL
        UNION
        SELECT iva.identity_card_front_doc_id FROM individual_vendor_applications iva JOIN vendor_applications va ON va.id = iva.id WHERE va.applicant_id = :userId AND iva.identity_card_front_doc_id IS NOT NULL
        UNION
        SELECT iva.identity_card_back_doc_id FROM individual_vendor_applications iva JOIN vendor_applications va ON va.id = iva.id WHERE va.applicant_id = :userId AND iva.identity_card_back_doc_id IS NOT NULL
        UNION
        SELECT file_id FROM storefront_media_ids
      )
      SELECT f.*
      FROM files f
      JOIN user_file_ids ufi ON ufi.file_id = f.id
      WHERE 1 = 1 ${typeFilter}
      ORDER BY f.created_at DESC, f.id DESC
      `,
      { userId },
    );

    return result.rows;
  };
}

const filesDao = new FilesDao(database.instance);
export default filesDao;
