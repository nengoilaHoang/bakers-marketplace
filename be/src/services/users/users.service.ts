import db from '#/db/index.js';
import userDAO from '#/daos/users/users.dao.js';
import { ConflictError, NotFoundError } from '#/utils/http-errors.js';
import type { PublicProfile, UserInfo } from '#/models/users/users.model.js';

class UserService {
	private userDAO = userDAO;

	public async getPublicProfile(id: string): Promise<PublicProfile> {
		const profile = await this.userDAO.getPublicProfile(id);

		if (!profile) {
			throw new NotFoundError('User not found');
		}

		return profile;
	}

	/**
	 * Register As Baker: a customer who accepted the terms becomes a Baker at once
	 * (no admin approval). Blocked while a vendor application is waiting, since only
	 * a customer account can be approved as a vendor.
	 */
	public async registerAsBaker(userId: string): Promise<UserInfo> {
		await db.instance.transaction(async (trx) => {
			const user = await trx('users').select('role').where('id', userId).forUpdate().first();

			if (!user) {
				throw new NotFoundError('User not found');
			}

			if (user.role !== 'CUSTOMER') {
				throw new ConflictError('Only a customer account can become a baker', 'NOT_CUSTOMER');
			}

			const pending = await trx('vendor_applications').select('id').where({ applicantId: userId, status: 'PENDING' }).first();

			if (pending) {
				throw new ConflictError(
					'A vendor application of this account is waiting for review',
					'VENDOR_APPLICATION_PENDING',
				);
			}

			await this.userDAO.updateRole(userId, 'BAKER', trx);
		});

		return (await this.userDAO.getById(userId))!;
	}
}

export default new UserService();
