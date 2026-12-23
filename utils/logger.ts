/**
 * Use this instead of console.log.
 * - Silent in production builds (console.log slows the JS thread and leaks data).
 * - Redacts anything that looks like a secret, so a token/PIN/card never
 *   ends up in logs by accident.
 */
import * as Sentry from '@sentry/react-native';

const SENSITIVE = /token|password|pin|otp|card|cvv|authorization|secret/i;

function redact(value: unknown, depth = 0): unknown {
  if (depth > 4 || value === null || typeof value !== 'object') return value;
  if (Array.isArray(value)) return value.map((v) => redact(v, depth + 1));
  return Object.fromEntries(
    Object.entries(value as Record<string, unknown>).map(([k, v]) => [
      k,
      SENSITIVE.test(k) ? '[REDACTED]' : redact(v, depth + 1),
    ]),
  );
}

export const logger = {
  debug(message: string, data?: unknown) {
    if (__DEV__) console.log(`[debug] ${message}`, data === undefined ? '' : redact(data));
  },
  warn(message: string, data?: unknown) {
    if (__DEV__) console.warn(`[warn] ${message}`, data === undefined ? '' : redact(data));
  },
  /** Errors also go to Sentry in production. */
  error(message: string, error?: unknown) {
    if (__DEV__) console.error(`[error] ${message}`, error);
    Sentry.captureException(error ?? new Error(message), { extra: { message } });
  },
};
