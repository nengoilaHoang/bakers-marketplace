import { useSyncExternalStore } from 'react';

import { findTour } from './vendorTours';

// Trạng thái tour hướng dẫn, lưu ở trình duyệt:
// - tour đang chạy (sessionStorage): giữ qua các lần chuyển trang, đóng tab là thôi;
// - tour đã xem xong (localStorage): để trang Hướng dẫn hiện tiến độ.
const ACTIVE_KEY = 'tour.active';
const DONE_KEY = 'vendor.tours.done';

export type ActiveTour = Readonly<{ id: string; step: number }>;

const listeners = new Set<() => void>();

function emit() {
  listeners.forEach((listener) => listener());
}

function subscribe(listener: () => void) {
  listeners.add(listener);
  // Tab khác đổi tiến độ (localStorage) thì cập nhật luôn.
  window.addEventListener('storage', listener);
  return () => {
    listeners.delete(listener);
    window.removeEventListener('storage', listener);
  };
}

// useSyncExternalStore cần cùng một object khi dữ liệu chưa đổi: nhớ theo chuỗi đã đọc.
let activeRaw: string | null = null;
let activeValue: ActiveTour | null = null;

function readActive(): ActiveTour | null {
  const raw = window.sessionStorage.getItem(ACTIVE_KEY);
  if (raw !== activeRaw) {
    activeRaw = raw;
    try {
      const parsed = raw ? (JSON.parse(raw) as ActiveTour) : null;
      activeValue = parsed && findTour(parsed.id) ? parsed : null;
    } catch {
      activeValue = null;
    }
  }
  return activeValue;
}

const EMPTY: readonly string[] = [];
let doneRaw: string | null = null;
let doneValue: readonly string[] = EMPTY;

function readDone(): readonly string[] {
  const raw = window.localStorage.getItem(DONE_KEY);
  if (raw !== doneRaw) {
    doneRaw = raw;
    try {
      const parsed: unknown = raw ? JSON.parse(raw) : [];
      doneValue = Array.isArray(parsed) ? parsed.filter((id): id is string => typeof id === 'string') : EMPTY;
    } catch {
      doneValue = EMPTY;
    }
  }
  return doneValue;
}

function writeActive(value: ActiveTour | null) {
  if (value) window.sessionStorage.setItem(ACTIVE_KEY, JSON.stringify(value));
  else window.sessionStorage.removeItem(ACTIVE_KEY);
  emit();
}

export function useActiveTour(): ActiveTour | null {
  return useSyncExternalStore(subscribe, readActive, () => null);
}

export function useDoneTours(): readonly string[] {
  return useSyncExternalStore(subscribe, readDone, () => EMPTY);
}

export function startTour(id: string) {
  if (findTour(id)) writeActive({ id, step: 0 });
}

export function goToStep(step: number) {
  const active = readActive();
  if (active) writeActive({ id: active.id, step });
}

export function stopTour() {
  writeActive(null);
}

// Xem hết các bước: đánh dấu đã xong rồi tắt tour.
export function finishTour() {
  const active = readActive();
  if (active && !readDone().includes(active.id)) {
    window.localStorage.setItem(DONE_KEY, JSON.stringify([...readDone(), active.id]));
  }
  writeActive(null);
}
