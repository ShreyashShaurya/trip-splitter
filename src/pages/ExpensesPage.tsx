import { useEffect, useState } from 'react';
import { Link, useLocation, useNavigate } from 'react-router';
import { BalanceList } from '../components/BalanceList';
import { ExpenseTable } from '../components/ExpenseTable';
import { filterByCategory, totalAmount } from '../lib/expenses';
import type { CategoryFilter } from '../lib/expenses';
import { formatRupees } from '../lib/money';
import { useAppSelector } from '../store/hooks';
import { selectExpensesNewestFirst } from '../store/selectors';
import { CATEGORIES, isCategory } from '../types';
import { readFlash } from './flash';

export function ExpensesPage() {
  const expenses = useAppSelector(selectExpensesNewestFirst);
  const location = useLocation();
  const navigate = useNavigate();

  // The filter only matters to this page, so it is component state, not Redux.
  const [category, setCategory] = useState<CategoryFilter>('All');
  // Read the "added" message once, then clear it from history so it doesn't
  // come back on reload or when the user presses Back.
  const [flash, setFlash] = useState(() => readFlash(location.state));

  useEffect(() => {
    if (readFlash(location.state) !== null) {
      void navigate(location.pathname, { replace: true, state: null });
    }
  }, [location.state, location.pathname, navigate]);

  const shown = filterByCategory(expenses, category);

  return (
    <>
      {flash !== null && (
        <div className="flash" role="status">
          <span>{flash}</span>
          <button
            type="button"
            className="button button--small"
            onClick={() => {
              setFlash(null);
            }}
          >
            Dismiss
          </button>
        </div>
      )}

      <h1>Expenses</h1>

      <BalanceList />

      <section aria-labelledby="expenses-heading">
        <div className="list-header">
          <h2 id="expenses-heading">All expenses</h2>
          {expenses.length > 0 && (
            <div className="field field--inline">
              <label htmlFor="category-filter">Category</label>
              <select
                id="category-filter"
                value={category}
                onChange={(event) => {
                  const value = event.target.value;
                  setCategory(isCategory(value) ? value : 'All');
                }}
              >
                <option value="All">All categories</option>
                {CATEGORIES.map((option) => (
                  <option key={option} value={option}>
                    {option}
                  </option>
                ))}
              </select>
            </div>
          )}
        </div>

        {expenses.length === 0 ? (
          <div className="empty-state">
            <p>No expenses yet.</p>
            <Link to="/expenses/new">Add the first expense</Link>
          </div>
        ) : shown.length === 0 ? (
          <div className="empty-state">
            <p>No expenses in {category}.</p>
            <button
              type="button"
              className="button"
              onClick={() => {
                setCategory('All');
              }}
            >
              Show all categories
            </button>
          </div>
        ) : (
          <>
            <p className="total" aria-live="polite">
              {shown.length} {shown.length === 1 ? 'expense' : 'expenses'}, total{' '}
              <strong>{formatRupees(totalAmount(shown))}</strong>
            </p>
            <div className="table-wrap">
              <ExpenseTable expenses={shown} />
            </div>
          </>
        )}
      </section>
    </>
  );
}
