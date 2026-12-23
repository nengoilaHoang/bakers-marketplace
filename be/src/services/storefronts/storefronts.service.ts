import layoutComponentDao, {
    LayoutComponentDao,
} from '#/daos/pages/layout-components.dao.js';
import pageLayoutDao, { PageLayoutDao } from '#/daos/pages/page-layout.dao.js';
import storefrontDao, {
    StorefrontDao,
} from '#/daos/storefronts/storefronts.dao.js';
import {
    CreatePageLayout,
    CreatePageLayoutSchema,
} from '#/models/storefronts/page-layouts.model.js';
import { StorefrontRelease } from '#/models/storefronts/storefront-releases.model.js';
import { UpdateBrandSchema } from '#/models/storefronts/brands.model.js';
import fileService from '#/services/files.service.js';
import {
    DEFAULT_COLOR_PALETTE,
    DEFAULT_PAGES,
    DEFAULT_RELEASE_NAME,
    DEFAULT_TYPOGRAPHY,
} from '#/services/storefronts/default-storefront.js';
import { StorefrontWithBrandPublicView } from '#/models/storefronts/storefronts.model.js';
import {
    ThemeSettings,
    UpdateThemeSettingsSchema,
} from '#/models/storefronts/theme-settings.js';
import {
    ConflictError,
    NotFoundError,
    UnprocessableEntityError,
} from '#/utils/http-errors.js';
import { withTransaction } from '#/utils/with-transaction.js';
import { Knex } from 'knex';
import { randomUUID } from 'node:crypto';

export class StorefrontService {
  constructor(
    private readonly storefrontDao: StorefrontDao,
    private readonly pageLayoutDao: PageLayoutDao,
    private readonly layoutComponentDao: LayoutComponentDao,
  ) {}

  public ensureExists = async (id: string): Promise<void> => {
    const exists = await this.storefrontDao.checkIfStoreExists(id);
    if (!exists) {
      throw new NotFoundError(`Storefront with ${id} does not exists.`);
    }
  };

  public getPublicStorefrontPage = async (domain: string, slug?: string) => {
    const splitSlugs = slug?.split('/').filter(Boolean);

    const [pageData, navPages] = await Promise.all([
      this.storefrontDao.getStorefrontPage(domain, splitSlugs?.[0]),
      this.pageLayoutDao.getNavPages(domain),
    ]);

    if (!pageData) {
      const slugMessage = slug ? ` and slug "${slug}"` : '';
      throw new NotFoundError(
        `Storefront page for domain "${domain}"${slugMessage} does not exist.`,
      );
    }

    // The id of the product or the collection (eg. page?slug=)
    const routeParams =
      splitSlugs && splitSlugs.length > 1 ? { id: splitSlugs[1] } : undefined;

    return {
      ...pageData,
      navPages,
      ...(routeParams ? { routeParams } : {}),
    };
  };

  /** Public shop list, optionally searched by shop name. */
  public listPublicShops = async (query?: string) => {
    const trimmed = query?.trim().slice(0, 100);
    return this.storefrontDao.listPublicShops(trimmed || undefined);
  };

  public getNavPages = async (domain: string) => {
    return await this.pageLayoutDao.getNavPages(domain);
  };

  /**
   * Gives the vendor's brand the starter storefront (see default-storefront.ts) unless it has one.
   * Runs at vendor approval, and on first visit for vendors approved before that existed.
   */
  public ensureDefaultStorefront = async (
    vendorId: string,
    trx?: Knex.Transaction,
  ): Promise<void> => {
    await withTransaction(async (t) => {
      const brand = await this.storefrontDao.lockBrandForStorefront(vendorId, t);
      if (!brand || brand.hasStorefront) return;

      const releaseId = await this.storefrontDao.createStorefrontWithRelease(
        brand.brandId,
        {
          displayName: DEFAULT_RELEASE_NAME,
          colorPalette: DEFAULT_COLOR_PALETTE,
          typography: DEFAULT_TYPOGRAPHY,
        },
        t,
      );

      for (const page of DEFAULT_PAGES) {
        const { root, ...meta } = CreatePageLayoutSchema.parse(page);
        const [rootId] = await this.layoutComponentDao.upsertBatch([root], t);
        await this.pageLayoutDao.createPage(
          { ...meta, storefrontReleaseId: releaseId, rootComponentId: rootId },
          t,
        );
      }
    }, trx);
  };

  public getVendorStorefront = async (
    vendorId: string,
    simple: boolean = false,
  ): Promise<StorefrontWithBrandPublicView | null> => {
    const storefront = await this.storefrontDao.getVendorStorefront(vendorId, simple);
    if (storefront) return storefront;

    await this.ensureDefaultStorefront(vendorId);
    return await this.storefrontDao.getVendorStorefront(vendorId, simple);
  };

  public getVendorBrand = async (vendorId: string, trx?: Knex.Transaction) => {
    const brand = await this.storefrontDao.getVendorBrand(vendorId, trx);
    if (!brand) throw new NotFoundError('Tài khoản chưa có thương hiệu.');
    return brand;
  };

