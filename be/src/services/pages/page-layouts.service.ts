import layoutComponentDao, {
	LayoutComponentDao,
} from '#/daos/pages/layout-components.dao.js';
import pageLayoutDao, { PageLayoutDao } from '#/daos/pages/page-layout.dao.js';
import { PutCompositeComponentSchema } from '#/models/layout-components/composite/composite-components.model.js';
import { PutLayoutComponent } from '#/models/layout-components/layout-components.model.js';
import {
	PageLayoutSummary,
	UpdatePageMetadataSchema,
} from '#/models/storefronts/page-layouts.model.js';
import {
	ConflictError,
	NotFoundError,
	UnprocessableEntityError,
} from '#/utils/http-errors.js';
import { withTransaction } from '#/utils/with-transaction.js';

export class PageLayoutService {
  constructor(
    private readonly pageLayoutDao: PageLayoutDao,
    private readonly layoutComponentDao: LayoutComponentDao,
  ) {}

  public ensurePageExists = async (pageId: string) => {
    // Skip for now
  };

  public getReleaseLayouts = async (releaseId: string) => {
    return await this.pageLayoutDao.getReleasePages(releaseId);
  };

  public updatePage = async (pageId: string, root: PutLayoutComponent) => {
    const result = PutCompositeComponentSchema.safeParse(root);
    if (!result.success) {
      throw new UnprocessableEntityError(
        `Invalid layout component schema: ${result.error}`,
      );
    }

    return await withTransaction(async (t) => {
      const [rootId] = await this.layoutComponentDao.upsertBatch(
        [result.data],
        t,
      );
      return await this.pageLayoutDao.updatePage(
        pageId,
        { rootComponentId: rootId },
        t,
      );
    });
  };

  public updatePageMetadata = async (
    pageId: string,
    vendorId: string,
    payload: unknown,
  ): Promise<PageLayoutSummary> => {
    const parsed = UpdatePageMetadataSchema.safeParse(payload ?? {});
    if (!parsed.success) {
      throw new UnprocessableEntityError(
        `Invalid page update payload: ${parsed.error}`,
      );
    }

    const isOwner = await this.pageLayoutDao.checkOwnership(pageId, vendorId);
    if (!isOwner) {
      throw new NotFoundError(`Page with ${pageId} does not exist.`);
    }

    const existing = await this.pageLayoutDao.getPageSummaryById(pageId);
    if (!existing) {
      throw new NotFoundError(`Page with ${pageId} does not exist.`);
    }

    if (existing.type === 'HOME') {
      if (parsed.data.slug && parsed.data.slug !== existing.slug)
        throw new UnprocessableEntityError('Home page slug cannot be updated.');
    }

    if (parsed.data.slug && parsed.data.slug !== existing.slug) {
      const slugTaken = await this.pageLayoutDao.checkSlugExistsInRelease(
        existing.storefrontReleaseId,
        parsed.data.slug,
        pageId,
      );
      if (slugTaken) {
        throw new ConflictError('A page with this slug already exists.');
      }
    }

    return await this.pageLayoutDao.updatePageMetadata(pageId, parsed.data);
  };

  public deletePage = async (
    pageId: string,
    vendorId: string,
  ): Promise<void> => {
    const isOwner = await this.pageLayoutDao.checkOwnership(pageId, vendorId);
    if (!isOwner) {
      throw new NotFoundError(`Page with ${pageId} does not exist.`);
    }

    const existing = await this.pageLayoutDao.getPageSummaryById(pageId);
    if (!existing) {
      throw new NotFoundError(`Page with ${pageId} does not exist.`);
    }

    if (existing.type === 'HOME') {
      throw new UnprocessableEntityError('Home page cannot be deleted.');
    }

    await this.pageLayoutDao.deletePage(pageId);
  };
}

const pageLayoutService = new PageLayoutService(
  pageLayoutDao,
  layoutComponentDao,
);
export default pageLayoutService;
