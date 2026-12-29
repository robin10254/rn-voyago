import { seatFeeOf, sortSeats, toggleSeat } from '@/features/flights/seats';

describe('seat picking', () => {
  it('adds, removes and swaps the oldest pick when full', () => {
    let s = toggleSeat([], '3A', 2);
    s = toggleSeat(s, '3B', 2);
    expect(s).toEqual(['3A', '3B']);
    expect(toggleSeat(s, '3A', 2)).toEqual(['3B']); // unpick
    expect(toggleSeat(s, '7C', 2)).toEqual(['3B', '7C']); // full: oldest goes
  });

  it('charges only front-row seats', () => {
    expect(seatFeeOf({ frontRows: 3, frontFee: 50000 }, ['1A', '3D', '4A', '12C'])).toBe(100000);
  });

  it('sorts seats in cabin order', () => {
    expect(sortSeats(['12C', '3B', '3A', '10A'])).toEqual(['3A', '3B', '10A', '12C']);
  });
});
