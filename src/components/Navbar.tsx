import { NavLink } from 'react-router';

/**
 * NavLink adds the `active` class and aria-current="page" to the link for the
 * current URL. `end` stops "/" from also matching "/expenses/new".
 */
export function Navbar() {
  return (
    <header className="navbar">
      <nav className="navbar__inner" aria-label="Main">
        <span className="navbar__brand">Trip Splitter</span>
        <ul className="navbar__links">
          <li>
            <NavLink to="/" end>
              Expenses
            </NavLink>
          </li>
          <li>
            <NavLink to="/expenses/new">Add expense</NavLink>
          </li>
        </ul>
      </nav>
    </header>
  );
}
