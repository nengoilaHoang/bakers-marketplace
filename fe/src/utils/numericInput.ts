import type { KeyboardEvent } from 'react';

/** Chỉ giữ chữ số: CCCD, mã số thuế, năm thành lập... (gõ hay dán chữ vào đều bị bỏ). */
export function onlyDigits(value: string): string {
  return value.replace(/\D/g, '');
}

/** Số điện thoại: chỉ chữ số, riêng dấu + được giữ nếu đứng đầu (+84...). */
export function onlyPhoneChars(value: string): string {
  const trimmed = value.trimStart();
  return (trimmed.startsWith('+') ? '+' : '') + onlyDigits(trimmed);
}

/**
 * onKeyDown cho ô type='number': trình duyệt vẫn cho gõ e, E, +, - (và dấu thập phân),
 * nên chặn các phím đó. Mặc định là số nguyên không âm; số lẻ / số âm thì bật cờ tương ứng.
 */
export function blockNonNumericKeys(
  event: KeyboardEvent<HTMLInputElement>,
  { decimal = false, negative = false }: { decimal?: boolean; negative?: boolean } = {},
): void {
  const blocked = ['e', 'E', '+'];
  if (!decimal) blocked.push('.', ',');
  if (!negative) blocked.push('-');
  if (blocked.includes(event.key)) event.preventDefault();
}
