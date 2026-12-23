import { formatMoney, parseAmountToPoisha, percentOf } from '@/utils/money';

describe('money (integer poisha, never decimals)', () => {
  it('parses typed text to poisha without floating point', () => {
    expect(parseAmountToPoisha('150.50')).toBe(15050);
    expect(parseAmountToPoisha('150.5')).toBe(15050);
    expect(parseAmountToPoisha('1,500')).toBe(150000);
    expect(parseAmountToPoisha('0.1')).toBe(10);
  });

  it('rejects bad input', () => {
    expect(parseAmountToPoisha('')).toBeNull();
    expect(parseAmountToPoisha('abc')).toBeNull();
    expect(parseAmountToPoisha('1.234')).toBeNull(); // 3 decimals
    expect(parseAmountToPoisha('-5')).toBeNull();
  });

  it('avoids the 0.1 + 0.2 bug', () => {
    const a = parseAmountToPoisha('0.1')!;
    const b = parseAmountToPoisha('0.2')!;
    expect(a + b).toBe(parseAmountToPoisha('0.3'));
  });

  it('percentOf stays an integer', () => {
    expect(percentOf(10001, 15)).toBe(1500);
    expect(Number.isInteger(percentOf(999, 15))).toBe(true);
  });

  it('formats for display', () => {
    expect(formatMoney(15050)).toMatch(/150\.5/);
  });
});
