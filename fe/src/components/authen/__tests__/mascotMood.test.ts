import { describe, expect, it } from 'vitest';

import {
  loginErrorMood,
  passwordPose,
  progressExpression,
  registerChecks,
  validRatio,
} from '../mascotMood';

describe('passwordPose', () => {
  it('giữ tư thế thường khi không ở ô mật khẩu', () => {
    expect(passwordPose(null, false, 'idle')).toBe('idle');
    expect(passwordPose('text', true, 'point')).toBe('point');
  });
  it('che mắt khi gõ mật khẩu đang ẩn', () => {
    expect(passwordPose('password', false, 'idle')).toBe('cover-eyes');
  });
  it('hé mắt khi mật khẩu đang hiện', () => {
    expect(passwordPose('password', true, 'point')).toBe('peek');
  });
});

describe('loginErrorMood', () => {
  it('sai email/mật khẩu thì lắc đầu', () => {
    expect(loginErrorMood(401)).toBe('wrong');
    expect(loginErrorMood(400)).toBe('wrong');
  });
  it('tài khoản bị khoá / đơn chờ duyệt thì im lặng', () => {
    expect(loginErrorMood(403, 'ACCOUNT_BANNED')).toBe('quiet');
    expect(loginErrorMood(403, 'VENDOR_APPLICATION_PENDING')).toBe('quiet');
    expect(loginErrorMood(401, 'ACCOUNT_BANNED')).toBe('quiet');
  });
  it('lỗi mạng / máy chủ không phải lỗi người dùng: im lặng', () => {
    expect(loginErrorMood(undefined)).toBe('quiet');
    expect(loginErrorMood(500)).toBe('quiet');
  });
});

describe('validRatio', () => {
  it('tính tỉ lệ ô hợp lệ', () => {
    expect(validRatio([])).toBe(0);
    expect(validRatio([true, false, false, false])).toBe(0.25);
    expect(validRatio([true, true, true, true])).toBe(1);
  });
});

describe('progressExpression', () => {
  it('chưa điền gì hoặc ít thì cười nhẹ', () => {
    expect(progressExpression(0)).toBe('smile');
    expect(progressExpression(0.25)).toBe('smile');
  });
  it('điền được một nửa trở lên thì vui', () => {
    expect(progressExpression(0.5)).toBe('happy');
    expect(progressExpression(0.75)).toBe('happy');
  });
  it('đủ hết thì mắt sao', () => {
    expect(progressExpression(1)).toBe('star');
  });
});

describe('registerChecks', () => {
  const empty = { displayName: '', email: '', password: '', confirmPassword: '' };
  it('form trống: không ô nào hợp lệ', () => {
    expect(registerChecks(empty)).toEqual([false, false, false, false]);
  });
  it('tên chỉ có khoảng trắng chưa tính', () => {
    expect(registerChecks({ ...empty, displayName: '   ' })[0]).toBe(false);
  });
  it('email cần có @ và dấu chấm', () => {
    expect(registerChecks({ ...empty, email: 'an' })[1]).toBe(false);
    expect(registerChecks({ ...empty, email: 'an@example.com' })[1]).toBe(true);
  });
  it('mật khẩu 8–72 ký tự, xác nhận phải khớp', () => {
    expect(registerChecks({ ...empty, password: 'short' })[2]).toBe(false);
    expect(registerChecks({ ...empty, password: 'x'.repeat(73) })[2]).toBe(false);
    const ok = registerChecks({ ...empty, password: 'Bakers@123', confirmPassword: 'Bakers@123' });
    expect(ok[2]).toBe(true);
    expect(ok[3]).toBe(true);
    expect(registerChecks({ ...empty, password: 'Bakers@123', confirmPassword: 'Bakers@12' })[3]).toBe(false);
  });
});
