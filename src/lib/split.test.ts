import { describe, expect, it } from 'vitest';
import { allocate, computeShares, describeSplit } from './split';

const ORDER = ['m1', 'm2', 'm3', 'm4', 'm5'];
const sum = (values: number[]) => values.reduce((a, b) => a + b, 0);

describe('allocate', () => {
  it('splits ₹100 equally between 3 as ₹33.34 + ₹33.33 + ₹33.33', () => {
    expect(allocate(10000, [1, 1, 1])).toEqual([3334, 3333, 3333]);
  });

  it('gives leftover paise to the earliest people when remainders tie', () => {
    // ₹1.00 between 6 → 16 each, 4 paise left over → first four get 17.
    expect(allocate(100, [1, 1, 1, 1, 1, 1])).toEqual([17, 17, 17, 17, 16, 16]);
  });

  it('gives leftover paise to the largest remainder first', () => {
    // 10 paise at 15% / 85%: exact shares 1.5 and 8.5 → tie → first person.
    expect(allocate(10, [1500, 8500])).toEqual([2, 8]);
    // 10 paise at 14% / 86%: exact 1.4 and 8.6 → second has the larger remainder.
    expect(allocate(10, [1400, 8600])).toEqual([1, 9]);
  });

  it('never loses or invents a paisa', () => {
    for (const total of [1, 7, 99, 10000, 149999, 100000000]) {
      for (const weights of [[1], [1, 1, 1], [3333, 3333, 3334], [1, 2, 3, 4, 5, 6, 7]]) {
        expect(sum(allocate(total, weights))).toBe(total);
      }
    }
  });

  it('throws when nobody has a positive weight', () => {
    expect(() => allocate(100, [0, 0])).toThrow();
  });
});

describe('computeShares', () => {
  it('splits equally in trip-member order, whatever order the ids are stored in', () => {
    const shares = computeShares(10000, { type: 'equal', memberIds: ['m3', 'm1', 'm2'] }, ORDER);
    expect(shares).toEqual([
      { memberId: 'm1', amount: 3334 },
      { memberId: 'm2', amount: 3333 },
      { memberId: 'm3', amount: 3333 },
    ]);
  });

  it('uses exact amounts as given', () => {
    const shares = computeShares(75000, { type: 'exact', shares: { m2: 25000, m1: 50000 } }, ORDER);
    expect(shares).toEqual([
      { memberId: 'm1', amount: 50000 },
      { memberId: 'm2', amount: 25000 },
    ]);
  });

  it('splits by percentage without losing paise (sample "Airport cab")', () => {
    const shares = computeShares(
      149999,
      { type: 'percent', shares: { m1: 33.33, m2: 33.33, m3: 33.34 } },
      ORDER,
    );
    // Exact shares: 49994.67, 49994.67, 50009.67 → floors leave 2 paise for m1 and m2.
    expect(shares).toEqual([
      { memberId: 'm1', amount: 49995 },
      { memberId: 'm2', amount: 49995 },
      { memberId: 'm3', amount: 50009 },
    ]);
    expect(sum(shares.map((share) => share.amount))).toBe(149999);
  });
});

describe('describeSplit', () => {
  it('describes each split type with a people count', () => {
    expect(describeSplit({ type: 'equal', memberIds: ['m1', 'm2', 'm3', 'm4'] })).toBe(
      'Equally, 4 people',
    );
    expect(describeSplit({ type: 'exact', shares: { m1: 100 } })).toBe('Exact amounts, 1 person');
    expect(describeSplit({ type: 'percent', shares: { m1: 50, m2: 50 } })).toBe(
      'Percentages, 2 people',
    );
  });
});
