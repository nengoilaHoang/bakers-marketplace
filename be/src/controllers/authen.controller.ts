import type { Request, Response } from 'express';
import { z } from 'zod';
import authAccountDAO from '#/daos/users/auth-accounts.dao.js';
import userDAO from '#/daos/users/users.dao.js';
import takedownDAO from '#/daos/takedowns/takedowns.dao.js';
import {
	UserCreateSchema,
	type UserInfo,
} from '#/models/users/users.model.js';
import { AuthenticatedRequest } from '#/types/request.types.js';
import authenMailService from '#/services/authen/authen-mail.service.js';
import authenRedisService from '#/services/authen/authen-redis.service.js';
import bcryptService from '#/services/authen/bcrypt.service.js';
import cookieService from '#/services/authen/cookie.service.js';
import googleOAuthService from '#/services/authen/google-oauth.service.js';
import jwtService from '#/services/authen/jwt.service.js';
import redisService from '#/services/redis.service.js';
import vendorApplicationService from '#/services/vendor-applications/vendor-applications.service.js';
import asyncHandler from '#/utils/asyncHandler.js';
import {
	ConflictError,
	ForbiddenError,
	InternalServerError,
	NotFoundError,
	UnauthorizedError,
} from '#/utils/http-errors.js';

const RegisterSchema = UserCreateSchema.omit({
	hashedPassword: true,
	role: true,
}).extend({
	password: z.string().min(8).max(72),
});

const VENDOR_APPLICATION_PENDING_MESSAGE =
	'Đơn đăng ký bán hàng của bạn đang chờ duyệt. Tài khoản sẽ được tạo khi đơn được duyệt và bạn sẽ nhận email báo kết quả.';

const LoginSchema = z.object({
	email: z.email().max(255),
	password: z.string().min(1).max(72),
});

const GoogleLoginSchema = z.object({
	code: z.string().trim().min(1),
	redirectUri: z.url(),
});

const GoogleRegisterSchema = GoogleLoginSchema.extend({
	displayName: z.string().trim().min(1).max(255),
});

const ResetPasswordSchema = z.object({
	email: z.string().trim().pipe(z.email().max(255)),
});

const ChangePasswordSchema = z.object({
	password: z.string().min(8).max(72),
	confirmPassword: z.string().min(8).max(72),
}).refine(({ password, confirmPassword }) => password === confirmPassword, {
	message: 'Mật khẩu nhập lại không khớp.',
	path: ['confirmPassword'],
});

class AuthenController {
	public register = asyncHandler(
		async (req: Request, res: Response): Promise<void> => {
			const input = RegisterSchema.parse(req.body);
			const { password, ...userInfo } = input;

			await this.assertNoVendorApplication(userInfo.email);

			await authenRedisService.saveUnverifiedUser(
				{
					...userInfo,
					hashedPassword: null,
					role: 'CUSTOMER',
				},
				password,
			);

			res.status(202).json({
				message: 'Đã gửi email xác minh.',
			});
		},
	);

	public verify = asyncHandler(
		async (
			req: Request<{ code: string }>,
			res: Response,
		): Promise<void> => {
			const code = req.params.code?.trim();
			const pendingUser = code
				? await authenRedisService.checkVerificationStatus(code)
				: null;

			if (!pendingUser) {
				throw new NotFoundError('Mã xác minh không đúng hoặc đã hết hạn.');
			}

			const createdUser = await userDAO.create({
				...pendingUser.userInfo,
				hashedPassword: null,
			});

			if (!createdUser.id) {
				throw new InternalServerError('Không tạo được tài khoản. Vui lòng thử lại.');
			}

			try {
				const passwordSaved = await bcryptService.savePassword(
					createdUser.id,
					pendingUser.password,
				);

				if (!passwordSaved) {
					throw new InternalServerError('Không lưu được mật khẩu. Vui lòng thử lại.');
				}

				await jwtService.generateToken(createdUser, 'access', res);
				await jwtService.generateToken(createdUser, 'refresh', res);
				await redisService.delete(`verify-email:${code}`);
			} catch (error) {
				cookieService.clearTokenCookie(res, 'access');
				cookieService.clearTokenCookie(res, 'refresh');
				await userDAO.delete(createdUser.id);
				throw error;
			}

			res.status(201).json({
				data: createdUser,
			});
		},
	);

