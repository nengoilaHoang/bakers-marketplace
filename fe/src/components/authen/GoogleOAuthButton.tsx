import { useTranslations } from 'next-intl';

import SocialButton from '@/components/ui/SocialButton';
import { useErrorMessage } from '@/hooks/useErrorMessage';
import {
	GOOGLE_OAUTH_NOT_CONFIGURED,
	startGoogleOAuth,
	type GoogleOAuthFlow,
	type GoogleOAuthPurpose,
} from '@/lib/googleOAuth';

type GoogleOAuthButtonProps = {
	// Động từ trước "với Google", ví dụ "Đăng nhập" → "Đăng nhập với Google".
	action: string;
	flow: GoogleOAuthFlow;
	purpose?: GoogleOAuthPurpose;
	clientId?: string | null;
	onError: (message: string) => void;
	// Chạy ngay trước khi rời trang sang Google (ví dụ lưu nháp form).
	onBeforeRedirect?: () => void;
};

export default function GoogleOAuthButton({
	action,
	flow,
	purpose,
	clientId,
	onError,
	onBeforeRedirect,
}: GoogleOAuthButtonProps) {
	const t = useTranslations('auth.google');
	const getErrorMessage = useErrorMessage();
	const handleClick = () => {
		try {
			onBeforeRedirect?.();
			startGoogleOAuth(flow, purpose, clientId);
		} catch (error) {
			if (error instanceof Error && error.message === GOOGLE_OAUTH_NOT_CONFIGURED) {
				onError(t('notConfigured'));
				return;
			}
			onError(getErrorMessage(error, t('connectError')));
		}
	};

	return <SocialButton provider='google' action={action} onClick={handleClick} />;
}
