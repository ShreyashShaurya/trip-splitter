import { isCategory } from '../types';
import type { Expense, Member, Split } from '../types';
import { isIsoDate } from './date';
import { FULL_PERCENT, MAX_AMOUNT, percentToHundredths } from './money';

export const STORAGE_KEY = 'trip-splitter/expenses';

/*
 * Data from localStorage (or a JSON file) is untrusted: it could be edited by
 * hand, come from an older version of the app, or be corrupted. JSON.parse
 * gives us `unknown`, and these functions check every field before we trust
 * it as an Expense, so no `as` casts are needed. They also check the money
 * rules (shares add up), because a broken expense would break the balances.
 */

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null && !Array.isArray(value);
}

function isStringArray(value: unknown): value is string[] {
  return Array.isArray(value) && value.every((item) => typeof item === 'string');
}

function parseNumberRecord(value: unknown): Record<string, number> | null {
  if (!isRecord(value)) return null;
  const result: Record<string, number> = {};
  for (const [key, entry] of Object.entries(value)) {
    if (typeof entry !== 'number' || !Number.isFinite(entry)) return null;
    result[key] = entry;
  }
  return result;
}

function parseSplit(value: unknown, amount: number, memberIds: readonly string[]): Split | null {
  if (!isRecord(value)) return null;
  const isMember = (id: string): boolean => memberIds.includes(id);

  if (value.type === 'equal') {
    const ids = value.memberIds;
    if (!isStringArray(ids) || ids.length === 0) return null;
    if (!ids.every(isMember) || new Set(ids).size !== ids.length) return null;
    return { type: 'equal', memberIds: ids };
  }

  const shares = parseNumberRecord(value.shares);
  if (shares === null) return null;
  const entries = Object.entries(shares);
  if (entries.length === 0 || !entries.every(([id]) => isMember(id))) return null;

  if (value.type === 'exact') {
    if (!entries.every(([, paise]) => Number.isInteger(paise) && paise >= 0)) return null;
    const total = entries.reduce((sum, [, paise]) => sum + paise, 0);
    return total === amount ? { type: 'exact', shares } : null;
  }

  if (value.type === 'percent') {
    const hundredths = entries.map(([, percent]) => percent * 100);
    const valid = hundredths.every(
      (h) => h >= 0 && h <= FULL_PERCENT && Math.abs(h - Math.round(h)) < 1e-6,
    );
    if (!valid) return null;
    const total = entries.reduce((sum, [, percent]) => sum + percentToHundredths(percent), 0);
    return total === FULL_PERCENT ? { type: 'percent', shares } : null;
  }

  return null;
}

export function parseExpense(value: unknown, memberIds: readonly string[]): Expense | null {
  if (!isRecord(value)) return null;
  const { id, description, amount, paidBy, date, category } = value;

  if (typeof id !== 'string' || id === '') return null;
  if (typeof description !== 'string') return null;
  if (typeof amount !== 'number' || !Number.isInteger(amount)) return null;
  if (amount <= 0 || amount > MAX_AMOUNT) return null;
  if (typeof paidBy !== 'string' || !memberIds.includes(paidBy)) return null;
  if (typeof date !== 'string' || !isIsoDate(date)) return null;
  if (!isCategory(category)) return null;

  const split = parseSplit(value.split, amount, memberIds);
  if (split === null) return null;

  return { id, description, amount, paidBy, date, category, split };
}

/** All-or-nothing: if any expense is unreadable, the whole list is rejected. */
export function parseExpenses(value: unknown, memberIds: readonly string[]): Expense[] | null {
  if (!Array.isArray(value)) return null;
  const items: unknown[] = value;
  const expenses: Expense[] = [];
  for (const item of items) {
    const expense = parseExpense(item, memberIds);
    if (expense === null) return null;
    expenses.push(expense);
  }
  return expenses;
}

export function parseMembers(value: unknown): Member[] | null {
  if (!Array.isArray(value)) return null;
  const items: unknown[] = value;
  const members: Member[] = [];
  for (const item of items) {
    if (!isRecord(item) || typeof item.id !== 'string' || typeof item.name !== 'string') {
      return null;
    }
    members.push({ id: item.id, name: item.name });
  }
  return members;
}

/**
 * Reads saved expenses. Falls back to `fallback` (the sample data) when nothing
 * is saved, the JSON is broken, or the data fails the checks above.
 */
export function loadExpenses(
  storage: Storage,
  memberIds: readonly string[],
  fallback: Expense[],
): Expense[] {
  try {
    const raw = storage.getItem(STORAGE_KEY);
    if (raw === null) return fallback;
    const parsed: unknown = JSON.parse(raw);
    return parseExpenses(parsed, memberIds) ?? fallback;
  } catch {
    // Invalid JSON, or storage blocked by the browser.
    return fallback;
  }
}

export function saveExpenses(storage: Storage, expenses: readonly Expense[]): void {
  try {
    storage.setItem(STORAGE_KEY, JSON.stringify(expenses));
  } catch {
    // Storage full or blocked: the app keeps working, changes just won't survive a reload.
  }
}