	public login = asyncHandler(
		async (req: Request, res: Response): Promise<void> => {
			const input = LoginSchema.parse(req.body);
			const passwordMatched = await bcryptService.checkPassword(
				input.email,
				input.password,
			);

			if (!passwordMatched) {
				// A vendor sign-up under review has no account yet: say so instead of "wrong password"
				if (await vendorApplicationService.isWaitingApplicant(input)) {
					throw new ForbiddenError(VENDOR_APPLICATION_PENDING_MESSAGE, 'VENDOR_APPLICATION_PENDING');
				}

				throw new UnauthorizedError('Email hoặc mật khẩu không đúng.');
			}

			const user = await userDAO.getByEmail(input.email);

			if (!user) {
				throw new UnauthorizedError('Email hoặc mật khẩu không đúng.');
			}

			await this.assertNotBanned(user);

			try {
				await jwtService.generateToken(user, 'access', res);
				await jwtService.generateToken(user, 'refresh', res);
			} catch (error) {
				cookieService.clearTokenCookie(res, 'access');
				cookieService.clearTokenCookie(res, 'refresh');
				throw error;
			}

			res.status(200).json({ data: user });
		},
	);

	public loginWithGoogle = asyncHandler(
		async (req: Request, res: Response): Promise<void> => {
			const input = GoogleLoginSchema.parse(req.body);
			const googleProfile = await googleOAuthService.exchangeCode(
				input.code,
				input.redirectUri,
			);
			const authAccount = await authAccountDAO.getByProviderIdentity(
				'GOOGLE',
				googleProfile.providerUserId,
			);

			if (!authAccount) {
				if (await vendorApplicationService.isWaitingApplicant({
					googleProviderUserId: googleProfile.providerUserId,
				})) {
					throw new ForbiddenError(VENDOR_APPLICATION_PENDING_MESSAGE, 'VENDOR_APPLICATION_PENDING');
				}

				throw new UnauthorizedError(
					'Tài khoản Google này chưa được đăng ký.',
					'GOOGLE_ACCOUNT_NOT_REGISTERED',
				);
			}

			const user = await userDAO.getById(authAccount.userId);

			if (!user) {
				throw new UnauthorizedError(
					'Tài khoản Google này không còn sử dụng được.',
					'GOOGLE_ACCOUNT_NOT_AVAILABLE',
				);
			}

			await this.assertNotBanned(user);

			try {
				await jwtService.generateToken(user, 'access', res);
				await jwtService.generateToken(user, 'refresh', res);
			} catch (error) {
				cookieService.clearTokenCookie(res, 'access');
				cookieService.clearTokenCookie(res, 'refresh');
				throw error;
			}

			res.status(200).json({ data: user });
		},
	);

	public registerWithGoogle = asyncHandler(
		async (req: Request, res: Response): Promise<void> => {
			const input = GoogleRegisterSchema.parse(req.body);
			const googleProfile = await googleOAuthService.exchangeCode(
				input.code,
				input.redirectUri,
			);
			const existingAuthAccount = await authAccountDAO.getByProviderIdentity(
				'GOOGLE',
				googleProfile.providerUserId,
			);

			if (existingAuthAccount) {
				throw new ConflictError('Tài khoản Google này đã được đăng ký.');
			}

			const existingUser = await userDAO.getByEmail(googleProfile.email);

			if (existingUser) {
				throw new ConflictError('Email này đã có tài khoản.');
			}

			await this.assertNoVendorApplication(googleProfile.email);

			const createdUser = await userDAO.create({
				email: googleProfile.email,
				displayName: input.displayName,
				hashedPassword: null,
				role: 'CUSTOMER',
			});

			if (!createdUser.id) {
				throw new InternalServerError('Không tạo được tài khoản. Vui lòng thử lại.');
			}

			try {
				await authAccountDAO.create({
					userId: createdUser.id,
					provider: 'GOOGLE',
					providerUserId: googleProfile.providerUserId,
				});
				await jwtService.generateToken(createdUser, 'access', res);
				await jwtService.generateToken(createdUser, 'refresh', res);
			} catch (error) {
				cookieService.clearTokenCookie(res, 'access');
				cookieService.clearTokenCookie(res, 'refresh');
				await userDAO.delete(createdUser.id);
				throw error;
			}

			res.status(201).json({ data: createdUser });
		},
	);

