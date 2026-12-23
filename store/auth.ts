/**
 * Auth state (Zustand). App-wide, so it lives in a store, not in a screen.
 * Tokens are NOT in this store: they live in SecureStore. The store only
 * keeps the user and a status the layouts use to redirect.
 */
import { create } from 'zustand';

import type { AuthTokens, User } from '@/features/auth/types';
import { clearQueryCache } from '@/services/queryClient';
import { SECURE_KEYS, secureStorage, tokenStorage } from '@/services/secureStorage';
import { useLock } from '@/store/lock';

type AuthStatus = 'loading' | 'signedIn' | 'signedOut';

type AuthState = {
  user: User | null;
  status: AuthStatus;
  /** Read the saved session on app start (while the splash screen is up). */
  hydrate: () => Promise<void>;
  signIn: (tokens: AuthTokens, user: User) => Promise<void>;
  setUser: (user: User) => void;
  logout: () => Promise<void>;
};

export const useAuth = create<AuthState>((set, get) => ({
  user: null,
  status: 'loading',

  hydrate: async () => {
    try {
      const [token, userJson] = await Promise.all([
        tokenStorage.getRefreshToken(),
        secureStorage.get(SECURE_KEYS.user),
      ]);
      if (token && userJson) {
        set({ user: JSON.parse(userJson) as User, status: 'signedIn' });
        // Coming back from a cold start: ask for Face ID / PIN first.
        useLock.getState().lock();
      } else {
        set({ status: 'signedOut' });
      }
    } catch {
      set({ status: 'signedOut' });
    }
  },

  signIn: async ({ accessToken, refreshToken }, user) => {
    await tokenStorage.setTokens(accessToken, refreshToken);
    await secureStorage.set(SECURE_KEYS.user, JSON.stringify(user));
    set({ user, status: 'signedIn' });
  },

  setUser: (user) => {
    set({ user });
    void secureStorage.set(SECURE_KEYS.user, JSON.stringify(user));
  },

  logout: async () => {
    if (get().status === 'signedOut') return;
    await tokenStorage.clear();
    await clearQueryCache(); // don't leave the last user's trips on disk
    useLock.getState().unlock();
    set({ user: null, status: 'signedOut' });
  },
}));
