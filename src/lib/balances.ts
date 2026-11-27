import type { Expense, Member, Paise } from '../types';
import { formatRupees } from './money';
import { computeShares } from './split';

export interface Balance {
  memberId: string;
  /** Positive: gets money back. Negative: owes money. */
  amount: Paise;
}

/**
 * A member's balance = what they paid - their share of every expense they are in.
 * Because every expense's shares add up to its amount, the balances of all
 * members always add up to exactly 0.
 */
export function computeBalances(
  members: readonly Member[],
  expenses: readonly Expense[],
): Balance[] {
  const memberOrder = members.map((member) => member.id);
  const totals = new Map<string, Paise>(memberOrder.map((id) => [id, 0]));
  const add = (memberId: string, delta: Paise): void => {
    totals.set(memberId, (totals.get(memberId) ?? 0) + delta);
  };

  for (const expense of expenses) {
    add(expense.paidBy, expense.amount);
    for (const share of computeShares(expense.amount, expense.split, memberOrder)) {
      add(share.memberId, -share.amount);
    }
  }

  return memberOrder.map((memberId) => ({ memberId, amount: totals.get(memberId) ?? 0 }));
}

/** "gets back ₹X", "owes ₹X" or "settled up". */
export function describeBalance(amount: Paise): string {
  if (amount > 0) return `gets back ${formatRupees(amount)}`;
  if (amount < 0) return `owes ${formatRupees(-amount)}`;
  return 'settled up';
}
