import type { Poisha } from '@/utils/money';

export type Airport = {
  code: string;
  city: string;
  name: string;
  country: string;
  /** IANA time zone, used to show local departure/arrival times. */
  tz: string;
};

export type CabinClass = 'economy' | 'premium' | 'business';
export type FlightSort = 'price' | 'departure' | 'duration';

export type Flight = {
  id: string;
  airline: string;
  airlineCode: string;
  flightNumber: string;
  from: Airport;
  to: Airport;
  /** ISO 8601 in UTC. Format with the airport's tz. */
  departAt: string;
  arriveAt: string;
  durationMin: number;
  stops: number;
  price: Poisha;
  originalPrice: Poisha;
  baggageKg: number;
  refundable: boolean;
  cabin: CabinClass;
  seatsLeft: number;
  airlinePhone: string;
  airlineWebsite: string;
};

/**
 * Cabin seat map for one flight. Seat ids look like "12C" (row + column letter).
 * `columns` has `null` where the aisle is, e.g. ['A', 'B', null, 'C', 'D'].
 */
export type SeatMap = {
  flightId: string;
  columns: (string | null)[];
  rows: number;
  /** Seats nobody can pick (already sold). */
  taken: string[];
  /** Rows 1..frontRows have extra legroom and cost `frontFee` per seat. */
  frontRows: number;
  frontFee: Poisha;
};

/** Search + filters. All of it goes into the query key. */
export type FlightSearchParams = {
  from: string;
  to: string;
  /** YYYY-MM-DD */
  date: string;
  passengers: number;
  cabin: CabinClass;
  sort: FlightSort;
  airlines: string[];
  maxStops: number | null;
};
