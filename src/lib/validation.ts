import { isCategory } from '../types';
import type { Member, NewExpense, Paise, Split, SplitType } from '../types';
import { isIsoDate } from './date';
import { formatPercent, formatRupees, FULL_PERCENT, MAX_AMOUNT, parseHundredths } from './money';

export const MAX_DESCRIPTION_LENGTH = 60;

/**
 * Everything the form holds, exactly as typed (strings), so the inputs are
 * fully controlled and nothing is lost while the user is mid-edit.
 * Each split type keeps its own inputs, so switching type and back keeps them.
 */
export interface ExpenseFormValues {
  description: string;
  amount: string;
  paidBy: string;
  date: string;
  /** '' until the user picks one. */
  category: string;
  splitType: SplitType;
  equalMemberIds: string[];
  /** Rupee text per member id. Blank means ₹0 (not in the split). */
  exactShares: Record<string, string>;
  /** Percent text per member id. Blank means 0%. */
  percentShares: Record<string, string>;
}

export interface ExpenseFormErrors {
  description?: string;
  amount?: string;
  paidBy?: string;
  date?: string;
  category?: string;
  /** A problem with the split as a whole (nobody selected, totals don't match). */
  split?: string;
  /** A problem with one member's exact amount or percentage, by member id. */
  shares?: Record<string, string>;
}

export type ValidationResult =
  | { ok: true; expense: NewExpense }
  | { ok: false; errors: ExpenseFormErrors };

export function initialFormValues(members: readonly Member[], today: string): ExpenseFormValues {
  return {
    description: '',
    amount: '',
    paidBy: '',
    date: today,
    category: '',
    splitType: 'equal',
    equalMemberIds: members.map((member) => member.id),
    exactShares: {},
    percentShares: {},
  };
}

/** "₹12.50 left to assign" / "₹12.50 over the total", or null when the shares match. */
export function exactTotalMessage(amount: Paise, assigned: Paise): string | null {
  if (assigned < amount) return `${formatRupees(amount - assigned)} left to assign`;
  if (assigned > amount) return `${formatRupees(assigned - amount)} over the total`;
  return null;
}

/** "12.5% left to assign" / "12.5% over 100%", or null when the total is exactly 100%. */
export function percentTotalMessage(assignedHundredths: number): string | null {
  if (assignedHundredths < FULL_PERCENT) {
    return `${formatPercent(FULL_PERCENT - assignedHundredths)}% left to assign`;
  }
  if (assignedHundredths > FULL_PERCENT) {
    return `${formatPercent(assignedHundredths - FULL_PERCENT)}% over 100%`;
  }
  return null;
}

function validateAmount(text: string): { amount: Paise } | { error: string } {
  const parsed = parseHundredths(text);
  if (!parsed.ok) {
    switch (parsed.reason) {
      case 'empty':
        return { error: 'Amount is required' };
      case 'invalid':
        return { error: 'Enter a number, for example 1250.50' };
      case 'negative':
        return { error: 'Amount must be more than ₹0' };
      case 'tooManyDecimals':
        return { error: 'Amount can have at most 2 decimals' };
    }
  }
  if (parsed.value === 0) return { error: 'Amount must be more than ₹0' };
  if (parsed.value > MAX_AMOUNT) return { error: `Amount can be at most ${formatRupees(MAX_AMOUNT)}` };
  return { amount: parsed.value };
}

/** Parses one member's exact-amount or percent box. Blank counts as 0. */
function parseShareInput(
  text: string,
  max: number,
  messages: { invalid: string; outOfRange: string },
): { value: number } | { error: string } {
  const parsed = parseHundredths(text);
  if (!parsed.ok) {
    switch (parsed.reason) {
      case 'empty':
        return { value: 0 };
      case 'invalid':
        return { error: messages.invalid };
      case 'negative':
        return { error: messages.outOfRange };
      case 'tooManyDecimals':
        return { error: 'At most 2 decimals' };
    }
  }
  if (parsed.value > max) return { error: messages.outOfRange };
  return { value: parsed.value };
}

/**
 * Builds the split from the form, or returns the errors for it.
 * `amount` is null when the amount field itself is invalid; per-member checks
 * still run, but the "left to assign" total check needs a valid amount.
 */
