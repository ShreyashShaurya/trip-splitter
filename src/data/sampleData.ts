import rawSampleData from './sample-data.json';
import { parseExpenses, parseMembers } from '../lib/storage';

/*
 * The JSON import is typed loosely by TypeScript (e.g. `category: string`),
 * so we run it through the same checks as localStorage data to get properly
 * typed Members and Expenses without casts. If the file is ever broken, fail
 * loudly at startup instead of showing wrong balances.
 */
const members = parseMembers(rawSampleData.members);
if (members === null) throw new Error('sample-data.json: invalid members');

const expenses = parseExpenses(
  rawSampleData.expenses,
  members.map((member) => member.id),
);
if (expenses === null) throw new Error('sample-data.json: invalid expenses');

export const sampleMembers = members;
export const sampleExpenses = expenses;
