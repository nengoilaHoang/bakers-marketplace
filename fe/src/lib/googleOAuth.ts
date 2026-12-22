const GOOGLE_AUTHORIZATION_URL = 'https://accounts.google.com/o/oauth2/v2/auth';
const GOOGLE_OAUTH_CALLBACK_PATHS = {
	login: '/authen/google/callback',
	register: '/authen/google/callbackRegister',
} as const;

// Lỗi khi thiếu GOOGLE_CLIENT_ID (message là mã, không phải câu hiển thị).
export const GOOGLE_OAUTH_NOT_CONFIGURED = 'GOOGLE_OAUTH_NOT_CONFIGURED';

export type GoogleOAuthFlow = keyof typeof GOOGLE_OAUTH_CALLBACK_PATHS;

// Mục đích riêng của một lượt đăng ký Google (cùng callback): 'vendor' = đăng ký bán hàng.
// Google chỉ chấp nhận các redirect URI đã khai, nên không thêm callback mới.
export type GoogleOAuthPurpose = 'vendor';
const GOOGLE_OAUTH_PURPOSE_KEY = 'google-oauth-purpose';

// Tài khoản Google đã chọn cho đơn đăng ký bán hàng (callbackRegister lưu, trang đăng ký đọc).
export const VENDOR_GOOGLE_SIGNUP_KEY = 'vendor-google-signup';

function getGoogleOAuthStateKey(flow: GoogleOAuthFlow): string {
	return `google-oauth-state:${flow}`;
}

export function getGoogleOAuthRedirectUri(flow: GoogleOAuthFlow): string {
	return new URL(
		GOOGLE_OAUTH_CALLBACK_PATHS[flow],
		window.location.origin,
	).toString();
}

export function startGoogleOAuth(
	flow: GoogleOAuthFlow,
	purpose?: GoogleOAuthPurpose,
	clientIdOverride?: string | null,
): void {
	const clientId = clientIdOverride?.trim();

	if (!clientId) {
		// Câu báo lỗi do GoogleOAuthButton dịch theo mã này.
		throw new Error(GOOGLE_OAUTH_NOT_CONFIGURED);
	}

	const state = crypto.randomUUID();
	const authorizationUrl = new URL(GOOGLE_AUTHORIZATION_URL);

	sessionStorage.setItem(getGoogleOAuthStateKey(flow), state);
	if (purpose) {
		sessionStorage.setItem(GOOGLE_OAUTH_PURPOSE_KEY, purpose);
	} else {
		sessionStorage.removeItem(GOOGLE_OAUTH_PURPOSE_KEY);
	}
	authorizationUrl.searchParams.set('client_id', clientId);
	authorizationUrl.searchParams.set('redirect_uri', getGoogleOAuthRedirectUri(flow));
	authorizationUrl.searchParams.set('response_type', 'code');
	authorizationUrl.searchParams.set('scope', 'openid email profile');
	authorizationUrl.searchParams.set('state', state);
	authorizationUrl.searchParams.set('include_granted_scopes', 'true');
	authorizationUrl.searchParams.set('prompt', 'select_account');

	window.location.assign(authorizationUrl.toString());
}

export function consumeGoogleOAuthState(
	receivedState: string,
	flow: GoogleOAuthFlow,
): boolean {
	const stateKey = getGoogleOAuthStateKey(flow);
	const expectedState = sessionStorage.getItem(stateKey);

	sessionStorage.removeItem(stateKey);

	return Boolean(expectedState) && receivedState === expectedState;
}

/** Đọc rồi xoá mục đích của lượt Google vừa quay về (null = đăng ký / đăng nhập thường). */
export function consumeGoogleOAuthPurpose(): GoogleOAuthPurpose | null {
	const purpose = sessionStorage.getItem(GOOGLE_OAUTH_PURPOSE_KEY);

	sessionStorage.removeItem(GOOGLE_OAUTH_PURPOSE_KEY);

	return purpose === 'vendor' ? purpose : null;
}
