import { useState, type FocusEvent, type MouseEvent } from 'react';

import type { FieldKind } from './mascotMood';

// Nút hiện/ẩn mật khẩu của ui/PasswordInput (có aria-pressed).
const TOGGLE = 'button[aria-pressed]';

function inputFor(element: Element): HTMLInputElement | HTMLTextAreaElement | null {
  if (element instanceof HTMLInputElement || element instanceof HTMLTextAreaElement) return element;
  if (element.matches(TOGGLE)) return element.parentElement?.querySelector('input') ?? null;
  return null;
}

function isPasswordField(input: HTMLInputElement | HTMLTextAreaElement): boolean {
  return (
    input instanceof HTMLInputElement &&
    (input.type === 'password' || input.parentElement?.querySelector(TOGGLE) != null)
  );
}

// Theo dõi ô đang gõ trong form để Kiến nhìn theo / che mắt / hé mắt.
// Chỉ đọc sự kiện (focus, bấm nút hiện mật khẩu); không đổi giá trị hay hành vi của form.
export function useFieldWatch() {
  const [target, setTarget] = useState<HTMLInputElement | HTMLTextAreaElement | null>(null);
  const [kind, setKind] = useState<FieldKind>(null);
  const [shown, setShown] = useState<Record<string, boolean>>({});

  const handlers = {
    onFocus(event: FocusEvent<HTMLElement>) {
      const input = inputFor(event.target);
      setTarget(input);
      setKind(input ? (isPasswordField(input) ? 'password' : 'text') : null);
    },
    onBlur(event: FocusEvent<HTMLElement>) {
      if (event.currentTarget.contains(event.relatedTarget as Node | null)) return;
      setTarget(null);
      setKind(null);
    },
    onClick(event: MouseEvent<HTMLElement>) {
      const button = (event.target as Element).closest(TOGGLE);
      if (!button || !event.currentTarget.contains(button)) return;
      const input = button.parentElement?.querySelector('input');
      if (!input?.id) return;
      // Nút của PasswordInput chưa vẽ lại: aria-pressed vẫn là giá trị cũ, nên trạng thái mới là phủ định.
      const nowVisible = button.getAttribute('aria-pressed') !== 'true';
      setShown((current) => ({ ...current, [input.id]: nowVisible }));
    },
  };

  const visible = target?.id ? Boolean(shown[target.id]) : false;
  return { handlers, target, kind, visible };
}
