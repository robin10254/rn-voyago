import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';

import { api, withIdempotency } from '@/services/api';
import { queryKeys } from '@/services/queryKeys';
import { dayjs } from '@/utils/date';

import type {
  Booking,
  CreateBookingRequest,
  CreateBookingResponse,
  CreateQuoteRequest,
  Quote,
} from './types';

export const bookingsApi = {
  quote: (body: CreateQuoteRequest) => api.post<Quote>('/quotes', body).then((r) => r.data),
  create: (body: CreateBookingRequest, idempotencyKey: string) =>
    api.post<CreateBookingResponse>('/bookings', body, withIdempotency(idempotencyKey)).then((r) => r.data),
  list: () => api.get<Booking[]>('/bookings').then((r) => r.data),
  get: (id: string) => api.get<Booking>(`/bookings/${id}`).then((r) => r.data),
  cancel: (id: string, idempotencyKey: string) =>
    api.post<Booking>(`/bookings/${id}/cancel`, {}, withIdempotency(idempotencyKey)).then((r) => r.data),
};

/** Ask the server for the price. The app shows it; it never computes it. */
export function useQuote(body: CreateQuoteRequest | null) {
  return useQuery({
    queryKey: ['quote', body],
    queryFn: () => bookingsApi.quote(body!),
    enabled: !!body,
    staleTime: 5 * 60 * 1000,
    gcTime: 0,
  });
}

export function useBookings() {
  return useQuery({ queryKey: queryKeys.bookings, queryFn: bookingsApi.list });
}

/** Seeds from the list cache so the ticket opens instantly (and offline). */
export function useBooking(id: string) {
  const qc = useQueryClient();
  return useQuery({
    queryKey: queryKeys.booking(id),
    queryFn: () => bookingsApi.get(id),
    initialData: () => qc.getQueryData<Booking[]>(queryKeys.bookings)?.find((b) => b.id === id),
    initialDataUpdatedAt: () => qc.getQueryState(queryKeys.bookings)?.dataUpdatedAt,
  });
}

export function useUpcomingCount() {
  const { data } = useBookings();
  return data?.filter((b) => b.status === 'confirmed' && dayjs(b.startAt).isAfter(dayjs())).length ?? 0;
}

export function useCreateBooking() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: ({ body, idempotencyKey }: { body: CreateBookingRequest; idempotencyKey: string }) =>
      bookingsApi.create(body, idempotencyKey),
    onSuccess: () => {
      // The booking list AND the wallet balance changed on the server.
      void qc.invalidateQueries({ queryKey: queryKeys.bookings });
      void qc.invalidateQueries({ queryKey: queryKeys.wallet });
    },
  });
}

/**
 * Cancel with an optimistic update: the card shows "cancelled" immediately,
 * and rolls back if the server says no.
 */
export function useCancelBooking() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: ({ id, idempotencyKey }: { id: string; idempotencyKey: string }) =>
      bookingsApi.cancel(id, idempotencyKey),
    onMutate: async ({ id }) => {
      await qc.cancelQueries({ queryKey: queryKeys.bookings });
      const previous = qc.getQueryData<Booking[]>(queryKeys.bookings);
      qc.setQueryData<Booking[]>(queryKeys.bookings, (old) =>
        old?.map((b) => (b.id === id ? { ...b, status: 'cancelled' } : b)),
      );
      return { previous };
    },
    onError: (_e, _v, ctx) => {
      if (ctx?.previous) qc.setQueryData(queryKeys.bookings, ctx.previous);
    },
    onSettled: () => {
      void qc.invalidateQueries({ queryKey: queryKeys.bookings });
      void qc.invalidateQueries({ queryKey: queryKeys.wallet }); // refund
    },
  });
}
