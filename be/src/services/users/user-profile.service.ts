import authAccountDAO from '#/daos/users/auth-accounts.dao.js';
import userDAO from '#/daos/users/users.dao.js';
import db from '#/db/index.js';
import type { UserProfileUpdate } from '#/models/users/user-profile.model.js';
import fileService, { FileService } from '#/services/files.service.js';
import { NotFoundError } from '#/utils/http-errors.js';

class UserProfileService {
  constructor(private readonly fileService: FileService) {}

  public async getSettings(userId: string) {
    const user = await userDAO.getById(userId);
    if (!user) throw new NotFoundError('Tài khoản không còn tồn tại.');
    const [account, credentials] = await Promise.all([
      authAccountDAO.getByUserId(userId),
      userDAO.getCredentialsByEmail(user.email),
    ]);
    return {
      authProvider: account?.provider ?? null,
      canChangeEmail: account?.provider !== 'GOOGLE',
      canResetPassword:
        credentials?.id === userId && credentials.hashedPassword != null,
    };
  }

  public async update(userId: string, payload: UserProfileUpdate) {
    const { user, oldAvatarImgId } = await db.instance.transaction(
      async (trx) => {
        const existing = await userDAO.getById(userId, trx);
        if (!existing) throw new NotFoundError('Tài khoản không còn tồn tại.');

        const resolved = await this.fileService.resolveComponentFiles(
          payload,
          trx,
          (key) => (key === 'avatarFile' ? 'avatarImgId' : key),
        );
        const { avatarImgUrl, ...rest } = resolved;
        const updatePayload = {
          ...rest,
          ...(rest.avatarImgId === undefined && avatarImgUrl === null
            ? { avatarImgId: null }
            : {}),
        };
        const updated = await userDAO.update(userId, updatePayload, trx);
        const shouldDeleteOld =
          updatePayload.avatarImgId !== undefined &&
          existing.avatarImgId &&
          existing.avatarImgId !== updatePayload.avatarImgId;
        return {
          user: updated,
          oldAvatarImgId: shouldDeleteOld ? existing.avatarImgId : null,
        };
      },
    );
    if (!user) throw new NotFoundError('Tài khoản không còn tồn tại.');
    if (oldAvatarImgId) {
      await this.fileService.deleteS3FilesByIds([oldAvatarImgId]);
    }
    return user;
  }
}

export default new UserProfileService(fileService);
