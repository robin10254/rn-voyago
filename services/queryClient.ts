/**
 * React Query setup.
 * - Server data (flights, bookings, wallet) lives ONLY in React Query.
 * - Bookings are persisted to AsyncStorage so "My trips" opens offline
 *   (e.g. at the airport with no data). Wallet data is NOT persisted: it must
 *   be fresh, and money data should not sit on disk.
 * - onlineManager <- NetInfo, focusManager <- AppState: React Query pauses
 *   when offline and refetches when the app comes back to the foreground.
 */
import AsyncStorage from '@react-native-async-storage/async-storage';
import NetInfo from '@react-native-community/netinfo';
import { createAsyncStoragePersister } from '@tanstack/query-async-storage-persister';
import { focusManager, onlineManager, QueryClient } from '@tanstack/react-query';
import type { PersistQueryClientProviderProps } from '@tanstack/react-query-persist-client';
import { AppState, Platform } from 'react-native';

import { getErrorStatus } from '@/utils/errors';

const DAY = 24 * 60 * 60 * 1000;

export const queryClient = new QueryClient({
  defaultOptions: {
    queries: {
      staleTime: 30_000,
      gcTime: DAY, // must be >= persist maxAge, or persisted data is dropped
      retry: (failureCount, error) => {
        const status = getErrorStatus(error);
        if (status && status >= 400 && status < 500) return false; // client errors won't fix themselves
        return failureCount < 2;
      },
    },
    mutations: {
      // Payments must never be retried automatically. Retries are explicit and
      // reuse the same idempotency key.
      retry: 0,
    },
  },
});

export const queryPersister = createAsyncStoragePersister({
  storage: AsyncStorage,
  key: 'voyago-query-cache',
  throttleTime: 1000,
});

export const persistOptions: PersistQueryClientProviderProps['persistOptions'] = {
  persister: queryPersister,
  maxAge: DAY,
  buster: 'v1', // change to throw away old caches after a data shape change
  dehydrateOptions: {
    shouldDehydrateQuery: (q) => q.state.status === 'success' && q.queryKey[0] === 'bookings',
  },
};

onlineManager.setEventListener((setOnline) =>
  NetInfo.addEventListener((state) => {
    setOnline(state.isConnected !== false && state.isInternetReachable !== false);
  }),
);

if (Platform.OS !== 'web') {
  focusManager.setEventListener((handleFocus) => {
    const sub = AppState.addEventListener('change', (s) => handleFocus(s === 'active'));
    return () => sub.remove();
  });
}

export async function clearQueryCache() {
  queryClient.clear();
  await queryPersister.removeClient();
}