function validateSplit(
  values: ExpenseFormValues,
  members: readonly Member[],
  amount: Paise | null,
): { split: Split } | { splitError?: string; shareErrors?: Record<string, string> } {
  if (values.splitType === 'equal') {
    // Keep trip-member order and ignore ids that aren't members.
    const memberIds = members
      .map((member) => member.id)
      .filter((id) => values.equalMemberIds.includes(id));
    if (memberIds.length === 0) return { splitError: 'Select at least one member' };
    return { split: { type: 'equal', memberIds } };
  }

  const isExact = values.splitType === 'exact';
  const inputs = isExact ? values.exactShares : values.percentShares;
  const shareErrors: Record<string, string> = {};
  const parsedShares: { memberId: string; value: number }[] = [];

  for (const member of members) {
    const result = isExact
      ? parseShareInput(inputs[member.id] ?? '', MAX_AMOUNT, {
          invalid: 'Enter an amount in ₹',
          outOfRange: 'Must be ₹0 or more',
        })
      : parseShareInput(inputs[member.id] ?? '', FULL_PERCENT, {
          invalid: 'Enter a percentage',
          outOfRange: 'Must be between 0 and 100',
        });
    if ('error' in result) shareErrors[member.id] = result.error;
    else if (result.value > 0) parsedShares.push({ memberId: member.id, value: result.value });
  }

  if (Object.keys(shareErrors).length > 0) return { shareErrors };

  const assigned = parsedShares.reduce((sum, share) => sum + share.value, 0);

  if (isExact) {
    if (amount === null) return {};
    const message = exactTotalMessage(amount, assigned);
    if (message !== null) return { splitError: message };
    return {
      split: {
        type: 'exact',
        shares: Object.fromEntries(parsedShares.map((share) => [share.memberId, share.value])),
      },
    };
  }

  const message = percentTotalMessage(assigned);
  if (message !== null) return { splitError: message };
  return {
    split: {
      type: 'percent',
      // Stored as a plain percent (33.33), as in the data format.
      shares: Object.fromEntries(parsedShares.map((share) => [share.memberId, share.value / 100])),
    },
  };
}

/**
 * Checks every field at once, so the form can show every error together.
 * On success, returns a ready-to-save expense (without an id).
 */
export function validateExpenseForm(
  values: ExpenseFormValues,
  members: readonly Member[],
  today: string,
): ValidationResult {
  const errors: ExpenseFormErrors = {};

  const description = values.description.trim();
  if (description === '') errors.description = 'Description is required';
  else if (description.length > MAX_DESCRIPTION_LENGTH) {
    errors.description = `Description can be at most ${MAX_DESCRIPTION_LENGTH} characters`;
  }

  const amountResult = validateAmount(values.amount);
  const amount = 'amount' in amountResult ? amountResult.amount : null;
  if ('error' in amountResult) errors.amount = amountResult.error;

  const payer = members.find((member) => member.id === values.paidBy);
  if (payer === undefined) errors.paidBy = 'Choose who paid';

  if (values.date === '') errors.date = 'Date is required';
  else if (!isIsoDate(values.date)) errors.date = 'Enter a valid date';
  else if (values.date > today) errors.date = 'Date cannot be in the future';

  const category = isCategory(values.category) ? values.category : null;
  if (category === null) errors.category = 'Choose a category';

  const splitResult = validateSplit(values, members, amount);
  const split = 'split' in splitResult ? splitResult.split : null;
  if (!('split' in splitResult)) {
    if (splitResult.splitError !== undefined) errors.split = splitResult.splitError;
    if (splitResult.shareErrors !== undefined) errors.shares = splitResult.shareErrors;
  }

  if (
    Object.keys(errors).length > 0 ||
    amount === null ||
    payer === undefined ||
    category === null ||
    split === null
  ) {
    return { ok: false, errors };
  }

  return {
    ok: true,
    expense: { description, amount, paidBy: payer.id, date: values.date, category, split },
  };
}

/**
 * Live running total of the exact-amount or percent boxes (in hundredths),
 * shown under the split while typing. Null if any box can't be read yet.
 */
export function sumShareInputs(
  inputs: Record<string, string>,
  members: readonly Member[],
): number | null {
  let total = 0;
  for (const member of members) {
    const parsed = parseHundredths(inputs[member.id] ?? '');
    if (parsed.ok) total += parsed.value;
    else if (parsed.reason !== 'empty') return null;
  }
  return total;
}
