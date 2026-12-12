import database from '#/db/index.js';
import {
	LayoutComponent,
	PutLayoutComponent,
} from '#/models/layout-components/layout-components.model.js';
import {
	StorefrontRelease,
	StorefrontReleaseSchema,
} from '#/models/storefronts/storefront-releases.model.js';
import { withTransaction } from '#/utils/with-transaction.js';
import { Knex } from 'knex';
import layoutComponentDao, {
	LayoutComponentDao,
} from '../pages/layout-components.dao.js';
import pageLayoutDao, { PageLayoutDao } from '../pages/page-layout.dao.js';
import { getReleasesQueryBuilder } from './queryBuiler.js';

function cloneComponentForInsert(node: LayoutComponent): PutLayoutComponent {
  const { id: _id, ...base } = node;

  if (node.componentCategory === 'REPEATER') {
    return {
      ...base,
      itemTemplate: node.itemTemplate
        ? cloneComponentForInsert(node.itemTemplate as LayoutComponent)
        : null,
    } as PutLayoutComponent;
  }

  if (node.componentCategory === 'COMPOSITE') {
    const children = Array.isArray(node.children)
      ? (node.children as LayoutComponent[])
      : [];
    const childIndexByOldId = new Map<string, number>();
    const clonedChildren = children.map((child, index) => {
      if (child?.id) {
        childIndexByOldId.set(child.id, index);
      }
      return cloneComponentForInsert(child);
    });

    const clonedSlots: Record<string, Record<string, number>> = {};
    if (node.slots) {
      for (const bp of ['desktop', 'tablet', 'mobile'] as const) {
        const slotMap = node.slots[bp];
        if (!slotMap) continue;
        const mapped: Record<string, number> = {};
        for (const [order, childId] of Object.entries(slotMap)) {
          const childIndex =
            typeof childId === 'string'
              ? childIndexByOldId.get(childId)
              : undefined;
          if (childIndex !== undefined) {
            mapped[order] = childIndex;
          }
        }
        clonedSlots[bp] = mapped;
      }
    }

    return {
      ...base,
      children: clonedChildren,
      slots: clonedSlots,
    } as PutLayoutComponent;
  }

  return base as PutLayoutComponent;
}

export class StorefrontReleaseDao {
  constructor(
    private readonly knex: Knex,
    private readonly pageLayoutDao: PageLayoutDao,
    private readonly layoutComponentDao: LayoutComponentDao,
  ) {}

  public checkIfExists = async (releaseId: string, storeId?: string) => {
    const rawRecord = await this.knex
      .select('*')
      .from('storefront_releases')
      .where({ id: releaseId, storefrontId: storeId })
      .first();

    return !!rawRecord;
  };

  /**
   * Checks if the release exists and belongs to the specified vendor
   */
  public checkOwnership = async (
    releaseId: string,
    vendorId: string,
  ): Promise<boolean> => {
    const record = await this.knex('storefront_releases as sr')
      .join('storefronts as s', 's.id', 'sr.storefrontId')
      .join('brands as b', 'b.id', 's.brandId')
      .select('sr.id')
      .where({
        'sr.id': releaseId,
        'b.vendorId': vendorId,
      })
      .first();

    return Boolean(record);
  };

  public getRelease = async (releaseId: string) => {
    const rawData = await getReleasesQueryBuilder(this.knex, {
      withPages: true,
      withThemeSettings: true,
    })
      .where({ 'sr.id': releaseId })
      .first();

    if (!rawData) {
      return null;
    }

    return StorefrontReleaseSchema.parse(rawData);
  };

  public copyRelease = async (
    source: StorefrontRelease,
    displayName?: string,
  ): Promise<StorefrontRelease> => {
    const newReleaseId = crypto.randomUUID();
    const resolvedDisplayName = (
      displayName ?? `${source.displayName} (Copy)`
    ).slice(0, 255);

    await withTransaction(
      async (trx) => {
        const versionRow = await trx('storefront_releases')
          .where({ storefrontId: source.storefrontId })
          .max<{ maxVersion: number | string | null }>('version as maxVersion')
          .first();
        const nextVersion = Number(versionRow?.maxVersion ?? 0) + 1;

        await trx('storefront_releases').insert({
          id: newReleaseId,
          storefrontId: source.storefrontId,
          version: nextVersion,
          displayName: resolvedDisplayName,
          isActive: false,
        });

        await trx('theme_settings').insert({ id: newReleaseId });

        const { id: _cpId, ...colorPaletteFields } =
          source.themeSettings.colorPalette;
        await trx('color_palettes').insert({
          id: newReleaseId,
          ...colorPaletteFields,
        });

        const { id: _tyId, ...typographyFields } =
          source.themeSettings.typography;
        await trx('typography').insert({
          id: newReleaseId,
          ...typographyFields,
        });

        const promises = source.pages.map(async (page) => {
          let rootComponentId: string | null = null;
          if (page.root) {
            const clonedRoot = cloneComponentForInsert(
              page.root as LayoutComponent,
            );
            const [rootId] = await this.layoutComponentDao.upsertBatch(
              [clonedRoot],
              trx,
            );
            rootComponentId = rootId;
          }

          await this.pageLayoutDao.createPage(
            {
              storefrontReleaseId: newReleaseId,
              rootComponentId,
              name: page.name,
              slug: page.slug,
              type: page.type,
            },
            trx,
          );
        });

        await Promise.all(promises);
      },
      undefined,
      this.knex,
    );

    const created = await this.getRelease(newReleaseId);
    if (!created) {
      throw new Error('Failed to load copied storefront release.');
    }
    return created;
  };

  public activateRelease = async (
    releaseId: string,
    storefrontId: string,
  ): Promise<StorefrontRelease> => {
    await withTransaction(
      async (trx) => {
        await trx('storefront_releases')
          .where({ storefrontId })
          .update({ isActive: false, updatedAt: trx.fn.now() });

        await trx('storefront_releases')
          .where({ id: releaseId, storefrontId })
          .update({ isActive: true, updatedAt: trx.fn.now() });
      },
      undefined,
      this.knex,
    );

    const updated = await this.getRelease(releaseId);
    if (!updated) {
      throw new Error('Failed to load activated storefront release.');
    }
    return updated;
  };

  public deleteRelease = async (
    releaseId: string,
    trx?: Knex.Transaction,
  ): Promise<void> => {
    await withTransaction(
      async (t) => {
        await t('storefront_releases').where({ id: releaseId }).del();
      },
      trx,
      this.knex,
    );
  };

  public updateReleaseName = async (
    releaseId: string,
    displayName: string,
    trx?: Knex.Transaction,
  ): Promise<StorefrontRelease> => {
    await withTransaction(
      async (t) => {
        await t('storefront_releases')
          .where({ id: releaseId })
          .update({ displayName, updatedAt: t.fn.now() });
      },
      trx,
      this.knex,
    );

    const updated = await this.getRelease(releaseId);
    if (!updated) {
      throw new Error('Failed to load updated storefront release.');
    }
    return updated;
  };
}

const storefrontReleaseDao = new StorefrontReleaseDao(
  database.instance,
  pageLayoutDao,
  layoutComponentDao,
);
export default storefrontReleaseDao;
