import { screen, within } from '@testing-library/react';
import { describe, expect, it } from 'vitest';
import { renderApp } from '../test/renderApp';

function balanceOf(name: string): HTMLElement {
  const region = screen.getByRole('region', { name: 'Balances' });
  const item = within(region)
    .getAllByRole('listitem')
    .find((li) => li.textContent.startsWith(name));
  if (item === undefined) throw new Error(`No balance for ${name}`);
  return item;
}

describe('Expenses page', () => {
  it('shows every member balance from the sample data', () => {
    renderApp('/');
    expect(balanceOf('Aarav')).toHaveTextContent('gets back ₹18,554.20');
    expect(balanceOf('Diya')).toHaveTextContent('owes ₹3,695.78');
    expect(balanceOf('Kabir')).toHaveTextContent('gets back ₹554.08');
    expect(balanceOf('Meera')).toHaveTextContent('owes ₹8,112.50');
    expect(balanceOf('Rohan')).toHaveTextContent('owes ₹7,300.00');
  });

  it('lists expenses newest first with the total', () => {
    renderApp('/');
    const rows = screen.getAllByRole('row').slice(1); // skip the header row
    expect(rows[0]).toHaveTextContent('Airport cab');
    expect(rows[5]).toHaveTextContent('Villa booking');
    expect(screen.getByText('₹42,249.99')).toBeInTheDocument();
  });

  it('filters by category, updates the total, and shows an empty state', async () => {
    const { user } = renderApp('/');

    await user.selectOptions(screen.getByLabelText('Category'), 'Food');
    expect(screen.getAllByRole('row')).toHaveLength(3); // header + 2
    expect(screen.getByText('₹4,250.00')).toBeInTheDocument();

    await user.selectOptions(screen.getByLabelText('Category'), 'Other');
    expect(screen.getByText('No expenses in Other.')).toBeInTheDocument();
    await user.click(screen.getByRole('button', { name: 'Show all categories' }));
    expect(screen.getAllByRole('row')).toHaveLength(7);
  });

  it('deletes an expense only after confirming, and balances update', async () => {
    const { store, user } = renderApp('/');

    await user.click(screen.getByRole('button', { name: 'Delete Villa booking' }));
    await user.click(screen.getByRole('button', { name: 'No' }));
    expect(store.getState().expenses).toHaveLength(6);

    await user.click(screen.getByRole('button', { name: 'Delete Villa booking' }));
    await user.click(screen.getByRole('button', { name: 'Yes, delete' }));

    expect(screen.queryByText('Villa booking')).not.toBeInTheDocument();
    expect(store.getState().expenses).toHaveLength(5);
    // Without the villa, Aarav's balance drops by ₹24,000 - ₹4,800 = ₹19,200.
    expect(balanceOf('Aarav')).toHaveTextContent('owes ₹645.80');
  });

  it('shows an empty state when there are no expenses', () => {
    renderApp('/', { expenses: [] });
    expect(screen.getByText('No expenses yet.')).toBeInTheDocument();
    expect(balanceOf('Aarav')).toHaveTextContent('settled up');
  });
});

describe('Navigation', () => {
  it('marks the current page in the navbar', () => {
    renderApp('/expenses/new');
    const nav = screen.getByRole('navigation', { name: 'Main' });
    expect(within(nav).getByRole('link', { name: 'Add expense' })).toHaveAttribute(
      'aria-current',
      'page',
    );
    expect(within(nav).getByRole('link', { name: 'Expenses' })).not.toHaveAttribute('aria-current');
  });

  it('shows Page not found for unknown URLs, with a link back', async () => {
    const { user } = renderApp('/nope');
    expect(screen.getByRole('heading', { name: 'Page not found' })).toBeInTheDocument();
    await user.click(screen.getByRole('link', { name: 'Back to Expenses' }));
    expect(screen.getByRole('heading', { name: 'Expenses' })).toBeInTheDocument();
  });
});
