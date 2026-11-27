# Trip Splitter

Record shared trip expenses, split them equally, by exact amounts or by percentages, and see who owes whom. React 19, Redux Toolkit, React Router, strict TypeScript, Vite.

## 1. Running it

```bash
npm install
npm run dev        # http://localhost:5173
npm test           # Vitest + React Testing Library
npm run typecheck  # tsc, strict, zero errors
npm run lint       # ESLint + typescript-eslint (strictTypeChecked, `as` casts banned)
npm run build
```

Data is saved in `localStorage` under `trip-splitter/expenses`. To get back to the sample data, clear that key (DevTools → Application → Local Storage) and reload.

Everything in the brief is done. Not done: editing an expense, and changing the list of trip members (they come from the sample data).

**Who gets the extra paisa:** every equal or percentage split goes through one function, `allocate` in `src/lib/split.ts`. Each person first gets their share rounded down to the paisa. The leftover paise go one at a time to the people with the largest fractional remainder. When remainders tie, the person who comes first in the trip's member list gets it. So ₹100 between Aarav, Diya and Kabir is ₹33.34 (Aarav) + ₹33.33 + ₹33.33. All amounts are integer paise, so the shares always add up to the total and the balances always add up to ₹0.

## 2. Three decisions

**Where state lives.** Redux holds only the shared domain data: `members` and `expenses`. Balances and the sorted list are _derived_ with memoised selectors, so they never go out of sync. Things only one screen cares about stay in components: the category filter, the form values, and each row's "are you sure?" delete state. The "expense added" message travels in router navigation state, because it is a one-off.

**Where localStorage is read and written.** In `createPersistedStore` (`src/store/store.ts`): it loads expenses once to build the initial state, then a `store.subscribe` writes them back whenever the expenses array changes. Reducers stay pure and components don't need to know about saving. Saved data is `unknown` until `parseExpenses` has checked every field and the money rules (exact shares add up, percentages total 100, member ids exist). If anything fails, the app starts from the sample data. The same parser types the sample JSON, so the code needs no casts.

**How the form is modelled.** The form keeps strings, exactly as typed. Each split type has its own inputs, so switching between types doesn't lose anything. `validateExpenseForm` is a pure function that returns either a ready-to-save `NewExpense` (amounts converted to paise) or an error for each field. Errors aren't stored in state. They're recalculated from the values on every render, appear after the first Save, and clear as soon as each field is fixed. Money text is parsed with string handling instead of `parseFloat`, so "0.1" becomes exactly 10 paise.

## 3. With another day

- Edit an expense. `ExpenseForm` already takes `onSave`, so it mostly needs initial values passed in.
- Show "who pays whom" settle-up suggestions (the fewest transfers that clear all balances).
- Add and rename trip members, and support several trips.
- Keep the category filter in the URL (`?category=Food`) so it survives a reload and can be shared.
- Add a Playwright test at 360 px width for the card layout.

## 4. AI tools

I used Claude Code to scaffold the project and write about half of the first draft: the
paisa-allocation logic in `split.ts`, the runtime checks for saved data in `storage.ts`,
the form validation.
I then went through each file to make sure I understood it, ran typecheck, lint and the
tests, and checked the app by hand. I chose the main design decisions described above:
the extra-paisa rule, what goes in Redux and what stays in components, and where
localStorage is read and written.
