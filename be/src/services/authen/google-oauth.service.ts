import { getFrontendUrl } from '#/utils/fe-url.js';
import { InternalServerError, UnauthorizedError } from '#/utils/http-errors.js';
import jwt, { type JwtPayload } from 'jsonwebtoken';
import { z } from 'zod';

const GOOGLE_TOKEN_ENDPOINT = 'https://oauth2.googleapis.com/token';

const GoogleTokenResponseSchema = z.object({
  id_token: z.string().min(1),
});

const GoogleTokenErrorSchema = z.object({
  error: z.string().optional(),
  error_description: z.string().optional(),
});

const GoogleIdTokenSchema = z.object({
  iss: z.enum(['https://accounts.google.com', 'accounts.google.com']),
  aud: z.union([z.string(), z.array(z.string())]),
  sub: z.string().min(1),
  email: z.email(),
  email_verified: z.union([z.boolean(), z.literal('true'), z.literal('false')]),
  name: z.string().trim().min(1).optional(),
  exp: z.number().int(),
});

export type GoogleProfile = {
  providerUserId: string;
  email: string;
  displayName: string;
};

class GoogleOAuthService {
  public async exchangeCode(
    code: string,
    redirectUri: string,
  ): Promise<GoogleProfile> {
    const clientId = process.env.GOOGLE_CLIENT_ID?.trim();
    const clientSecret = process.env.GOOGLE_CLIENT_SECRET?.trim();

    if (!clientId || !clientSecret) {
      throw new InternalServerError(
        'Đăng nhập bằng Google hiện chưa sẵn sàng.',
      );
    }

    this.assertAllowedRedirectUri(redirectUri);

    const response = await fetch(GOOGLE_TOKEN_ENDPOINT, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/x-www-form-urlencoded',
      },
      body: new URLSearchParams({
        code,
        client_id: clientId,
        client_secret: clientSecret,
        redirect_uri: redirectUri,
        grant_type: 'authorization_code',
      }),
    });

    if (!response.ok) {
      const errorBody = GoogleTokenErrorSchema.safeParse(
        await response.json().catch(() => null),
      );
      const googleError = errorBody.success ? errorBody.data : {};

      console.error('[GOOGLE_OAUTH_TOKEN_ERROR]', {
        status: response.status,
        error: googleError.error ?? 'unknown_error',
        description: googleError.error_description ?? 'No description',
      });

      if (googleError.error === 'invalid_client') {
        throw new UnauthorizedError(
          'Đăng nhập bằng Google hiện chưa sẵn sàng.',
          'GOOGLE_CLIENT_INVALID',
        );
      }

      throw new UnauthorizedError(
        'Phiên đăng nhập Google đã hết hạn. Vui lòng thử lại.',
        'GOOGLE_AUTHORIZATION_CODE_REJECTED',
      );
    }

    const tokenResponse = GoogleTokenResponseSchema.safeParse(
      await response.json(),
    );

    if (!tokenResponse.success) {
      throw new UnauthorizedError(
        'Không xác minh được tài khoản Google. Vui lòng thử lại.',
      );
    }

    const decodedToken = jwt.decode(tokenResponse.data.id_token);
    const claims = GoogleIdTokenSchema.safeParse(
      typeof decodedToken === 'string' || decodedToken === null
        ? null
        : (decodedToken as JwtPayload),
    );

    if (!claims.success) {
      throw new UnauthorizedError(
        'Không xác minh được tài khoản Google. Vui lòng thử lại.',
      );
    }

    const audiences = Array.isArray(claims.data.aud)
      ? claims.data.aud
      : [claims.data.aud];
    const emailVerified =
      claims.data.email_verified === true ||
      claims.data.email_verified === 'true';

    if (
      !audiences.includes(clientId) ||
      claims.data.exp * 1000 <= Date.now() ||
      !emailVerified
    ) {
      throw new UnauthorizedError(
        'Không xác minh được tài khoản Google. Vui lòng thử lại.',
      );
    }

    return {
      providerUserId: claims.data.sub,
      email: claims.data.email.toLowerCase(),
      displayName:
        claims.data.name ?? claims.data.email.split('@')[0] ?? 'Google User',
    };
  }

  private assertAllowedRedirectUri(redirectUri: string): void {
    const frontendUrl = getFrontendUrl();
    const allowedRedirectUris = [
      process.env.GOOGLE_REDIRECT_URI?.trim() ||
        `${frontendUrl}/authen/google/callback`,
      process.env.GOOGLE_REGISTER_REDIRECT_URI?.trim() ||
        `${frontendUrl}/authen/google/callbackRegister`,
    ];

    if (allowedRedirectUris.length === 0) {
      throw new InternalServerError(
        'Đăng nhập bằng Google hiện chưa sẵn sàng.',
      );
    }

    if (!allowedRedirectUris.includes(redirectUri)) {
      throw new UnauthorizedError('Đăng nhập bằng Google hiện chưa sẵn sàng.');
    }
  }
}

export default new GoogleOAuthService();
