import { describe, expect, it } from 'vitest';
import { sampleExpenses } from '../data/sampleData';
import type { Expense } from '../types';
import { loadExpenses, parseExpenses, saveExpenses, STORAGE_KEY } from './storage';

const MEMBER_IDS = ['m1', 'm2', 'm3', 'm4', 'm5'];

const valid: Expense = {
  id: 'a',
  description: 'Snacks',
  amount: 5000,
  paidBy: 'm2',
  date: '2026-03-16',
  category: 'Food',
  split: { type: 'equal', memberIds: ['m1', 'm2'] },
};

describe('loadExpenses', () => {
  it('starts from the sample data when nothing is saved', () => {
    expect(loadExpenses(localStorage, MEMBER_IDS, sampleExpenses)).toBe(sampleExpenses);
  });

  it('reads back what was saved', () => {
    saveExpenses(localStorage, [valid]);
    expect(loadExpenses(localStorage, MEMBER_IDS, sampleExpenses)).toEqual([valid]);
  });

  it('falls back to the sample data when the saved JSON is broken', () => {
    localStorage.setItem(STORAGE_KEY, '{not json');
    expect(loadExpenses(localStorage, MEMBER_IDS, sampleExpenses)).toBe(sampleExpenses);
  });

  it('falls back when the saved data has the wrong shape', () => {
    localStorage.setItem(STORAGE_KEY, JSON.stringify([{ ...valid, amount: '50' }]));
    expect(loadExpenses(localStorage, MEMBER_IDS, sampleExpenses)).toBe(sampleExpenses);
  });
});

describe('parseExpenses', () => {
  it('accepts an empty list (the user deleted everything)', () => {
    expect(parseExpenses([], MEMBER_IDS)).toEqual([]);
  });

  it('rejects expenses that would break the balances', () => {
    const cases: unknown[] = [
      { ...valid, paidBy: 'stranger' },
      { ...valid, amount: 10.5 },
      { ...valid, category: 'Shopping' },
      { ...valid, date: '2026-02-30' },
      { ...valid, split: { type: 'equal', memberIds: [] } },
      { ...valid, split: { type: 'exact', shares: { m1: 1000, m2: 1000 } } }, // ≠ 5000
      { ...valid, split: { type: 'percent', shares: { m1: 50, m2: 40 } } }, // ≠ 100
      { ...valid, split: { type: 'unknown' } },
    ];
    for (const item of cases) {
      expect(parseExpenses([item], MEMBER_IDS)).toBeNull();
    }
  });
});
