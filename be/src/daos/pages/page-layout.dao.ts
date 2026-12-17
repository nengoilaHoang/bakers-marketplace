import filesDao from '#/daos/files/files.dao.js';
import database from '#/db/index.js';
import { hydrateLayoutMediaUrls } from '#/utils/layoutMedia.js';
import { withTransaction } from '#/utils/with-transaction.js';
import {
	InsertPageLayoutRecord,
	PageLayout,
	PageLayoutSchema,
	PageLayoutSummary,
	PageLayoutSummarySchema,
	UpdatePageLayoutRecord,
} from '#/models/storefronts/page-layouts.model.js';
import { Knex } from 'knex';
import z from 'zod';

export class PageLayoutDao {
  constructor(private readonly knex: Knex) {}

  public getReleasePages = async (releaseId: string): Promise<PageLayout[]> => {
    const rawData = await this.knex('page_layouts')
      .select(
        'id',
        'type',
        'name',
        'slug',
        this.knex.raw(`
          CASE 
            WHEN root_component_id IS NOT NULL 
            THEN get_layout_tree_json(root_component_id) 
            ELSE NULL 
          END AS root
        `),
      )
      .where({ storefrontReleaseId: releaseId });

    if (!rawData || rawData.length === 0) return [];

    const hydratedData = await hydrateLayoutMediaUrls(rawData, filesDao);
    return z.array(PageLayoutSchema).parse(hydratedData);
  };

  public getReleaseSummaryPages = async (
    releaseId: string,
  ): Promise<PageLayoutSummary[]> => {
    const rawData = await this.knex('page_layouts')
      .select('id', 'type', 'name', 'slug')
      .where({ storefrontReleaseId: releaseId });

    if (!rawData || rawData.length === 0) return [];

    return z.array(PageLayoutSummarySchema).parse(rawData);
  };

  createPage = async (
    payload: InsertPageLayoutRecord,
    trx?: Knex.Transaction,
  ) => {
    return await withTransaction(
      async (t) => {
        return await t('page_layouts')
          .insert({ ...payload })
          .returning('*');
      },
      trx,
      this.knex,
    );
  };

  public updatePage = async (
    pageId: string,
    payload: UpdatePageLayoutRecord,
    trx?: Knex.Transaction,
  ) => {
    return await withTransaction(
      async (t) => {
        return await t('page_layouts').where({ id: pageId }).update(payload);
      },
      trx,
      this.knex,
    );
  };

  public checkOwnership = async (
    pageId: string,
    vendorId: string,
  ): Promise<boolean> => {
    const record = await this.knex('page_layouts as pl')
      .join('storefront_releases as sr', 'sr.id', 'pl.storefrontReleaseId')
      .join('storefronts as s', 's.id', 'sr.storefrontId')
      .join('brands as b', 'b.id', 's.brandId')
      .select('pl.id')
      .where({
        'pl.id': pageId,
        'b.vendorId': vendorId,
      })
      .first();

    return Boolean(record);
  };

  public getPageSummaryById = async (
    pageId: string,
  ): Promise<(PageLayoutSummary & { storefrontReleaseId: string }) | null> => {
    const row = await this.knex('page_layouts')
      .select('id', 'name', 'slug', 'type', 'storefrontReleaseId')
      .where({ id: pageId })
      .first();

    if (!row) return null;
    return {
      ...PageLayoutSummarySchema.parse(row),
      storefrontReleaseId: row.storefrontReleaseId as string,
    };
  };

  public checkSlugExistsInRelease = async (
    releaseId: string,
    slug: string,
    excludePageId?: string,
  ): Promise<boolean> => {
    const query = this.knex('page_layouts')
      .select('id')
      .where({ storefrontReleaseId: releaseId, slug });

    if (excludePageId) {
      query.whereNot({ id: excludePageId });
    }

    const row = await query.first();
    return Boolean(row);
  };

  public updatePageMetadata = async (
    pageId: string,
    payload: { name?: string; slug?: string },
    trx?: Knex.Transaction,
  ): Promise<PageLayoutSummary> => {
    const [updated] = await withTransaction(
      async (t) => {
        return await t('page_layouts')
          .where({ id: pageId })
          .update(payload)
          .returning(['id', 'name', 'slug', 'type']);
      },
      trx,
      this.knex,
    );

    return PageLayoutSummarySchema.parse(updated);
  };

  public deletePage = async (
    pageId: string,
    trx?: Knex.Transaction,
  ): Promise<boolean> => {
    const db = trx ?? this.knex;
    const deleted = await db('page_layouts').where({ id: pageId }).del();
    return deleted > 0;
  };

  public getNavPages = async (domain: string) => {
    const rows = await this.knex('page_layouts as pl')
      .join('storefront_releases as sr', 'sr.id', 'pl.storefrontReleaseId')
      .join('storefronts as s', 's.id', 'sr.storefrontId')
      .join('brands as b', 'b.id', 's.brandId')
      .select('pl.id', 'pl.name', 'pl.slug', 'pl.type')
      .where({ 'b.domain': domain, 'sr.isActive': true });

    return rows.map((row) => ({
      id: row.id as string,
      name: row.name as string,
      slug: row.slug as string,
      type: row.type as string,
    }));
  };
}

const pageLayoutDao = new PageLayoutDao(database.instance);
export default pageLayoutDao;