	public resetPassword = asyncHandler(
		async (req: Request, res: Response): Promise<void> => {
			const { email } = ResetPasswordSchema.parse(req.body);
			const user = await userDAO.getCredentialsByEmail(email);

			if (user?.hashedPassword == null) {
				throw new NotFoundError(
					'Không tìm thấy tài khoản hoặc tài khoản này không thể đặt lại mật khẩu.',
				);
			}

			await this.sendPasswordResetEmail(user.email);

			res.status(202).json({
				message: 'Đã gửi email đặt lại mật khẩu.',
			});
		},
	);

	public resetCurrentUserPassword = asyncHandler(
		async (req: AuthenticatedRequest, res: Response): Promise<void> => {
			const user = await userDAO.getById(req.user.id);

			if (!user) {
				throw new NotFoundError('Tài khoản không còn sử dụng được.');
			}

			const credentials = await userDAO.getCredentialsByEmail(user.email);

			if (credentials?.hashedPassword == null) {
				throw new NotFoundError(
					'Không tìm thấy tài khoản hoặc tài khoản này không thể đặt lại mật khẩu.',
				);
			}

			await this.sendPasswordResetEmail(user.email, user.displayName);

			res.status(202).json({
				message: 'Đã gửi email đặt lại mật khẩu.',
			});
		},
	);

	public changePassword = asyncHandler(
		async (
			req: Request<{ code: string }>,
			res: Response,
		): Promise<void> => {
			const code = req.params.code?.trim();
			const { password } = ChangePasswordSchema.parse(req.body);
			const pendingReset = code
				? await authenRedisService.getPasswordResetAccount(code)
				: null;

			if (!pendingReset) {
				throw new NotFoundError('Mã đặt lại mật khẩu không đúng hoặc đã hết hạn.');
			}

			const credentials = await userDAO.getCredentialsByEmail(pendingReset.email);

			if (!credentials?.id || credentials.id !== pendingReset.userId || credentials.hashedPassword == null) {
				await authenRedisService.deletePasswordReset(code);
				throw new NotFoundError(
					'Không tìm thấy tài khoản hoặc tài khoản này không thể đặt lại mật khẩu.',
				);
			}

			const passwordSaved = await bcryptService.savePassword(
				credentials.id,
				password,
			);

			if (!passwordSaved) {
				throw new InternalServerError('Không đổi được mật khẩu. Vui lòng thử lại.');
			}

			await authenRedisService.deletePasswordReset(code);

			res.status(200).json({
				message: 'Đổi mật khẩu thành công.',
			});
		},
	);

	public logout = asyncHandler(
		async (req: Request, res: Response): Promise<void> => {
			const refreshToken = cookieService.getTokenFromRequest(req, 'refresh');

			try {
				if (refreshToken) {
					const userId = jwtService.getUserIdFromRefreshToken(refreshToken);

					if (userId) {
						await bcryptService.deleteRefreshToken(userId, refreshToken);
					}
				}
			} finally {
				cookieService.clearTokenCookie(res, 'access');
				cookieService.clearTokenCookie(res, 'refresh');
			}

			res.status(204).send();
		},
	);

