/**
 * The "expense added" message travels to the Expenses page in the router's
 * navigation state. It is a one-off UI message, so it doesn't belong in Redux.
 */
export interface FlashState {
  flash: string;
}

/** location.state is `unknown` (anything could be in history), so check it. */
export function readFlash(state: unknown): string | null {
  if (typeof state === 'object' && state !== null && 'flash' in state) {
    return typeof state.flash === 'string' ? state.flash : null;
  }
  return null;
}
