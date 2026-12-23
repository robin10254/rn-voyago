/**
 * Encrypted key-value storage for secrets (tokens, PIN hash).
 * - iOS: Keychain, Android: Keystore (via expo-secure-store).
 * - NEVER AsyncStorage for secrets: it is plain text on disk.
 *
 * Web has no secure store. We fall back to sessionStorage ONLY so the
 * project can be demoed in a browser; a real web app would use httpOnly cookies.
 */
import * as SecureStore from 'expo-secure-store';
import { Platform } from 'react-native';

const isWeb = Platform.OS === 'web';

export const SECURE_KEYS = {
  token: 'token',
  refreshToken: 'refreshToken',
  user: 'user',
  pinHash: 'pinHash',
  pinSalt: 'pinSalt',
} as const;

type SecureKey = (typeof SECURE_KEYS)[keyof typeof SECURE_KEYS];

export const secureStorage = {
  async get(key: SecureKey): Promise<string | null> {
    if (isWeb) return globalThis.sessionStorage?.getItem(key) ?? null;
    return SecureStore.getItemAsync(key);
  },
  async set(key: SecureKey, value: string): Promise<void> {
    if (isWeb) return globalThis.sessionStorage?.setItem(key, value);
    await SecureStore.setItemAsync(key, value, {
      // Readable only after the first unlock and never restored to another device.
      keychainAccessible: SecureStore.AFTER_FIRST_UNLOCK_THIS_DEVICE_ONLY,
    });
  },
  async remove(key: SecureKey): Promise<void> {
    if (isWeb) return globalThis.sessionStorage?.removeItem(key);
    await SecureStore.deleteItemAsync(key);
  },
};

export const tokenStorage = {
  getAccessToken: () => secureStorage.get(SECURE_KEYS.token),
  getRefreshToken: () => secureStorage.get(SECURE_KEYS.refreshToken),
  setAccessToken: (t: string) => secureStorage.set(SECURE_KEYS.token, t),
  async setTokens(accessToken: string, refreshToken: string) {
    await Promise.all([
      secureStorage.set(SECURE_KEYS.token, accessToken),
      secureStorage.set(SECURE_KEYS.refreshToken, refreshToken),
    ]);
  },
  async clear() {
    await Promise.all([
      secureStorage.remove(SECURE_KEYS.token),
      secureStorage.remove(SECURE_KEYS.refreshToken),
      secureStorage.remove(SECURE_KEYS.user),
    ]);
  },
};
