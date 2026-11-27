import { describe, expect, it } from 'vitest';
import type { Member } from '../types';
import { initialFormValues, validateExpenseForm } from './validation';
import type { ExpenseFormValues } from './validation';

const TODAY = '2026-03-20';
const members: Member[] = [
  { id: 'm1', name: 'Aarav' },
  { id: 'm2', name: 'Diya' },
  { id: 'm3', name: 'Kabir' },
];

function form(overrides: Partial<ExpenseFormValues>): ExpenseFormValues {
  return {
    ...initialFormValues(members, TODAY),
    description: 'Dinner',
    amount: '100',
    paidBy: 'm1',
    category: 'Food',
    ...overrides,
  };
}

function errorsFor(overrides: Partial<ExpenseFormValues>) {
  const result = validateExpenseForm(form(overrides), members, TODAY);
  return result.ok ? {} : result.errors;
}

describe('validateExpenseForm', () => {
  it('builds an expense in paise from valid input', () => {
    const result = validateExpenseForm(
      form({ description: '  Dinner  ', amount: '1,250.50', equalMemberIds: ['m2', 'm1'] }),
      members,
      TODAY,
    );
    expect(result).toEqual({
      ok: true,
      expense: {
        description: 'Dinner',
        amount: 125050,
        paidBy: 'm1',
        date: TODAY,
        category: 'Food',
        split: { type: 'equal', memberIds: ['m1', 'm2'] },
      },
    });
  });

  it('reports every broken field at once', () => {
    const errors = errorsFor({
      description: '',
      amount: '',
      paidBy: '',
      date: '',
      category: '',
      equalMemberIds: [],
    });
    expect(errors).toEqual({
      description: 'Description is required',
      amount: 'Amount is required',
      paidBy: 'Choose who paid',
      date: 'Date is required',
      category: 'Choose a category',
      split: 'Select at least one member',
    });
  });

  it('limits the description to 60 characters', () => {
    expect(errorsFor({ description: 'x'.repeat(60) }).description).toBeUndefined();
    expect(errorsFor({ description: 'x'.repeat(61) }).description).toMatch(/at most 60/);
  });

  it.each([
    ['-5', 'Amount must be more than ₹0'],
    ['0', 'Amount must be more than ₹0'],
    ['10.555', 'Amount can have at most 2 decimals'],
    ['1000000.01', 'Amount can be at most ₹10,00,000.00'],
    ['ten', 'Enter a number, for example 1250.50'],
  ])('rejects amount %j', (amount, message) => {
    expect(errorsFor({ amount }).amount).toBe(message);
  });

  it('accepts the maximum amount of ₹10,00,000', () => {
    expect(errorsFor({ amount: '1000000' }).amount).toBeUndefined();
  });

  it('rejects a future date but accepts today', () => {
    expect(errorsFor({ date: '2026-03-21' }).date).toBe('Date cannot be in the future');
    expect(errorsFor({ date: TODAY }).date).toBeUndefined();
  });

  describe('exact amounts', () => {
    it('shows how much is left to assign', () => {
      const errors = errorsFor({ splitType: 'exact', exactShares: { m1: '50', m2: '37.50' } });
      expect(errors.split).toBe('₹12.50 left to assign');
    });

    it('shows how much is over', () => {
      const errors = errorsFor({ splitType: 'exact', exactShares: { m1: '60', m2: '50' } });
      expect(errors.split).toBe('₹10.00 over the total');
    });

    it('rejects a negative share next to that member', () => {
      const errors = errorsFor({ splitType: 'exact', exactShares: { m1: '-10', m2: '110' } });
      expect(errors.shares).toEqual({ m1: 'Must be ₹0 or more' });
    });

    it('saves only members with a non-zero share', () => {
      const result = validateExpenseForm(
        form({ splitType: 'exact', exactShares: { m1: '60', m2: '40', m3: '0' } }),
        members,
        TODAY,
      );
      expect(result.ok && result.expense.split).toEqual({
        type: 'exact',
        shares: { m1: 6000, m2: 4000 },
      });
    });
  });

  describe('percentages', () => {
    it('must add up to exactly 100', () => {
      expect(errorsFor({ splitType: 'percent', percentShares: { m1: '50', m2: '37.5' } }).split).toBe(
        '12.5% left to assign',
      );
      expect(errorsFor({ splitType: 'percent', percentShares: { m1: '60', m2: '50' } }).split).toBe(
        '10% over 100%',
      );
    });

    it('rejects values over 100 or with more than 2 decimals', () => {
      const errors = errorsFor({
        splitType: 'percent',
        percentShares: { m1: '101', m2: '33.333' },
      });
      expect(errors.shares).toEqual({
        m1: 'Must be between 0 and 100',
        m2: 'At most 2 decimals',
      });
    });

    it('stores percentages like 33.33 exactly', () => {
      const result = validateExpenseForm(
        form({ splitType: 'percent', percentShares: { m1: '33.33', m2: '33.33', m3: '33.34' } }),
        members,
        TODAY,
      );
      expect(result.ok && result.expense.split).toEqual({
        type: 'percent',
        shares: { m1: 33.33, m2: 33.33, m3: 33.34 },
      });
    });
  });
});
