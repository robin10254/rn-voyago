import { keepPreviousData, useInfiniteQuery, useQuery } from '@tanstack/react-query';

import { api } from '@/services/api';
import { queryKeys } from '@/services/queryKeys';
import type { Page } from '@/services/types';

import type { Airport, Flight, FlightSearchParams, SeatMap } from './types';

export const flightsApi = {
  searchAirports: (q: string, signal?: AbortSignal) =>
    api.get<Airport[]>('/airports', { params: { q }, signal }).then((r) => r.data),
  search: (p: FlightSearchParams, page: number, signal?: AbortSignal) =>
    api
      .get<Page<Flight>>('/flights', {
        params: {
          from: p.from,
          to: p.to,
          date: p.date,
          sort: p.sort,
          airlines: p.airlines.join(',') || undefined,
          maxStops: p.maxStops ?? undefined,
          page,
        },
        signal,
      })
      .then((r) => r.data),
  get: (id: string) => api.get<Flight>(`/flights/${encodeURIComponent(id)}`).then((r) => r.data),
  seats: (id: string) => api.get<SeatMap>(`/flights/${encodeURIComponent(id)}/seats`).then((r) => r.data),
};

/** `q` should already be debounced by the caller. */
export function useAirportSearch(q: string) {
  return useQuery({
    queryKey: queryKeys.airports(q),
    // React Query passes an AbortSignal: a newer search cancels the old request.
    queryFn: ({ signal }) => flightsApi.searchAirports(q, signal),
    staleTime: 60 * 60 * 1000,
    placeholderData: keepPreviousData,
  });
}

/** Paginated search: filters + sort are part of the key, so changing them refetches. */
export function useFlightSearch(params: FlightSearchParams) {
  return useInfiniteQuery({
    queryKey: queryKeys.flights(params),
    queryFn: ({ pageParam, signal }) => flightsApi.search(params, pageParam, signal),
    initialPageParam: 1,
    getNextPageParam: (last) => last.nextPage ?? undefined,
  });
}

export function useFlight(id: string) {
  return useQuery({ queryKey: queryKeys.flight(id), queryFn: () => flightsApi.get(id), enabled: !!id });
}

/** Seats sell out fast: always ask the server again (no cache time) when the screen opens. */
export function useSeatMap(flightId: string) {
  return useQuery({ queryKey: queryKeys.seats(flightId), queryFn: () => flightsApi.seats(flightId), enabled: !!flightId, staleTime: 0 });
}