  public updateVendorBrand = async (vendorId: string, payload: unknown) => {
    const parsed = UpdateBrandSchema.safeParse(payload);
    if (!parsed.success) {
      throw new UnprocessableEntityError(parsed.error.issues[0].message);
    }
    const { name, domain, logoFile } = parsed.data;
    const domainConflict = 'Tên miền này đã được sử dụng.';
    const nameConflict = 'Tên thương hiệu này đã có tiệm khác dùng.';
    try {
      return await withTransaction(async (trx) => {
        if (name && (await this.storefrontDao.nameUsedByAnotherBrand(name, vendorId, trx))) {
          throw new ConflictError(nameConflict);
        }
        if (domain && (await this.storefrontDao.domainUsedByAnotherBrand(domain, vendorId, trx))) {
          throw new ConflictError(domainConflict);
        }
        // Reserve the name and domain and lock the vendor's brand before uploading a logo.
        const updated = await this.storefrontDao.updateVendorBrand(vendorId, { name, domain }, trx);
        if (!updated) throw new NotFoundError('Tài khoản chưa có thương hiệu.');
        if (logoFile) {
          const filename = `${randomUUID()}.${logoFile.type.slice('image/'.length)}`;
          const file = new File([logoFile], filename, { type: logoFile.type });
          const [logo] = await fileService.uploadFiles([file], trx, `community/brands/${vendorId}`);
          await this.storefrontDao.updateVendorBrand(vendorId, { logo }, trx);
        }
        return this.getVendorBrand(vendorId, trx);
      });
    } catch (err) {
      const pgError = err as { code?: string; constraint?: string };
      if (pgError.code === '23505' && pgError.constraint === 'brands_domain_unique') {
        throw new ConflictError(domainConflict);
      }
      if (pgError.code === '23505' && pgError.constraint === 'brands_name_unique') {
        throw new ConflictError(nameConflict);
      }
      throw err;
    }
  };

  public getActiveRelease = async (
    storefrontId: string,
    vendorId: string,
  ): Promise<StorefrontRelease | null> => {
    const isOwner = await this.storefrontDao.checkOwnership(
      storefrontId,
      vendorId,
    );
    if (!isOwner) {
      throw new NotFoundError(
        `Storefront with ${storefrontId} does not exists.`,
      );
    }
    return await this.storefrontDao.getActiveRelease(storefrontId);
  };

  public updateThemeSettings = async (
    releaseId: string,
    vendorId: string,
    payload: unknown,
  ): Promise<ThemeSettings> => {
    const parsed = UpdateThemeSettingsSchema.safeParse(payload);
    if (!parsed.success) {
      throw new UnprocessableEntityError(
        `Invalid theme settings payload: ${parsed.error}`,
      );
    }

    const isOwner = await this.storefrontDao.checkReleaseOwnership(
      releaseId,
      vendorId,
    );
    if (!isOwner) {
      throw new NotFoundError(`Release with ${releaseId} does not exist.`);
    }

    return await this.storefrontDao.updateThemeSettings(releaseId, parsed.data);
  };

  public checkReleaseOwnership = async (
    releaseId: string,
    vendorId: string,
    trx?: Knex.Transaction,
  ) => {
    const isOwner = await this.storefrontDao.checkReleaseOwnership(
      releaseId,
      vendorId,
      trx,
    );
    if (!isOwner) {
      throw new NotFoundError(`Release with ${releaseId} does not exist.`);
    }
  };

  public getReleasePages = async (releaseId: string) => {
    return await this.pageLayoutDao.getReleasePages(releaseId);
  };

  public getReleaseSummaryPages = async (releaseId: string) => {
    return await this.pageLayoutDao.getReleaseSummaryPages(releaseId);
  };

  public createReleasePage = async (
    releaseId: string,
    payload: CreatePageLayout,
    trx?: Knex.Transaction,
  ) => {
    const parsedPayload = CreatePageLayoutSchema.safeParse(payload);
    if (!parsedPayload.success) {
      throw new UnprocessableEntityError(
        `Invalid page payload: ${parsedPayload.error}`,
      );
    }

    const data = parsedPayload.data;
    const slugTaken = await this.pageLayoutDao.checkSlugExistsInRelease(
      releaseId,
      data.slug,
    );
    if (slugTaken) {
      throw new ConflictError('A page with this slug already exists.');
    }
    return withTransaction(async (t) => {
      const [rootId] = await this.layoutComponentDao.upsertBatch(
        [data.root],
        t,
      );
      return await this.pageLayoutDao.createPage(
        {
          storefrontReleaseId: releaseId,
          rootComponentId: rootId,
          name: data.name,
          slug: data.slug,
          type: data.type,
        },
        t,
      );
    }, trx);
  };
}

const storefrontService = new StorefrontService(
  storefrontDao,
  pageLayoutDao,
  layoutComponentDao,
);
export default storefrontService;
