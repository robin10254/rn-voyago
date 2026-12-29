/**
 * Recent flight searches (routes only), newest first, shown as chips on Home.
 * Persisted with zustand/persist so they survive an app restart. Not secret,
 * so AsyncStorage is fine.
 */
import AsyncStorage from '@react-native-async-storage/async-storage';
import { create } from 'zustand';
import { createJSONStorage, persist } from 'zustand/middleware';

import type { Airport } from '@/features/flights/types';

type AirportLite = Pick<Airport, 'code' | 'city'>;
export type RecentRoute = { from: AirportLite; to: AirportLite };

export const MAX_RECENT = 5;

const sameRoute = (a: RecentRoute, b: RecentRoute) => a.from.code === b.from.code && a.to.code === b.to.code;

/** Pure helper (easy to unit test): put `route` first, drop its old copy, keep the newest MAX_RECENT. */
export function pushRecent(list: RecentRoute[], route: RecentRoute): RecentRoute[] {
  if (route.from.code === route.to.code) return list; // not a real route
  return [route, ...list.filter((r) => !sameRoute(r, route))].slice(0, MAX_RECENT);
}

type RecentState = {
  routes: RecentRoute[];
  add: (route: RecentRoute) => void;
  remove: (route: RecentRoute) => void;
  clear: () => void;
};

export const useRecentSearches = create<RecentState>()(
  persist(
    (set) => ({
      routes: [],
      add: (route) => set((s) => ({ routes: pushRecent(s.routes, route) })),
      remove: (route) => set((s) => ({ routes: s.routes.filter((r) => !sameRoute(r, route)) })),
      clear: () => set({ routes: [] }),
    }),
    { name: 'voyago-recent-searches', storage: createJSONStorage(() => AsyncStorage) },
  ),
);
