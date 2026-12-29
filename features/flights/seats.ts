/**
 * Seat picking rules, as pure functions (no React), so they are easy to test.
 */
import type { SeatMap } from './types';

/**
 * Tap a seat:
 *  - already picked -> unpick it
 *  - room left      -> add it
 *  - full           -> swap out the OLDEST pick (no "you can't" dead end)
 */
export function toggleSeat(selected: string[], seat: string, max: number): string[] {
  if (selected.includes(seat)) return selected.filter((s) => s !== seat);
  if (selected.length < max) return [...selected, seat];
  return [...selected.slice(1), seat];
}

export const seatRow = (seat: string) => Number(/^\d+/.exec(seat)?.[0] ?? 0);

export const isFrontRow = (map: Pick<SeatMap, 'frontRows'>, seat: string) => seatRow(seat) <= map.frontRows;

/** Extra cost of the picked seats (display only: the server prices it again). */
export const seatFeeOf = (map: Pick<SeatMap, 'frontRows' | 'frontFee'>, seats: string[]) =>
  seats.filter((s) => isFrontRow(map, s)).length * map.frontFee;

/** "3A, 12C" in cabin order (row, then column). */
export const sortSeats = (seats: string[]) =>
  [...seats].sort((a, b) => seatRow(a) - seatRow(b) || a.localeCompare(b));
