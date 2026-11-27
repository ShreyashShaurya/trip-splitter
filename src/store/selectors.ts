import { createSelector } from '@reduxjs/toolkit';
import { computeBalances } from '../lib/balances';
import { sortNewestFirst } from '../lib/expenses';
import type { RootState } from './store';

export const selectMembers = (state: RootState) => state.members;
export const selectExpenses = (state: RootState) => state.expenses;

/*
 * Balances and the sorted list are derived data, never stored: they are
 * recalculated from members + expenses, so they can never go out of sync.
 * createSelector memoises them, so they only recompute when the inputs change.
 */
export const selectBalances = createSelector([selectMembers, selectExpenses], computeBalances);

export const selectExpensesNewestFirst = createSelector([selectExpenses], sortNewestFirst);

/** member id -> name, for showing "Paid by". */
export const selectMemberNames = createSelector(
  [selectMembers],
  (members) => new Map(members.map((member) => [member.id, member.name])),
);
