import type { Category, Expense, Paise } from '../types';

/**
 * Newest date first. Expenses on the same date: the one added later comes
 * first (new expenses are appended to the list, so a higher index is newer).
 */
export function sortNewestFirst(expenses: readonly Expense[]): Expense[] {
  return expenses
    .map((expense, index) => ({ expense, index }))
    .sort((a, b) => {
      if (a.expense.date !== b.expense.date) return a.expense.date < b.expense.date ? 1 : -1;
      return b.index - a.index;
    })
    .map(({ expense }) => expense);
}

export type CategoryFilter = Category | 'All';

export function filterByCategory(
  expenses: readonly Expense[],
  category: CategoryFilter,
): Expense[] {
  return category === 'All'
    ? [...expenses]
    : expenses.filter((expense) => expense.category === category);
}

export function totalAmount(expenses: readonly Expense[]): Paise {
  return expenses.reduce((sum, expense) => sum + expense.amount, 0);
}
