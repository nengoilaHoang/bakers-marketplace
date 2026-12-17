// Hàm thuần quyết định Kiến làm gì ở các trang đăng nhập / đăng ký.
// Chỉ phục vụ hoạt hình: không ảnh hưởng validate hay gửi form.
import type { MascotExpression, MascotPose } from '@/components/mascot/types';

export type FieldKind = 'text' | 'password' | null;

// Ở ô mật khẩu: đang ẩn thì che mắt, đang hiện thì hé mắt. Ô khác: giữ tư thế thường.
export function passwordPose(kind: FieldKind, visible: boolean, fallback: MascotPose): MascotPose {
  if (kind !== 'password') return fallback;
  return visible ? 'peek' : 'cover-eyes';
}

// Mã lỗi tài khoản bị chặn: Kiến im lặng (không lắc đầu trêu người dùng).
const QUIET_CODES = new Set(['ACCOUNT_BANNED', 'ACCOUNT_WARNED', 'VENDOR_APPLICATION_PENDING']);

// wrong: sai email / mật khẩu → lắc đầu, mếu.
// quiet: bị khoá, đơn chờ duyệt, lỗi mạng / máy chủ → mặt lo, đứng yên.
export function loginErrorMood(status: number | undefined, code?: string): 'wrong' | 'quiet' {
  if (code && QUIET_CODES.has(code)) return 'quiet';
  if (status === 400 || status === 401) return 'wrong';
  return 'quiet';
}

export function validRatio(checks: readonly boolean[]): number {
  if (checks.length === 0) return 0;
  return checks.filter(Boolean).length / checks.length;
}

// Điền càng đủ càng hào hứng: cười → vui → mắt sao.
export function progressExpression(ratio: number): MascotExpression {
  if (ratio >= 1) return 'star';
  if (ratio >= 0.5) return 'happy';
  return 'smile';
}

const EMAIL_LIKE = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

type RegisterForm = Readonly<{
  displayName: string;
  email: string;
  password: string;
  confirmPassword: string;
}>;

// Ô nào "trông đã ổn" (theo đúng ràng buộc sẵn có của các ô: bắt buộc, email, 8–72 ký tự, khớp nhau).
export function registerChecks(form: RegisterForm): boolean[] {
  const passwordOk = form.password.length >= 8 && form.password.length <= 72;
  return [
    form.displayName.trim().length > 0,
    EMAIL_LIKE.test(form.email.trim()),
    passwordOk,
    passwordOk && form.confirmPassword === form.password,
  ];
}
