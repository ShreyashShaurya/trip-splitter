import { combineReducers, configureStore } from '@reduxjs/toolkit';
import { sampleExpenses } from '../data/sampleData';
import { loadExpenses, saveExpenses } from '../lib/storage';
import { expensesSlice } from './expensesSlice';
import { membersSlice } from './membersSlice';

const rootReducer = combineReducers({
  members: membersSlice.reducer,
  expenses: expensesSlice.reducer,
});

export type RootState = ReturnType<typeof rootReducer>;

/** Plain store with no persistence; tests use this with whatever state they need. */
export function makeStore(preloadedState?: Partial<RootState>) {
  return configureStore({ reducer: rootReducer, preloadedState });
}

export type AppStore = ReturnType<typeof makeStore>;
export type AppDispatch = AppStore['dispatch'];

/**
 * The app's real store: starts from saved expenses (or the sample data) and
 * writes expenses back to storage whenever they change.
 *
 * Persistence lives here, at the edge, instead of inside reducers (which must
 * stay pure) or components (which would each have to remember to save).
 */
export function createPersistedStore(storage: Storage): AppStore {
  const memberIds = makeStore().getState().members.map((member) => member.id);
  const store = makeStore({ expenses: loadExpenses(storage, memberIds, sampleExpenses) });

  let lastSaved = store.getState().expenses;
  store.subscribe(() => {
    const { expenses } = store.getState();
    // Redux state is immutable, so a new array reference means the expenses changed.
    if (expenses !== lastSaved) {
      lastSaved = expenses;
      saveExpenses(storage, expenses);
    }
  });
  return store;
}
