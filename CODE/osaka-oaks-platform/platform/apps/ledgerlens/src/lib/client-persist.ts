/**
 * Browser-only finance drafts. Persist only for authenticated sessions.
 * Anonymous visitors always see empty (zero) state — no cache restore.
 */

export const CLIENT_STORAGE_KEYS = [
  'ledgerlens.lines.v1',
  'ledgerlens.activity.v1',
  'ledgerlens.debts.v1',
  'ledgerlens.calendar.v1',
  'ledgerlens.plaid.link_token',
] as const;

const LEDGER_EVENT = 'ledgerlens:lines-changed';
const CALENDAR_EVENT = 'ledgerlens:calendar-changed';

/** Remove every LedgerLens localStorage key (named + prefixed). */
export function clearClientPersistedData(): void {
  if (typeof window === 'undefined') return;
  for (const key of CLIENT_STORAGE_KEYS) {
    localStorage.removeItem(key);
  }
  for (const key of Object.keys(localStorage)) {
    if (key.startsWith('ledgerlens.') || key.startsWith('ledgerlens:')) {
      localStorage.removeItem(key);
    }
  }
  for (const key of Object.keys(sessionStorage)) {
    if (key.startsWith('ledgerlens.') || key.startsWith('ledgerlens:')) {
      sessionStorage.removeItem(key);
    }
  }
  window.dispatchEvent(new Event(LEDGER_EVENT));
  window.dispatchEvent(new Event(CALENDAR_EVENT));
}

export function isAuthenticatedStatus(
  status: 'loading' | 'authenticated' | 'unauthenticated',
): boolean {
  return status === 'authenticated';
}
