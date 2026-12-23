/**
 * Crash tracking. Every crash in production arrives in Sentry with the screen
 * and the user's last steps (breadcrumbs). Enabled only when a DSN is set.
 */
import * as Sentry from '@sentry/react-native';

import { config } from '@/constants/config';

export function initSentry() {
  if (!config.sentryDsn) return;
  Sentry.init({
    dsn: config.sentryDsn,
    enabled: !__DEV__,
    tracesSampleRate: 0.2,
    sendDefaultPii: false, // no IPs / user data by default (wallet app)
    beforeBreadcrumb(crumb) {
      // Drop request bodies from breadcrumbs: they can hold PINs or amounts
      if (crumb.category === 'xhr' || crumb.category === 'fetch') delete crumb.data?.body;
      return crumb;
    },
  });
}

export { Sentry };
