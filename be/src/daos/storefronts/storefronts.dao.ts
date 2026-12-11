import filesDao from '#/daos/files/files.dao.js';
import database from '#/db/index.js';
import { BrandPublicViewSchema } from '#/models/storefronts/brands.model.js';
import { StorefrontReleaseSchema } from '#/models/storefronts/storefront-releases.model.js';
import {
	StorefrontWithBrandPublicView,
	StorefrontWithBrandPublicViewSchema,
} from '#/models/storefronts/storefronts.model.js';
import {
	ThemeSettings,
	ThemeSettingsSchema,
	UpdateThemeSettings,
} from '#/models/storefronts/theme-settings.js';
import { hydrateLayoutMediaUrls } from '#/utils/layoutMedia.js';
import { withTransaction } from '#/utils/with-transaction.js';
import { Knex } from 'knex';
import z from 'zod';
import { getReleasesQueryBuilder } from './queryBuiler.js';

export class StorefrontDao {
  constructor(private readonly knex: Knex) {}

  public getVendorBrand = async (vendorId: string, db: Knex = this.knex) => {
    return db('brands as b')
      .leftJoin('files as logo', 'logo.id', 'b.logo')
      .where('b.vendorId', vendorId)
      .select('b.id', 'b.name', 'b.domain', 'logo.url as logoUrl')
      .first();
  };

  public updateVendorBrand = async (
    vendorId: string,
    changes: { domain?: string; logo?: string },
    trx: Knex.Transaction,
  ) => {
    return trx('brands').where({ vendorId }).update({
      ...changes,
      updatedAt: trx.fn.now(),
    });
  };

  public domainUsedByAnotherBrand = async (
    domain: string,
    vendorId: string,
    trx: Knex.Transaction,
  ) => {
    const match = await trx('brands')
      .select('id')
      .whereRaw('lower(domain) = ?', [domain])
      .whereRaw('vendor_id IS DISTINCT FROM ?', [vendorId])
      .first();
    return Boolean(match);
  };

  public checkIfStoreExists = async (id: string): Promise<boolean> => {
    const rawRecord = await this.knex
      .select('*')
      .from('storefronts')
      .where({ id })
      .first();

    return Boolean(rawRecord);
  };

  /**
   * Checks if the storefront exists and belongs to the specified vendor
   */
  public checkOwnership = async (
    storeId: string,
    vendorId: string,
  ): Promise<boolean> => {
    const record = await this.knex('storefronts as s')
      .join('brands as b', 'b.id', 's.brandId')
      .select('s.id')
      .where({
        's.id': storeId,
        'b.vendorId': vendorId,
      })
      .first();

    return Boolean(record);
  };

  public checkReleaseOwnership = async (
    releaseId: string,
    vendorId: string,
    trx?: Knex.Transaction,
  ): Promise<boolean> => {
    const db = trx ?? this.knex;
    const record = await db('storefront_releases as sr')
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

  public updateThemeSettings = async (
    releaseId: string,
    payload: UpdateThemeSettings,
    trx?: Knex.Transaction,
  ): Promise<ThemeSettings> => {
    await withTransaction(
      async (t) => {
        if (
          payload.colorPalette &&
          Object.keys(payload.colorPalette).length > 0
        ) {
          await t('color_palettes')
            .where({ id: releaseId })
            .update(payload.colorPalette);
        }

        if (payload.typography && Object.keys(payload.typography).length > 0) {
          await t('typography')
            .where({ id: releaseId })
            .update(payload.typography);
        }
      },
      trx,
      this.knex,
    );

    const release = await getReleasesQueryBuilder(this.knex, {
      withThemeSettings: true,
    })
      .where('sr.id', releaseId)
      .first();

    return ThemeSettingsSchema.parse(release?.themeSettings);
  };

  public getVendorStorefront = async (
    vendorId: string,
    simple: boolean = false,
  ): Promise<StorefrontWithBrandPublicView | null> => {
    const storefront = await this.knex('storefronts as s')
      .join('brands as b', 'b.id', 's.brandId')
      .leftJoin('files as logo_file', 'logo_file.id', 'b.logo')
      .leftJoin('files as favicon_file', 'favicon_file.id', 'b.favicon')
      .where({ 'b.vendorId': vendorId })
      .select(
        's.id',
        's.createdAt',
        this.knex.raw(`
          jsonb_build_object(
            'id', b.id,
            'name', b.name,
            'vendorId', b.vendor_id,
            'domain', b.domain,
            'logoUrl', logo_file.url,
            'faviconUrl', favicon_file.url
          ) AS brand
        `),
      )
      .first();

    if (!storefront) return null;

    const releases = await getReleasesQueryBuilder(this.knex, {
      withThemeSettings: true,
      withPages: !simple,
    }).where('sr.storefrontId', storefront.id);

    const hydratedReleases = simple
      ? releases
      : await hydrateLayoutMediaUrls(releases, filesDao);
    const formattedReleases = z
      .array(StorefrontReleaseSchema)
      .parse(hydratedReleases);

    return StorefrontWithBrandPublicViewSchema.parse({
      id: storefront.id,
      createdAt: storefront.createdAt,
      brand: storefront.brand,
      releases: formattedReleases ?? [],
    });
  };

  public getActiveRelease = async (storeId: string) => {
    const rawData = await getReleasesQueryBuilder(this.knex, {
      withPages: true,
      withThemeSettings: true,
    })
      .where({ 'sr.storefrontId': storeId, 'sr.isActive': true })
      .first();

    if (!rawData) {
      return null;
    }

    const hydratedData = await hydrateLayoutMediaUrls(rawData, filesDao);
    return StorefrontReleaseSchema.parse(hydratedData);
  };

  public getStorefrontPage = async (domain: string, slug?: string) => {
    const rawData = await getReleasesQueryBuilder(this.knex, {
      withPages: true,
      withThemeSettings: true,
    })
      .leftJoin('storefronts as s', 's.id', 'sr.storefrontId')
      .leftJoin('brands as b', 'b.id', 's.brandId')
      .leftJoin('files as logo_file', 'logo_file.id', 'b.logo')
      .leftJoin('files as favicon_file', 'favicon_file.id', 'b.favicon')
      .select(
        this.knex.raw(`
          jsonb_build_object(
            'id', b.id,
            'name', b.name,
            'vendorId', b.vendor_id,
            'domain', b.domain,
            'logoUrl', logo_file.url,
            'faviconUrl', favicon_file.url
          ) AS brand
        `),
      )
      .groupBy('b.id', 'logo_file.url', 'favicon_file.url')
      .where({ 'b.domain': domain, 'sr.isActive': true })
      .modify((qb) => {
        if (slug) {
          qb.where('pl.slug', slug);
        } else {
          qb.where('pl.type', 'HOME');
        }
      })
      .first();

    if (!rawData) {
      return null;
    }

    const hydratedData = await hydrateLayoutMediaUrls(rawData, filesDao);
    const release = StorefrontReleaseSchema.parse(hydratedData);
    const brand = BrandPublicViewSchema.parse(rawData.brand);
    const page = release.pages[0] ?? null;

    if (!page) {
      return null;
    }

    return {
      brand,
      themeSettings: release.themeSettings,
      page,
    };
  };
}

const storefrontDao = new StorefrontDao(database.instance);
export default storefrontDao;
