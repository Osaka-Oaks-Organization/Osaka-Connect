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

/** Keys that survive privacy reset (UI scope, not financial drafts). */
const PRESERVE_SESSION_KEYS = new Set(['ledgerlens.entity.v1']);

/** Remove LedgerLens financial drafts. Preserves entity-scope UI selection. */
export function clearClientPersistedData(): void {
  if (typeof window === 'undefined') return;
  for (const key of CLIENT_STORAGE_KEYS) {
    localStorage.removeItem(key);
    sessionStorage.removeItem(key);
  }
  for (const key of Object.keys(localStorage)) {
    if (key.startsWith('ledgerlens.') || key.startsWith('ledgerlens:')) {
      localStorage.removeItem(key);
    }
  }
  for (const key of Object.keys(sessionStorage)) {
    if (PRESERVE_SESSION_KEYS.has(key)) continue;
    if (key.startsWith('ledgerlens.') || key.startsWith('ledgerlens:')) {
      sessionStorage.removeItem(key);
    }
  }
}

export function isAuthenticatedStatus(
  status: 'loading' | 'authenticated' | 'unauthenticated',
): boolean {
  return status === 'authenticated';
}
