import { screen, within } from '@testing-library/react';
import { describe, expect, it } from 'vitest';
import { renderApp } from '../test/renderApp';

describe('Add expense form', () => {
  it('shows an error next to every invalid field and saves nothing', async () => {
    const { store, user } = renderApp('/expenses/new');

    await user.click(screen.getByRole('button', { name: 'Save' }));

    expect(screen.getByRole('alert')).toHaveTextContent('Please fix the errors below.');
    expect(screen.getByLabelText('Description')).toHaveAccessibleDescription(
      'Description is required',
    );
    expect(screen.getByLabelText('Amount (₹)')).toHaveAccessibleDescription('Amount is required');
    expect(screen.getByLabelText('Paid by')).toHaveAccessibleDescription('Choose who paid');
    expect(screen.getByLabelText('Category')).toHaveAccessibleDescription('Choose a category');
    // Focus jumps to the first field with an error.
    expect(screen.getByLabelText('Description')).toHaveFocus();
    // Still on the form, nothing saved.
    expect(screen.getByRole('heading', { name: 'Add expense' })).toBeInTheDocument();
    expect(store.getState().expenses).toHaveLength(6);
  });

  it('shows the required message for a negative amount', async () => {
    const { user } = renderApp('/expenses/new');

    await user.type(screen.getByLabelText('Amount (₹)'), '-50');
    await user.click(screen.getByRole('button', { name: 'Save' }));

    expect(screen.getByText('Amount must be more than ₹0')).toBeInTheDocument();
  });

  it('clears an error as soon as the field is fixed', async () => {
    const { user } = renderApp('/expenses/new');

    await user.click(screen.getByRole('button', { name: 'Save' }));
    expect(screen.getByText('Description is required')).toBeInTheDocument();

    await user.type(screen.getByLabelText('Description'), 'Lunch');
    expect(screen.queryByText('Description is required')).not.toBeInTheDocument();
  });

  it('shows how much is left to assign for exact amounts', async () => {
    const { store, user } = renderApp('/expenses/new');

    await user.type(screen.getByLabelText('Amount (₹)'), '100');
    await user.click(screen.getByRole('radio', { name: 'Exact amounts' }));
    await user.type(screen.getByLabelText('Aarav'), '50');
    await user.type(screen.getByLabelText('Diya'), '37.50');
    await user.click(screen.getByRole('button', { name: 'Save' }));

    expect(screen.getByText('₹12.50 left to assign')).toBeInTheDocument();
    expect(store.getState().expenses).toHaveLength(6);
  });

  it('saves a valid expense, then shows it on Expenses with a message', async () => {
    const { store, user } = renderApp('/expenses/new');

    await user.type(screen.getByLabelText('Description'), 'Sunset cruise');
    await user.type(screen.getByLabelText('Amount (₹)'), '100');
    await user.selectOptions(screen.getByLabelText('Paid by'), 'Meera');
    await user.selectOptions(screen.getByLabelText('Category'), 'Activities');
    // Equal split: everyone starts ticked; keep only Aarav, Diya and Kabir.
    await user.click(screen.getByRole('checkbox', { name: 'Meera' }));
    await user.click(screen.getByRole('checkbox', { name: 'Rohan' }));
    await user.click(screen.getByRole('button', { name: 'Save' }));

    // Back on Expenses, with the confirmation message.
    expect(screen.getByRole('heading', { name: 'Expenses' })).toBeInTheDocument();
    expect(screen.getByRole('status')).toHaveTextContent('Added "Sunset cruise".');

    const saved = store.getState().expenses.at(-1);
    expect(saved).toMatchObject({
      description: 'Sunset cruise',
      amount: 10000,
      paidBy: 'm4',
      category: 'Activities',
      split: { type: 'equal', memberIds: ['m1', 'm2', 'm3'] },
    });
    expect(saved?.id).toEqual(expect.any(String));

    const row = screen.getByRole('row', { name: /Sunset cruise/ });
    expect(within(row).getByText('₹100.00')).toBeInTheDocument();
    expect(within(row).getByText('Equally, 3 people')).toBeInTheDocument();
  });

  it('goes back to Expenses without saving on Cancel', async () => {
    const { store, user } = renderApp('/expenses/new');

    await user.type(screen.getByLabelText('Description'), 'Never mind');
    await user.click(screen.getByRole('button', { name: 'Cancel' }));

    expect(screen.getByRole('heading', { name: 'Expenses' })).toBeInTheDocument();
    expect(store.getState().expenses).toHaveLength(6);
  });
});
