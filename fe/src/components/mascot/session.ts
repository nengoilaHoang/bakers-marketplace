import { safeStorage } from './storage';

const PREFIX = 'kien-tho-once:';

// true ở lần gọi đầu tiên trong phiên (theo sessionStorage), false các lần sau.
// Không có storage → luôn true (thà chào thêm còn hơn không chào).
export function onceInSession(key: string, storage: Storage | null = safeStorage('session')): boolean {
  if (!storage) return true;
  try {
    if (storage.getItem(PREFIX + key)) return false;
    storage.setItem(PREFIX + key, '1');
    return true;
  } catch {
    return true;
  }
}
