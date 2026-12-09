import { randomBytes } from 'node:crypto';
import userDAO from '#/daos/users/users.dao.js';
import {
	UserCreateSchema,
	type UserCreate,
} from '#/models/users/users.model.js';
import authenMailService from '#/services/authen/authen-mail.service.js';
import redisService from '#/services/redis.service.js';
import {
	ConflictError,
	InternalServerError,
	NotFoundError,
} from '#/utils/http-errors.js';

const VERIFY_EMAIL_PREFIX = 'verify-email:';
const VERIFY_EMAIL_TTL_SECONDS = 15 * 60;
const RESET_PASSWORD_PREFIX = 'reset-password:';
const RESET_PASSWORD_TTL_SECONDS = 15 * 60;

class AuthenRedisService {
	public async saveUnverifiedUser(
		userInfo: UserCreate,
		password: string,
	): Promise<string> {
		const parsedUser = UserCreateSchema.parse(userInfo);
		const existingUser = await userDAO.getCredentialsByEmail(parsedUser.email);

		if (existingUser) {
			throw new ConflictError('Email này đã được đăng ký.');
		}

		const code = randomBytes(32).toString('hex');
		const key = `${VERIFY_EMAIL_PREFIX}${code}`;

		await redisService.set(
			key,
			{ userInfo: parsedUser, password },
			VERIFY_EMAIL_TTL_SECONDS,
		);

		const frontendUrl = process.env.FE_URL?.trim();

		if (!frontendUrl) {
			await redisService.delete(key);
			throw new Error('FE_URL is not configured');
		}

		const verificationUrl = new URL(
			`/authen/verify/${encodeURIComponent(code)}`,
			frontendUrl,
		).toString();
		try {
			const emailSent = await authenMailService.sendVerificationEmail(
				parsedUser.email,
				verificationUrl,
				parsedUser.displayName,
			);

			if (!emailSent) {
				throw new InternalServerError('Không gửi được email xác minh. Vui lòng thử lại.');
			}
		} catch (error) {
			await redisService.delete(key);
			throw error;
		}

		return code;
	}

	public async checkVerificationStatus(code: string): Promise<{
		userInfo: UserCreate;
		password: string;
	} | null> {
		const normalizedCode = code.trim();

		if (!normalizedCode) {
			return null;
		}

		const data = await redisService.get<{
			userInfo: UserCreate;
			password: string;
		}>(
			`${VERIFY_EMAIL_PREFIX}${normalizedCode}`,
		);
		const parsedUser = UserCreateSchema.safeParse(data?.userInfo);

		if (!parsedUser.success || !data?.password) {
			return null;
		}

		return {
			userInfo: parsedUser.data,
			password: data.password,
		};
	}

	public async savePasswordReset(email: string): Promise<string> {
		const user = await userDAO.getByEmail(email);
		if (!user?.id) throw new NotFoundError('Tài khoản không còn sử dụng được.');
		const code = randomBytes(32).toString('hex');
		const key = `${RESET_PASSWORD_PREFIX}${code}`;

		await redisService.set(key, { userId: user.id, email: user.email }, RESET_PASSWORD_TTL_SECONDS);

		return code;
	}

	public async getPasswordResetAccount(code: string): Promise<{ userId: string; email: string } | null> {
		const normalizedCode = code.trim();

		if (!normalizedCode) {
			return null;
		}

		const data = await redisService.get<unknown>(
			`${RESET_PASSWORD_PREFIX}${normalizedCode}`,
		);

		// Bind reset links to an identity so reusing an old email address cannot
		// transfer a previous owner's password-reset link to its new owner.
		if (typeof data !== 'object' || data === null || !('userId' in data) || !('email' in data)
			|| typeof data.userId !== 'string' || typeof data.email !== 'string') {
			return null;
		}
		const user = await userDAO.getById(data.userId);
		if (!user || user.email !== data.email) {
			await this.deletePasswordReset(normalizedCode);
			return null;
		}
		return { userId: data.userId, email: data.email };
	}

	public async deletePasswordReset(code: string): Promise<boolean> {
		const normalizedCode = code.trim();

		if (!normalizedCode) {
			return false;
		}

		return redisService.delete(`${RESET_PASSWORD_PREFIX}${normalizedCode}`);
	}
}

export default new AuthenRedisService();
