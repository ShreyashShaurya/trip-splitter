import { useEffect, useRef, useState } from 'react';
import { formatDate } from '../lib/date';
import { formatRupees } from '../lib/money';
import { describeSplit } from '../lib/split';
import { expenseDeleted } from '../store/expensesSlice';
import { useAppDispatch, useAppSelector } from '../store/hooks';
import { selectMemberNames } from '../store/selectors';
import type { Expense } from '../types';

interface ExpenseTableProps {
  expenses: readonly Expense[];
}

/** On narrow screens CSS turns each row into a card, using the data-label on each cell. */
export function ExpenseTable({ expenses }: ExpenseTableProps) {
  return (
    <table className="expense-table">
      <thead>
        <tr>
          <th scope="col">Date</th>
          <th scope="col">Description</th>
          <th scope="col">Category</th>
          <th scope="col">Paid by</th>
          <th scope="col" className="numeric">
            Amount
          </th>
          <th scope="col">Split</th>
          <th scope="col">
            <span className="visually-hidden">Actions</span>
          </th>
        </tr>
      </thead>
      <tbody>
        {expenses.map((expense) => (
          <ExpenseRow key={expense.id} expense={expense} />
        ))}
      </tbody>
    </table>
  );
}

function ExpenseRow({ expense }: { expense: Expense }) {
  const dispatch = useAppDispatch();
  const names = useAppSelector(selectMemberNames);
  // Whether this row is asking "are you sure?". Purely local UI state.
  const [confirming, setConfirming] = useState(false);
  const confirmRef = useRef<HTMLButtonElement>(null);
  const deleteRef = useRef<HTMLButtonElement>(null);
  const wasConfirming = useRef(false);

  // Keep keyboard focus sensible: onto "Yes, delete" when asking, and back
  // onto "Delete" if the user cancels.
  useEffect(() => {
    if (confirming) confirmRef.current?.focus();
    else if (wasConfirming.current) deleteRef.current?.focus();
    wasConfirming.current = confirming;
  }, [confirming]);

  return (
    <tr>
      <td data-label="Date">{formatDate(expense.date)}</td>
      <td data-label="Description">{expense.description}</td>
      <td data-label="Category">{expense.category}</td>
      <td data-label="Paid by">{names.get(expense.paidBy) ?? expense.paidBy}</td>
      <td data-label="Amount" className="numeric">
        {formatRupees(expense.amount)}
      </td>
      <td data-label="Split">{describeSplit(expense.split)}</td>
      <td className="row-actions">
        {confirming ? (
          <span className="confirm" role="group" aria-label={`Delete ${expense.description}?`}>
            <span className="confirm__text">Delete?</span>
            <button
              ref={confirmRef}
              type="button"
              className="button button--danger"
              onClick={() => dispatch(expenseDeleted(expense.id))}
            >
              Yes, delete
            </button>
            <button
              type="button"
              className="button"
              onClick={() => {
                setConfirming(false);
              }}
            >
              No
            </button>
          </span>
        ) : (
          <button
            ref={deleteRef}
            type="button"
            className="button button--small"
            aria-label={`Delete ${expense.description}`}
            onClick={() => {
              setConfirming(true);
            }}
          >
            Delete
          </button>
        )}
      </td>
    </tr>
  );
}
