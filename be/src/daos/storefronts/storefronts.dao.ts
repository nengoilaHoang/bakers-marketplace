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

export type PublicShop = {
  id: string;
  name: string;
  logoUrl: string | null;
  storefrontDomain: string | null;
  city: string | null;
  productCount: number;
  previewImageUrls: string[];
  // When the shop opened on the marketplace: the vendor's approval time (brand creation as fallback)
  openedAt: Date | null;
  // Opened within the last NEW_SHOP_DAYS days
  isNew: boolean;
};

// A shop counts as "newly opened" for this many days after it opened
export const NEW_SHOP_DAYS = 45;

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
    changes: { name?: string; domain?: string; logo?: string },
    trx: Knex.Transaction,
  ) => {
    return trx('brands').where({ vendorId }).update({
      ...changes,
      updatedAt: trx.fn.now(),
    });
  };

  /** Locks the vendor's brand row and says whether it already has a storefront. */
  public lockBrandForStorefront = async (
    vendorId: string,
    trx: Knex.Transaction,
  ): Promise<{ brandId: string; hasStorefront: boolean } | null> => {
    const brand = await trx('brands')
      .where({ vendorId })
      .forUpdate()
      .first('id');
    if (!brand) return null;
    const storefront = await trx('storefronts')
      .where({ brandId: brand.id })
      .first('id');
    return { brandId: brand.id, hasStorefront: Boolean(storefront) };
  };

  /** Inserts a storefront with one active release and its theme; returns the release id. */
  public createStorefrontWithRelease = async (
    brandId: string,
    release: {
      displayName: string;
      colorPalette: Record<string, string>;
      typography: Record<string, string | number>;
    },
    trx: Knex.Transaction,
  ): Promise<string> => {
    const [storefront] = await trx('storefronts')
      .insert({ brandId })
      .returning('id');
    const [created] = await trx('storefront_releases')
      .insert({
        storefrontId: storefront.id,
        version: 1,
        displayName: release.displayName,
        isActive: true,
      })
      .returning('id');
    await trx('theme_settings').insert({ id: created.id });
    await trx('color_palettes').insert({ id: created.id, ...release.colorPalette });
    await trx('typography').insert({ id: created.id, ...release.typography });
    return created.id;
  };

  /** Brand names are unique, case ignored (same rule as vendor applications). */
  public nameUsedByAnotherBrand = async (
    name: string,
    vendorId: string,
    trx: Knex.Transaction,
  ) => {
    const match = await trx('brands')
      .select('id')
      .whereRaw('lower(name) = lower(?)', [name])
      .whereRaw('vendor_id IS DISTINCT FROM ?', [vendorId])
      .first();
    return Boolean(match);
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

  /**
   * Shops for the public shop list: brand, logo, city (last part of the business address),
   * product count, up to 3 product pictures and when it opened (isNew: within NEW_SHOP_DAYS). `query` matches the shop name, accents ignored.
   * Shops of banned vendors are left out.
   */
  public listPublicShops = async (query?: string): Promise<PublicShop[]> => {
    const builder = this.knex('brands as b')
      .join('users as u', 'u.id', 'b.vendorId')
      .leftJoin('files as logo_file', 'logo_file.id', 'b.logo')
      .leftJoin('vendor_contact_infos as c', 'c.id', 'b.vendorId')
      .leftJoin('vendors as v', 'v.id', 'b.vendorId')
      .whereNot('u.status', 'BANNED')
      .select(
        'b.id',
        'b.name',
        'logo_file.url as logoUrl',
        this.knex.raw(
          'CASE WHEN EXISTS (SELECT 1 FROM storefronts s JOIN storefront_releases r ON r.storefront_id = s.id AND r.is_active WHERE s.brand_id = b.id) THEN b.domain END AS storefront_domain',
        ),
        this.knex.raw(
          "NULLIF(trim(regexp_replace(c.business_address, '^.*,', '')), '') AS city",
        ),
        this.knex.raw(
          '(SELECT count(*)::int FROM products p WHERE p.brand_id = b.id) AS product_count',
        ),
        this.knex.raw(`ARRAY(
          SELECT f.url FROM products p
          JOIN LATERAL (
            SELECT pi.image_id FROM product_images pi
            WHERE pi.product_id = p.id ORDER BY pi.sort_order LIMIT 1
          ) first_image ON true
          JOIN files f ON f.id = first_image.image_id
          WHERE p.brand_id = b.id
          ORDER BY p.created_at DESC, p.id DESC
          LIMIT 3
        ) AS preview_image_urls`),
        this.knex.raw('coalesce(v.registered_at, b.created_at) AS opened_at'),
        this.knex.raw(
          `coalesce(v.registered_at, b.created_at) >= now() - make_interval(days => ?) AS is_new`,
          [NEW_SHOP_DAYS],
        ),
      )
      .orderBy('b.name', 'asc')
      .limit(100);

    if (query) {
      // Escape LIKE wildcards so "50%" searches for the text itself
      const pattern = `%${query.replace(/[\\%_]/g, (char) => `\\${char}`)}%`;
      builder.whereRaw('unaccent(b.name) ILIKE unaccent(?)', [pattern]);
    }

    return builder;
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
