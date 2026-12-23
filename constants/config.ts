/**
 * Runtime config read from EXPO_PUBLIC_* env values.
 * These are inlined into the JS bundle at build time, so they are PUBLIC:
 * never put secret keys here. Per-environment values live in eas.json / .env.
 */
const apiUrl = process.env.EXPO_PUBLIC_API_URL ?? 'https://dev-api.voyago.example.com';

// Only HTTPS in production. Fail fast instead of shipping a cleartext API.
if (!__DEV__ && !apiUrl.startsWith('https://')) {
  throw new Error('EXPO_PUBLIC_API_URL must use https:// in production builds');
}

export const config = {
  apiUrl,
  useMockApi: (process.env.EXPO_PUBLIC_USE_MOCK_API ?? 'true') === 'true',
  sentryDsn: process.env.EXPO_PUBLIC_SENTRY_DSN ?? '',
  requestTimeoutMs: 15_000,
  /** Lock the app if it stays in the background longer than this. */
  autoLockAfterMs: 60_000,
  /** Debounce for search boxes. */
  searchDebounceMs: 300,
  /** How often to poll a pending payment. */
  paymentPollMs: 3_000,
  /** Deep link scheme, must match app.json "scheme". */
  scheme: 'voyago',
  supportPhone: '+8809610000000',
  currency: 'BDT',
} as const;
