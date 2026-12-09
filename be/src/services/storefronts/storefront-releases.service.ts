import storefrontReleaseDao, {
	StorefrontReleaseDao,
} from '#/daos/storefronts/storefront-releases.dao.js';
import {
  CopyStorefrontReleaseSchema,
  StorefrontRelease,
  UpdateStorefrontReleaseSchema,
} from '#/models/storefronts/storefront-releases.model.js';
import {
  BadRequestError,
  NotFoundError,
  UnprocessableEntityError,
} from '#/utils/http-errors.js';

export class StorefrontReleaseService {
  constructor(private readonly storefrontReleaseDao: StorefrontReleaseDao) {}

  public ensureExists = async (id: string): Promise<void> => {
    const exists = await this.storefrontReleaseDao.checkIfExists(id);
    if (exists) {
      throw new NotFoundError(`Storefront release with ${id} does not exists.`);
    }
  };

  public getRelease = async (
    releaseId: string,
    vendorId: string,
  ): Promise<StorefrontRelease | null> => {
    const isOwner = await this.storefrontReleaseDao.checkOwnership(
      releaseId,
      vendorId,
    );
    if (!isOwner) {
      // Throw not found error to avoid leaking information about the existence of the release
      throw new NotFoundError(`Release with ${releaseId} does not exists.`);
    }

    return await this.storefrontReleaseDao.getRelease(releaseId);
  };

  public copyRelease = async (
    releaseId: string,
    vendorId: string,
    payload: unknown,
  ): Promise<StorefrontRelease> => {
    const parsedPayload = CopyStorefrontReleaseSchema.safeParse(payload ?? {});
    if (!parsedPayload.success) {
      throw new UnprocessableEntityError(
        `Invalid copy release payload: ${parsedPayload.error}`,
      );
    }

    const sourceRelease = await this.getRelease(releaseId, vendorId);
    if (!sourceRelease) {
      throw new NotFoundError(`Release with ${releaseId} does not exists.`);
    }

    return await this.storefrontReleaseDao.copyRelease(
      sourceRelease,
      parsedPayload.data.displayName,
    );
  };

  public activateRelease = async (
    releaseId: string,
    vendorId: string,
  ): Promise<StorefrontRelease> => {
    const release = await this.getRelease(releaseId, vendorId);
    if (!release) {
      throw new NotFoundError(`Release with ${releaseId} does not exists.`);
    }

    if (release.isActive) {
      return release;
    }

    return await this.storefrontReleaseDao.activateRelease(
      release.id,
      release.storefrontId,
    );
  };

  public deleteRelease = async (
    releaseId: string,
    vendorId: string,
  ): Promise<StorefrontRelease> => {
    const release = await this.getRelease(releaseId, vendorId);
    if (!release) {
      throw new NotFoundError(`Release with ${releaseId} does not exists.`);
    }

    if (release.isActive) {
      throw new BadRequestError(
        'Cannot delete the active storefront release. Activate another release first.',
      );
    }

    await this.storefrontReleaseDao.deleteRelease(release.id);
    return release;
  };

  public updateReleaseName = async (
    releaseId: string,
    vendorId: string,
    payload: unknown,
  ): Promise<StorefrontRelease> => {
    const parsedPayload = UpdateStorefrontReleaseSchema.safeParse(payload ?? {});
    if (!parsedPayload.success) {
      throw new UnprocessableEntityError(
        `Invalid update release payload: ${parsedPayload.error}`,
      );
    }

    const release = await this.getRelease(releaseId, vendorId);
    if (!release) {
      throw new NotFoundError(`Release with ${releaseId} does not exists.`);
    }

    return await this.storefrontReleaseDao.updateReleaseName(
      release.id,
      parsedPayload.data.displayName,
    );
  };
}

const storefrontReleaseService = new StorefrontReleaseService(
  storefrontReleaseDao,
);
export default storefrontReleaseService;
