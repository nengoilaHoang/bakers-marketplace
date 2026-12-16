let isOpen = false;
const listeners: Set<() => void> = new Set();

const emitChange = () => {
  listeners.forEach((listener) => listener());
};

export const aiChatStore = {
  toggle: () => {
    isOpen = !isOpen;
    emitChange();
  },

  setOpen: (next: boolean) => {
    if (isOpen === next) return;
    isOpen = next;
    emitChange();
  },

  subscribe: (onStoreChange: () => void) => {
    listeners.add(onStoreChange);
    return () => {
      listeners.delete(onStoreChange);
    };
  },

  getSnapshot: (): boolean => isOpen,
};