	public getSession = asyncHandler(
		async (req: AuthenticatedRequest, res: Response): Promise<void> => {
			const refreshToken = cookieService.getTokenFromRequest(req, 'refresh');
			const refreshUserId = refreshToken
				? jwtService.getUserIdFromRefreshToken(refreshToken)
				: null;

			if (!refreshToken || refreshUserId !== req.user.id) {
				cookieService.clearTokenCookie(res, 'access');
				cookieService.clearTokenCookie(res, 'refresh');
				throw new UnauthorizedError(
					'Phiên đăng nhập không hợp lệ. Vui lòng đăng nhập lại.',
					'SESSION_REQUIRED',
				);
			}

			const activeSession = await bcryptService.checkRefreshToken(
				req.user.id,
				refreshToken,
			);

			if (!activeSession) {
				cookieService.clearTokenCookie(res, 'access');
				cookieService.clearTokenCookie(res, 'refresh');
				throw new UnauthorizedError(
					'Phiên đăng nhập đã hết. Vui lòng đăng nhập lại.',
					'SESSION_INVALID',
				);
			}

			const user = await userDAO.getById(req.user.id);

			if (!user) {
				cookieService.clearTokenCookie(res, 'access');
				cookieService.clearTokenCookie(res, 'refresh');
				throw new UnauthorizedError(
					'Tài khoản không còn sử dụng được.',
					'SESSION_INVALID',
				);
			}

			res.status(200).json({ data: user });
		},
	);

	public refreshToken = asyncHandler(
		async (req: Request, res: Response): Promise<void> => {
			const refreshToken =
			cookieService.getTokenFromRequest(req, 'refresh');
			if (!refreshToken) {
				throw new UnauthorizedError(
					'Phiên đăng nhập đã hết. Vui lòng đăng nhập lại.',
					'REFRESH_TOKEN_REQUIRED',
				);
			}
			try {
				await jwtService.refreshToken(refreshToken, res);
			} catch (error) {
				// A dead refresh token (session gone, banned...) must not linger as a cookie
				cookieService.clearTokenCookie(res, 'access');
				cookieService.clearTokenCookie(res, 'refresh');
				throw error;
			}

			res.status(200).json({
				message: 'Đã làm mới phiên đăng nhập.',
			});
		},
	);

	/** The account of a vendor sign-up under review will be created with this email on approval. */
	private async assertNoVendorApplication(email: string): Promise<void> {
		if (await vendorApplicationService.hasPendingApplication(email)) {
			throw new ConflictError(
				'Email này đang có một đơn đăng ký bán hàng chờ duyệt.',
				'VENDOR_APPLICATION_PENDING',
			);
		}
	}

	/** A banned account cannot sign in; the message carries the reason of the ban in force. */
	private async assertNotBanned(user: UserInfo): Promise<void> {
		if (user.status !== 'BANNED' || !user.id) {
			return;
		}

		const ban = await takedownDAO.getActiveBanByUserId(user.id);

		throw new ForbiddenError(
			ban ? `Tài khoản đã bị khoá. Lý do: ${ban.reason}` : 'Tài khoản đã bị khoá.',
			'ACCOUNT_BANNED',
		);
	}

	private async sendPasswordResetEmail(
		email: string,
		displayName?: string,
	): Promise<void> {
		const code = await authenRedisService.savePasswordReset(email);
		const frontendUrl = process.env.FE_URL?.trim();

		try {
			if (!frontendUrl) {
				throw new Error('FE_URL is not configured');
			}

			const resetPasswordUrl = new URL(
				`/authen/reset-password/${encodeURIComponent(code)}`,
				frontendUrl,
			).toString();
			const emailSent = await authenMailService.sendResetPasswordEmail(
				email,
				resetPasswordUrl,
				displayName,
			);

			if (!emailSent) {
				throw new InternalServerError(
					'Không gửi được email đặt lại mật khẩu. Vui lòng thử lại.',
				);
			}
		} catch (error) {
			await authenRedisService.deletePasswordReset(code);
			throw error;
		}
	}
	
}

export default new AuthenController();
