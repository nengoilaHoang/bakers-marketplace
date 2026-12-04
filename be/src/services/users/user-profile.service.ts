import db from '#/db/index.js';
import userDAO from '#/daos/users/users.dao.js';
import authAccountDAO from '#/daos/users/auth-accounts.dao.js';
import type { UserProfileUpdate } from '#/models/users/user-profile.model.js';
import fileService from '#/services/files.service.js';
import { NotFoundError } from '#/utils/http-errors.js';

class UserProfileService {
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
      canResetPassword: credentials?.id === userId && credentials.hashedPassword != null,
    };
  }

  public async update(userId: string, payload: UserProfileUpdate) {
    const user = await db.instance.transaction(async (trx) => {
      const resolved = await fileService.resolveComponentFiles(
        payload,
        trx,
        (key) => (key === 'avatarFile' ? 'avatarImgId' : key),
      );
      const { avatarImgUrl, ...rest } = resolved;
      const updates = {
        ...rest,
        ...(rest.avatarImgId === undefined && avatarImgUrl === null
          ? { avatarImgId: null }
          : {}),
      };
      return userDAO.update(userId, updates, trx);
    });
    if (!user) throw new NotFoundError('Tài khoản không còn tồn tại.');
    return user;
  }
}

export default new UserProfileService();
