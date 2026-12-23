/**
 * Money rules (see README "Money and payments"):
 * - Amounts are ALWAYS integers in the smallest unit (poisha). 150.50 tk = 15050.
 * - Never do money math with decimals in JS (0.1 + 0.2 !== 0.3).
 * - The server computes prices; the app only formats and sends requests.
 */

/** Branded type so a plain number can't be passed where poisha is expected by accident. */
export type Poisha = number & { readonly __brand?: 'poisha' };

const formatter = new Intl.NumberFormat('en-BD', {
  style: 'currency',
  currency: 'BDT',
  minimumFractionDigits: 0,
  maximumFractionDigits: 2,
});

/** 15050 -> "BDT 150.50" (exact symbol depends on the device's Intl data). */
export function formatMoney(amount: Poisha): string {
  // Division happens only for DISPLAY, never for calculation.
  return formatter.format(amount / 100);
}

/**
 * Parse user-typed text to poisha WITHOUT floating point.
 * "1,500" -> 150000, "150.5" -> 15050, "150.50" -> 15050.
 * Returns null for invalid input or more than 2 decimal places.
 */
export function parseAmountToPoisha(input: string): Poisha | null {
  const cleaned = input.replace(/[,\s]/g, '').replace(/^৳|^tk/i, '');
  if (!/^\d+(\.\d{0,2})?$/.test(cleaned)) return null;
  const [whole, fraction = ''] = cleaned.split('.');
  const poisha = parseInt(whole, 10) * 100 + parseInt(fraction.padEnd(2, '0'), 10);
  return Number.isSafeInteger(poisha) ? poisha : null;
}

/** Integer-only percentage, rounded half up: percentOf(10001, 15) -> 1500. */
export function percentOf(amount: Poisha, percent: number): Poisha {
  return Math.round((amount * percent) / 100);
}
