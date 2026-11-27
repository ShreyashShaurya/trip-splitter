import { useNavigate } from 'react-router';
import { ExpenseForm } from '../components/ExpenseForm';
import { todayIso } from '../lib/date';
import { expenseAdded } from '../store/expensesSlice';
import { useAppDispatch, useAppSelector } from '../store/hooks';
import { selectMembers } from '../store/selectors';
import type { NewExpense } from '../types';
import type { FlashState } from './flash';

/**
 * Connects the form to Redux and the router. The form itself knows nothing
 * about either, which keeps it easy to test and reuse (e.g. for editing).
 */
export function AddExpensePage() {
  const members = useAppSelector(selectMembers);
  const dispatch = useAppDispatch();
  const navigate = useNavigate();

  const handleSave = (expense: NewExpense) => {
    dispatch(expenseAdded(expense));
    const state: FlashState = { flash: `Added "${expense.description}".` };
    void navigate('/', { state });
  };

  return (
    <section>
      <h1>Add expense</h1>
      <ExpenseForm
        members={members}
        today={todayIso()}
        onSave={handleSave}
        onCancel={() => void navigate('/')}
      />
    </section>
  );
}
