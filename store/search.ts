/**
 * Flight search form + filters. Shared by Home (form) and the results screen
 * (filters/sort), so it is a small store. Everything here becomes part of the
 * React Query key, so changing a filter automatically fetches new results.
 */
import AsyncStorage from '@react-native-async-storage/async-storage';
import { create } from 'zustand';
import { createJSONStorage, persist } from 'zustand/middleware';

import type { Airport, CabinClass, FlightSearchParams, FlightSort } from '@/features/flights/types';
import { dayjs } from '@/utils/date';

type AirportLite = Pick<Airport, 'code' | 'city'>;

type SearchState = {
  from: AirportLite;
  to: AirportLite;
  date: string;
  passengers: number;
  cabin: CabinClass;
  sort: FlightSort;
  airlines: string[];
  maxStops: number | null;
  hotelCity: string;
  hotelNights: number;
  setFrom: (a: AirportLite) => void;
  setTo: (a: AirportLite) => void;
  swap: () => void;
  setDate: (d: string) => void;
  setPassengers: (n: number) => void;
  setSort: (s: FlightSort) => void;
  toggleAirline: (code: string) => void;
  setMaxStops: (n: number | null) => void;
  resetFilters: () => void;
  setHotelCity: (c: string) => void;
  setHotelNights: (n: number) => void;
};

export const useSearch = create<SearchState>()(
  persist(
    (set) => ({
      from: { code: 'DAC', city: 'Dhaka' },
      to: { code: 'CXB', city: "Cox's Bazar" },
      date: dayjs().add(7, 'day').format('YYYY-MM-DD'),
      passengers: 1,
      cabin: 'economy',
      sort: 'price',
      airlines: [],
      maxStops: null,
      hotelCity: "Cox's Bazar",
      hotelNights: 2,
      setFrom: (from) => set({ from, airlines: [] }),
      setTo: (to) => set({ to, airlines: [] }),
      swap: () => set((s) => ({ from: s.to, to: s.from })),
      setDate: (date) => set({ date }),
      setPassengers: (passengers) => set({ passengers: Math.min(9, Math.max(1, passengers)) }),
      setSort: (sort) => set({ sort }),
      toggleAirline: (code) =>
        set((s) => ({
          airlines: s.airlines.includes(code) ? s.airlines.filter((c) => c !== code) : [...s.airlines, code],
        })),
      setMaxStops: (maxStops) => set({ maxStops }),
      resetFilters: () => set({ sort: 'price', airlines: [], maxStops: null }),
      setHotelCity: (hotelCity) => set({ hotelCity }),
      setHotelNights: (hotelNights) => set({ hotelNights: Math.min(14, Math.max(1, hotelNights)) }),
    }),
    {
      name: 'voyago-search',
      storage: createJSONStorage(() => AsyncStorage),
      // Don't restore a date that's already in the past
      merge: (persisted, current) => {
        const p = persisted as Partial<SearchState>;
        const date = p.date && dayjs(p.date).isBefore(dayjs(), 'day') ? current.date : p.date;
        return { ...current, ...p, date: date ?? current.date };
      },
    },
  ),
);

/** Selector that builds the API params (and the query key) from the store. */
export function selectFlightParams(s: SearchState): FlightSearchParams {
  return {
    from: s.from.code,
    to: s.to.code,
    date: s.date,
    passengers: s.passengers,
    cabin: s.cabin,
    sort: s.sort,
    airlines: s.airlines,
    maxStops: s.maxStops,
  };
}
