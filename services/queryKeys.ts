/**
 * Query key factory: every key in one place, so invalidation can't typo.
 * Keys are arrays; invalidating a prefix (['wallet']) also invalidates
 * everything under it (['wallet', 'transactions']).
 */
import type { FlightSearchParams } from '@/features/flights/types';

export const queryKeys = {
  me: ['me'] as const,
  airports: (q: string) => ['airports', q] as const,
  flights: (params: FlightSearchParams) => ['flights', params] as const,
  flight: (id: string) => ['flight', id] as const,
  seats: (flightId: string) => ['flight', flightId, 'seats'] as const,
  hotels: (city: string) => ['hotels', city] as const,
  hotel: (id: string) => ['hotel', id] as const,
  packages: ['packages'] as const,
  package: (id: string) => ['package', id] as const,
  bookings: ['bookings'] as const,
  booking: (id: string) => ['bookings', id] as const,
  payment: (id: string) => ['payment', id] as const,
  wallet: ['wallet'] as const,
  transactions: ['wallet', 'transactions'] as const,
  transaction: (id: string) => ['wallet', 'transactions', id] as const,
  recipient: (phone: string) => ['recipient', phone] as const,
};
