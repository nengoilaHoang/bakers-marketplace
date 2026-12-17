import { safeStorage } from './storage';

export type MascotMode = 'shown' | 'minimized' | 'hidden';

export type MascotPrefs = {
  mode: MascotMode;
  greeted: boolean;
  tipsSeen: string[];
  tipsDay: string;
  tipsToday: number;
};

const KEY = 'kien-tho-prefs';
const MODES: MascotMode[] = ['shown', 'minimized', 'hidden'];

export const DEFAULT_PREFS: MascotPrefs = Object.freeze({
  mode: 'shown',
  greeted: false,
  tipsSeen: [],
  tipsDay: '',
  tipsToday: 0,
}) as MascotPrefs;

// Đọc lựa chọn của người dùng về Kiến. Không có storage (SSR) hoặc dữ liệu hỏng → mặc định.
// `storage` bỏ trống = localStorage; null = không có storage.
export function readMascotPrefs(storage: Storage | null = safeStorage('local')): MascotPrefs {
  if (!storage) return DEFAULT_PREFS;
  try {
    const raw = storage.getItem(KEY);
    if (!raw) return DEFAULT_PREFS;
    const data = JSON.parse(raw) as Partial<MascotPrefs> | null;
    if (!data || typeof data !== 'object') return DEFAULT_PREFS;
    return {
      mode: MODES.includes(data.mode as MascotMode) ? (data.mode as MascotMode) : 'shown',
      greeted: data.greeted === true,
      tipsSeen: Array.isArray(data.tipsSeen) ? data.tipsSeen.filter((t): t is string => typeof t === 'string') : [],
      tipsDay: typeof data.tipsDay === 'string' ? data.tipsDay : '',
      tipsToday: typeof data.tipsToday === 'number' ? data.tipsToday : 0,
    };
  } catch {
    return DEFAULT_PREFS;
  }
}

export function writeMascotPrefs(prefs: MascotPrefs, storage: Storage | null = safeStorage('local')): void {
  if (!storage) return;
  try {
    storage.setItem(KEY, JSON.stringify(prefs));
  } catch {
    // Hết dung lượng hoặc bị chặn: bỏ qua, lần sau Kiến dùng mặc định.
  }
}
