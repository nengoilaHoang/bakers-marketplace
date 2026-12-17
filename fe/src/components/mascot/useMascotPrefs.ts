import { useSyncExternalStore } from 'react';

import { DEFAULT_PREFS, readMascotPrefs, writeMascotPrefs, type MascotPrefs } from './prefs';

// Kho lựa chọn dùng chung (kiến góc màn hình + nút "Hiện Kiến" ở footer), đồng bộ giữa các tab.
const listeners = new Set<() => void>();
let cache: MascotPrefs | null = null;

function snapshot(): MascotPrefs {
  cache ??= readMascotPrefs();
  return cache;
}

function subscribe(listener: () => void) {
  listeners.add(listener);
  const onStorage = (e: StorageEvent) => {
    if (e.key !== 'kien-tho-prefs') return;
    cache = null;
    listener();
  };
  window.addEventListener('storage', onStorage);
  return () => {
    listeners.delete(listener);
    window.removeEventListener('storage', onStorage);
  };
}

export function updateMascotPrefs(update: (prefs: MascotPrefs) => MascotPrefs) {
  const next = update(snapshot());
  cache = next;
  writeMascotPrefs(next);
  listeners.forEach((l) => l());
}

// SSR và lần render đầu luôn trả mặc định để không lệch hydration.
export function useMascotPrefs(): MascotPrefs {
  return useSyncExternalStore(subscribe, snapshot, () => DEFAULT_PREFS);
}
