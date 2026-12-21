import { describe, expect, it, vi } from 'vitest';

import { blockNonNumericKeys, onlyDigits, onlyPhoneChars } from '../numericInput';

function keyEvent(key: string) {
  return { key, preventDefault: vi.fn() } as unknown as Parameters<typeof blockNonNumericKeys>[0] & {
    preventDefault: ReturnType<typeof vi.fn>;
  };
}

describe('onlyDigits', () => {
  it('bỏ mọi ký tự không phải chữ số', () => {
    expect(onlyDigits('0123abc 456-78.9')).toBe('0123456789');
    expect(onlyDigits('abc')).toBe('');
  });
});

describe('onlyPhoneChars', () => {
  it('giữ chữ số và dấu + ở đầu', () => {
    expect(onlyPhoneChars('+84 912 345 678')).toBe('+84912345678');
    expect(onlyPhoneChars('0912abc345678')).toBe('0912345678');
  });

  it('bỏ dấu + không đứng đầu', () => {
    expect(onlyPhoneChars('09+12')).toBe('0912');
    expect(onlyPhoneChars('++84')).toBe('+84');
  });
});

describe('blockNonNumericKeys', () => {
  it('chặn e, +, -, dấu thập phân với số nguyên không âm', () => {
    for (const key of ['e', 'E', '+', '-', '.', ',']) {
      const event = keyEvent(key);
      blockNonNumericKeys(event);
      expect(event.preventDefault).toHaveBeenCalled();
    }
  });

  it('cho chữ số và phím điều hướng', () => {
    for (const key of ['5', 'Backspace', 'ArrowLeft', 'Tab']) {
      const event = keyEvent(key);
      blockNonNumericKeys(event);
      expect(event.preventDefault).not.toHaveBeenCalled();
    }
  });

  it('cho dấu thập phân / dấu trừ khi bật cờ', () => {
    const dot = keyEvent('.');
    blockNonNumericKeys(dot, { decimal: true });
    expect(dot.preventDefault).not.toHaveBeenCalled();

    const minus = keyEvent('-');
    blockNonNumericKeys(minus, { negative: true });
    expect(minus.preventDefault).not.toHaveBeenCalled();
  });
});
