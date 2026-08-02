/**
 * Extract account identifiers from statement headers for linking.
 */

import { maskAccountNumber } from './entity';

export type StatementAccountInfo = {
  /** Digits-only account number when found */
  accountNumber: string | null;
  accountNumberMasked: string | null;
  accountLast4: string | null;
  accountTitle: string | null;
  /** Stable key for linking: doc + account last4 */
  accountKey: string | null;
};

function finalizeAccount(
  accountNumber: string | null,
  accountTitle: string | null,
): StatementAccountInfo {
  const last4 = accountNumber ? accountNumber.slice(-4) : null;
  return {
    accountNumber,
    accountNumberMasked: accountNumber ? maskAccountNumber(accountNumber) : null,
    accountLast4: last4,
    accountTitle,
    accountKey: last4 ? `acct:${last4}` : null,
  };
}

/**
 * Pull checking/share/loan account numbers from statement text.
 * Examples: "EveryDay Checking - 7155519809", "Account Number 1234567890"
 * Optional `knownNumbers` from statementDetails.accountNumbers fills gaps.
 */
export function extractStatementAccount(
  text: string,
  filename?: string,
  knownNumbers: string[] = [],
): StatementAccountInfo {
  const head = `${filename ?? ''}\n${text.slice(0, 6000)}`;

  const patterns: RegExp[] = [
    /\b(?:EveryDay\s+Checking|Share\s+\d+|Checking|Savings|Credit\s+Card|Account)\s*[-:#]?\s*(\d{6,17})\b/i,
    /\bAccount\s*(?:Number|No\.?|#)\s*[:.#]?\s*(\d{6,17})\b/i,
    /\b(?:Acct|A\/C)\s*[:.#]?\s*(\d{6,17})\b/i,
    /\b(\d{10,17})\b/, // long digit run in header only — last resort
  ];

  let accountNumber: string | null = null;
  let accountTitle: string | null = null;

  for (const re of patterns) {
    const m = head.match(re);
    if (!m?.[1]) continue;
    // Skip obvious dates / years
    if (/^(19|20)\d{2}$/.test(m[1])) continue;
    if (m[1].length < 6) continue;
    accountNumber = m[1];
    const titleNear = head
      .slice(Math.max(0, (m.index ?? 0) - 40), (m.index ?? 0) + m[0].length)
      .match(
        /\b(EveryDay\s+Checking|Checking|Savings|Share\s+\d+|Credit\s+Card|Money\s+Market)\b/i,
      );
    accountTitle = titleNear?.[1] ?? null;
    break;
  }

  if (!accountNumber) {
    const known = knownNumbers.map((n) => n.replace(/\D/g, '')).find((n) => n.length >= 4);
    if (known) accountNumber = known;
  }

  return finalizeAccount(accountNumber, accountTitle);
}
