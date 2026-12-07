import SocialButton from '@/components/ui/SocialButton';
import { errorMessage } from '@/lib/api';
import {
	startGoogleOAuth,
	type GoogleOAuthFlow,
	type GoogleOAuthPurpose,
} from '@/lib/googleOAuth';

type GoogleOAuthButtonProps = {
	// Động từ trước "với Google", ví dụ "Đăng nhập" → "Đăng nhập với Google".
	action: string;
	flow: GoogleOAuthFlow;
	purpose?: GoogleOAuthPurpose;
	onError: (message: string) => void;
	// Chạy ngay trước khi rời trang sang Google (ví dụ lưu nháp form).
	onBeforeRedirect?: () => void;
};

export default function GoogleOAuthButton({
	action,
	flow,
	purpose,
	onError,
	onBeforeRedirect,
}: GoogleOAuthButtonProps) {
	const handleClick = () => {
		try {
			onBeforeRedirect?.();
			startGoogleOAuth(flow, purpose);
		} catch (error) {
			onError(errorMessage(error, 'Không thể kết nối với Google. Vui lòng thử lại.'));
		}
	};

	return <SocialButton provider='google' action={action} onClick={handleClick} />;
}
