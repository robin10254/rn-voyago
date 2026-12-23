import { create } from 'zustand';

/** App lock: set when the app returns after a while in the background. */
type LockState = {
  isLocked: boolean;
  lock: () => void;
  unlock: () => void;
};

export const useLock = create<LockState>((set) => ({
  isLocked: false,
  lock: () => set({ isLocked: true }),
  unlock: () => set({ isLocked: false }),
}));
