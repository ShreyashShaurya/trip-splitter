import { describe, expect, it } from 'vitest';
import { sampleExpenses, sampleMembers } from '../data/sampleData';
import type { Expense, Member } from '../types';
import { computeBalances, describeBalance } from './balances';

const members: Member[] = [
  { id: 'm1', name: 'A' },
  { id: 'm2', name: 'B' },
  { id: 'm3', name: 'C' },
];

function expense(overrides: Partial<Expense>): Expense {
  return {
    id: 'x',
    description: 'Test',
    amount: 10000,
    paidBy: 'm1',
    date: '2026-03-12',
    category: 'Food',
    split: { type: 'equal', memberIds: ['m1', 'm2', 'm3'] },
    ...overrides,
  };
}

describe('computeBalances', () => {
  it('is zero for everyone with no expenses', () => {
    expect(computeBalances(members, []).map((b) => b.amount)).toEqual([0, 0, 0]);
  });

  it('₹100 paid by A, split equally between 3', () => {
    // A paid 10000 and owes 3334 (gets the extra paisa) → gets back 6666.
    expect(computeBalances(members, [expense({})])).toEqual([
      { memberId: 'm1', amount: 6666 },
      { memberId: 'm2', amount: -3333 },
      { memberId: 'm3', amount: -3333 },
    ]);
  });

  it('lets the payer stay out of the split', () => {
    const groceries = expense({ split: { type: 'equal', memberIds: ['m2', 'm3'] } });
    expect(computeBalances(members, [groceries]).map((b) => b.amount)).toEqual([
      10000, -5000, -5000,
    ]);
  });

  it('works out the sample trip exactly, and the balances add up to 0', () => {
    const balances = computeBalances(sampleMembers, sampleExpenses);
    expect(balances).toEqual([
      { memberId: 'm1', amount: 1855420 }, // Aarav gets back ₹18,554.20
      { memberId: 'm2', amount: -369578 }, // Diya owes ₹3,695.78
      { memberId: 'm3', amount: 55408 }, // Kabir gets back ₹554.08
      { memberId: 'm4', amount: -811250 }, // Meera owes ₹8,112.50
      { memberId: 'm5', amount: -730000 }, // Rohan owes ₹7,300.00
    ]);
    expect(balances.reduce((total, b) => total + b.amount, 0)).toBe(0);
  });
});

describe('describeBalance', () => {
  it('words positive, negative and zero balances', () => {
    expect(describeBalance(1855420)).toBe('gets back ₹18,554.20');
    expect(describeBalance(-10000000)).toBe('owes ₹1,00,000.00');
    expect(describeBalance(0)).toBe('settled up');
  });
});
