import { describe, expect, it } from 'vitest';
import { formatRupees, parseHundredths } from './money';

describe('parseHundredths', () => {
  it.each([
    ['1250.50', 125050],
    ['1,250.5', 125050],
    ['0.1', 10],
    ['.75', 75],
    ['100', 10000],
    ['  42 ', 4200],
    ['10.', 1000],
  ])('reads %j as %i', (input, expected) => {
    expect(parseHundredths(input)).toEqual({ ok: true, value: expected });
  });

  it.each([
    ['', 'empty'],
    ['   ', 'empty'],
    ['abc', 'invalid'],
    ['1.2.3', 'invalid'],
    ['.', 'invalid'],
    ['-5', 'negative'],
    ['1.234', 'tooManyDecimals'],
  ])('rejects %j as %s', (input, reason) => {
    expect(parseHundredths(input)).toEqual({ ok: false, reason });
  });
});

describe('formatRupees', () => {
  it('uses Indian digit grouping and 2 decimals', () => {
    expect(formatRupees(10000000)).toBe('₹1,00,000.00');
    expect(formatRupees(125050)).toBe('₹1,250.50');
    expect(formatRupees(5)).toBe('₹0.05');
    expect(formatRupees(100000000)).toBe('₹10,00,000.00');
  });
});
