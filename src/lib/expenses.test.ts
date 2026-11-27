import { describe, expect, it } from 'vitest';
import { sampleExpenses } from '../data/sampleData';
import { filterByCategory, sortNewestFirst, totalAmount } from './expenses';

describe('expense list helpers', () => {
  it('sorts newest date first, later-added first on the same date', () => {
    expect(sortNewestFirst(sampleExpenses).map((e) => e.id)).toEqual([
      'e6',
      'e5',
      'e4',
      'e3',
      'e2',
      'e1',
    ]);
  });

  it('filters by category and totals what is shown', () => {
    const food = filterByCategory(sampleExpenses, 'Food');
    expect(food.map((e) => e.id)).toEqual(['e2', 'e5']);
    expect(totalAmount(food)).toBe(425000);
    expect(filterByCategory(sampleExpenses, 'All')).toHaveLength(6);
    expect(filterByCategory(sampleExpenses, 'Other')).toEqual([]);
  });
});
