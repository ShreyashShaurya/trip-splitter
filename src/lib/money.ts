import type { Paise } from '../types';

/** ₹10,00,000 in paise: the largest allowed expense. */
export const MAX_AMOUNT: Paise = 10_00_000 * 100;

/** 100% in hundredths of a percent. */
export const FULL_PERCENT = 100_00;

export type HundredthsResult =
  | { ok: true; value: number }
  | { ok: false; reason: 'empty' | 'invalid' | 'negative' | 'tooManyDecimals' };

const DECIMAL_PATTERN = /^(-?)(\d*)(?:\.(\d*))?$/;

/**
 * Parses user-typed decimal text into an integer count of hundredths, using
 * string handling only (no floating point), so "0.1" is exactly 10.
 *
 * - Rupees -> paise: "1,250.50" -> 125050
 * - Percent -> hundredths of a percent: "33.33" -> 3333
 *
 * Commas and surrounding spaces are ignored. At most 2 decimals are allowed.
 */
export function parseHundredths(input: string): HundredthsResult {
  const text = input.trim().replace(/,/g, '');
  if (text === '') return { ok: false, reason: 'empty' };

  const match = DECIMAL_PATTERN.exec(text);
  if (match === null) return { ok: false, reason: 'invalid' };

  const sign = match[1] ?? '';
  const whole = match[2] ?? '';
  const fraction = match[3] ?? '';
  if (whole === '' && fraction === '') return { ok: false, reason: 'invalid' };
  if (sign === '-') return { ok: false, reason: 'negative' };
  if (fraction.length > 2) return { ok: false, reason: 'tooManyDecimals' };

  const value = Number(whole || '0') * 100 + Number(fraction.padEnd(2, '0'));
  return { ok: true, value };
}

const inrFormatter = new Intl.NumberFormat('en-IN', {
  style: 'currency',
  currency: 'INR',
  minimumFractionDigits: 2,
  maximumFractionDigits: 2,
});

/** 10000000 -> "₹1,00,000.00" (Indian digit grouping). */
export function formatRupees(paise: Paise): string {
  return inrFormatter.format(paise / 100);
}

/** 1250 -> "12.5" (hundredths of a percent to a readable percent). */
export function formatPercent(hundredths: number): string {
  return String(hundredths / 100);
}

/** 33.33 -> 3333. Stored percentages have at most 2 decimals, so rounding only removes float noise. */
export function percentToHundredths(percent: number): number {
  return Math.round(percent * 100);
}
