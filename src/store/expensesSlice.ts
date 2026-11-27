import { createSlice, nanoid } from '@reduxjs/toolkit';
import type { PayloadAction } from '@reduxjs/toolkit';
import type { Expense, NewExpense } from '../types';

const initialState: Expense[] = [];

export const expensesSlice = createSlice({
  name: 'expenses',
  initialState,
  reducers: {
    expenseAdded: {
      reducer(state, action: PayloadAction<Expense>) {
        state.push(action.payload);
      },
      // The id is made here, in `prepare`, so the reducer itself stays pure.
      prepare(expense: NewExpense) {
        return { payload: { ...expense, id: nanoid() } };
      },
    },
    expenseDeleted(state, action: PayloadAction<string>) {
      return state.filter((expense) => expense.id !== action.payload);
    },
  },
});

export const { expenseAdded, expenseDeleted } = expensesSlice.actions;
