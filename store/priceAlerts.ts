/**
 * Price alerts: "tell me when DAC → CXB on 5 Jan drops to BDT 4,000 or less".
 * Saved on this device (zustand persist). The app checks them itself when it
 * opens and every minute while open (see usePriceAlertWatcher). A real app
 * would let the SERVER check and send a push, so it works with the app closed.
 */
import AsyncStorage from '@react-native-async-storage/async-storage';
import * as Crypto from 'expo-crypto';
import { create } from 'zustand';
import { createJSONStorage, persist } from 'zustand/middleware';

import type { Airport } from '@/features/flights/types';
import { dayjs } from '@/utils/date';
import type { Poisha } from '@/utils/money';

type AirportLite = Pick<Airport, 'code' | 'city'>;

export type PriceAlert = {
  id: string;
  from: AirportLite;
  to: AirportLite;
  /** Travel date, YYYY-MM-DD */
  date: string;
  /** Fire when the cheapest fare is at or below this. */
  target: Poisha;
  createdAt: string;
  lastPrice: Poisha | null;
  lastCheckedAt: string | null;
  /** Set once, the first time the price reached the target. */
  triggeredAt: string | null;
};

export type AlertStatus = 'watching' | 'triggered' | 'expired';

export function alertStatus(a: PriceAlert, now = dayjs()): AlertStatus {
  if (a.triggeredAt) return 'triggered';
  if (dayjs(a.date).isBefore(now, 'day')) return 'expired';
  return 'watching';
}

/** Pure: apply a newly seen cheapest price. `fired` is true only the first time it hits the target. */
export function applyPrice(a: PriceAlert, lowest: Poisha, now: string): { alert: PriceAlert; fired: boolean } {
  const fired = !a.triggeredAt && lowest <= a.target;
  return {
    alert: { ...a, lastPrice: lowest, lastCheckedAt: now, triggeredAt: fired ? now : a.triggeredAt },
    fired,
  };
}

const sameTrip = (a: Pick<PriceAlert, 'from' | 'to' | 'date'>, b: Pick<PriceAlert, 'from' | 'to' | 'date'>) =>
  a.from.code === b.from.code && a.to.code === b.to.code && a.date === b.date;

type NewAlert = Pick<PriceAlert, 'from' | 'to' | 'date' | 'target'> & { lastPrice: Poisha | null };

type State = {
  alerts: PriceAlert[];
  /** One alert per route + date: adding again replaces the target and re-arms it. */
  add: (a: NewAlert) => void;
  remove: (id: string) => void;
  update: (alert: PriceAlert) => void;
};

export const usePriceAlerts = create<State>()(
  persist(
    (set) => ({
      alerts: [],
      add: (a) =>
        set((s) => {
          const now = new Date().toISOString();
          const alert: PriceAlert = {
            ...a,
            id: Crypto.randomUUID(),
            createdAt: now,
            lastCheckedAt: a.lastPrice === null ? null : now,
            triggeredAt: null,
          };
          return { alerts: [alert, ...s.alerts.filter((x) => !sameTrip(x, a))] };
        }),
      remove: (id) => set((s) => ({ alerts: s.alerts.filter((a) => a.id !== id) })),
      update: (alert) => set((s) => ({ alerts: s.alerts.map((a) => (a.id === alert.id ? alert : a)) })),
    }),
    { name: 'voyago-price-alerts', storage: createJSONStorage(() => AsyncStorage) },
  ),
);

/** A sensible starting target: 10% under today's cheapest fare, rounded down to 100 tk. */
export function suggestTarget(lowest: Poisha): Poisha {
  return Math.floor((lowest * 0.9) / 10000) * 10000;
}
