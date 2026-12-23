/**
 * Wallet PIN. Stored as SHA-256(salt + pin) in SecureStore, never in plain
 * text. (A real wallet also verifies the PIN on the server.)
 * After too many wrong tries the user is logged out.
 */
import * as Crypto from 'expo-crypto';

import { SECURE_KEYS, secureStorage } from './secureStorage';

export const PIN_LENGTH = 4;
export const MAX_PIN_ATTEMPTS = 5;

let failedAttempts = 0;

const hash = (salt: string, pin: string) =>
  Crypto.digestStringAsync(Crypto.CryptoDigestAlgorithm.SHA256, `${salt}:${pin}`);

export const pinService = {
  async set(pin: string) {
    const salt = Crypto.randomUUID();
    await secureStorage.set(SECURE_KEYS.pinSalt, salt);
    await secureStorage.set(SECURE_KEYS.pinHash, await hash(salt, pin));
    failedAttempts = 0;
  },
  async verify(pin: string): Promise<{ ok: boolean; attemptsLeft: number }> {
    const [salt, stored] = await Promise.all([
      secureStorage.get(SECURE_KEYS.pinSalt),
      secureStorage.get(SECURE_KEYS.pinHash),
    ]);
    const ok = !!salt && !!stored && (await hash(salt, pin)) === stored;
    failedAttempts = ok ? 0 : failedAttempts + 1;
    return { ok, attemptsLeft: MAX_PIN_ATTEMPTS - failedAttempts };
  },
  async clear() {
    await Promise.all([secureStorage.remove(SECURE_KEYS.pinHash), secureStorage.remove(SECURE_KEYS.pinSalt)]);
    failedAttempts = 0;
  },
};
