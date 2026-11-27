import type { Paise, Share, Split } from '../types';
import { percentToHundredths } from './money';

/**
 * Splits `total` paise in proportion to integer `weights` without losing or
 * inventing a paisa.
 *
 * Rule for the extra paise (used for both equal and percentage splits):
 *  1. Everyone first gets the rounded-down share: floor(total * weight / sumOfWeights).
 *  2. The paise left over (always fewer than the number of people) are handed
 *     out one each, to the people whose exact share had the largest fractional
 *     part ("largest remainder").
 *  3. Ties go to whoever comes first in the trip's member list.
 *
 * So ₹100 between 3 people is ₹33.34 + ₹33.33 + ₹33.33, with the extra paisa
 * going to the first of the three in the member list.
 *
 * All maths is on integers. The largest product is ₹10,00,000 (10^8 paise)
 * times 10,000 (100.00% in hundredths) = 10^12, far below
 * Number.MAX_SAFE_INTEGER (~9 * 10^15), so it is exact.
 */
export function allocate(total: Paise, weights: readonly number[]): Paise[] {
  const weightSum = weights.reduce((sum, weight) => sum + weight, 0);
  if (weightSum <= 0) {
    throw new Error('Cannot split an amount with no positive weights');
  }

  const shares = weights.map((weight) => Math.floor((total * weight) / weightSum));
  // How close each person was to the next paisa, scaled up to stay an integer.
  const remainders = weights.map((weight) => (total * weight) % weightSum);

  let leftover = total - shares.reduce((sum, share) => sum + share, 0);

  // Indexes ordered by largest remainder; `sort` is stable, so ties keep list order.
  const order = weights
    .map((_, index) => index)
    .sort((a, b) => (remainders[b] ?? 0) - (remainders[a] ?? 0));

  for (const index of order) {
    if (leftover === 0) break;
    shares[index] = (shares[index] ?? 0) + 1;
    leftover -= 1;
  }
  return shares;
}

/** Sorts member ids into trip-member order, so remainder ties are decided the same way everywhere. */
function inMemberOrder(ids: readonly string[], memberOrder: readonly string[]): string[] {
  const rank = (id: string): number => {
    const index = memberOrder.indexOf(id);
    return index === -1 ? memberOrder.length : index;
  };
  return [...ids].sort((a, b) => rank(a) - rank(b));
}

/**
 * Works out how many paise each person in the split owes for one expense.
 * The returned shares always add up to exactly `amount`.
 */
export function computeShares(
  amount: Paise,
  split: Split,
  memberOrder: readonly string[],
): Share[] {
  switch (split.type) {
    case 'equal': {
      const ids = inMemberOrder(split.memberIds, memberOrder);
      const amounts = allocate(amount, ids.map(() => 1));
      return ids.map((memberId, i) => ({ memberId, amount: amounts[i] ?? 0 }));
    }
    case 'exact': {
      const ids = inMemberOrder(Object.keys(split.shares), memberOrder);
      return ids.map((memberId) => ({ memberId, amount: split.shares[memberId] ?? 0 }));
    }
    case 'percent': {
      const ids = inMemberOrder(Object.keys(split.shares), memberOrder);
      const weights = ids.map((id) => percentToHundredths(split.shares[id] ?? 0));
      const amounts = allocate(amount, weights);
      return ids.map((memberId, i) => ({ memberId, amount: amounts[i] ?? 0 }));
    }
  }
}

/** Number of people an expense is split between. */
export function participantCount(split: Split): number {
  return split.type === 'equal' ? split.memberIds.length : Object.keys(split.shares).length;
}

const SPLIT_TYPE_LABELS: Record<Split['type'], string> = {
  equal: 'Equally',
  exact: 'Exact amounts',
  percent: 'Percentages',
};

/** e.g. "Equally, 4 people" or "Percentages, 1 person". */
export function describeSplit(split: Split): string {
  const count = participantCount(split);
  return `${SPLIT_TYPE_LABELS[split.type]}, ${count} ${count === 1 ? 'person' : 'people'}`;
}
