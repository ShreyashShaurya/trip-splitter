/** All money in the app is an integer number of paise (₹1 = 100 paise). */
export type Paise = number;

export interface Member {
  id: string;
  name: string;
}

export const CATEGORIES = ['Food', 'Travel', 'Stay', 'Activities', 'Other'] as const;
export type Category = (typeof CATEGORIES)[number];

export interface EqualSplit {
  type: 'equal';
  memberIds: string[];
}

export interface ExactSplit {
  type: 'exact';
  /** Paise per member id. */
  shares: Record<string, Paise>;
}

export interface PercentSplit {
  type: 'percent';
  /** Percent per member id, up to 2 decimals, e.g. 33.33. */
  shares: Record<string, number>;
}

/** Discriminated union: `split.type` tells TypeScript which shape it is. */
export type Split = EqualSplit | ExactSplit | PercentSplit;
export type SplitType = Split['type'];

export interface Expense {
  id: string;
  description: string;
  amount: Paise;
  paidBy: string;
  /** YYYY-MM-DD */
  date: string;
  category: Category;
  split: Split;
}

/** An expense before the store has given it an id. */
export type NewExpense = Omit<Expense, 'id'>;

/** One member's slice of one expense. */
export interface Share {
  memberId: string;
  amount: Paise;
}

export function isCategory(value: unknown): value is Category {
  return CATEGORIES.some((category) => category === value);
}
