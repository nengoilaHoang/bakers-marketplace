// Lấy Web Storage an toàn: không có window (SSR) hoặc trình duyệt chặn → null.
export function safeStorage(kind: 'local' | 'session'): Storage | null {
  if (typeof window === 'undefined') return null;
  try {
    return kind === 'local' ? window.localStorage : window.sessionStorage;
  } catch {
    return null;
  }
}
