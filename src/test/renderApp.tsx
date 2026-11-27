import { render } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { Provider } from 'react-redux';
import { MemoryRouter } from 'react-router';
import { App } from '../App';
import { sampleExpenses } from '../data/sampleData';
import { makeStore } from '../store/store';
import type { RootState } from '../store/store';

/** Renders the whole app at `route` with a fresh store (sample data by default). */
export function renderApp(route = '/', preloadedState: Partial<RootState> = { expenses: sampleExpenses }) {
  const store = makeStore(preloadedState);
  const user = userEvent.setup();
  render(
    <Provider store={store}>
      <MemoryRouter initialEntries={[route]}>
        <App />
      </MemoryRouter>
    </Provider>,
  );
  return { store, user };
}
