import * as Crypto from 'expo-crypto';

/**
 * One key per payment ATTEMPT (not per tap). The server stores the key; if the
 * same key arrives again (double tap, network retry) it returns the first
 * result instead of charging twice. Create it with useRef so retries reuse it.
 */
export function newIdempotencyKey(): string {
  return Crypto.randomUUID();
}
