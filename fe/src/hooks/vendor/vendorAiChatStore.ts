let isOpen = false;
const listeners = new Set<() => void>();

const notify = () => {
  listeners.forEach((listener) => listener());
};

export const vendorAiChatStore = {
  subscribe: (listener: () => void) => {
    listeners.add(listener);
    return () => {
      listeners.delete(listener);
    };
  },
  getSnapshot: () => isOpen,
  setOpen: (next: boolean) => {
    if (isOpen === next) return;
    isOpen = next;
    notify();
  },
  toggle: () => {
    isOpen = !isOpen;
    notify();
  },
};
