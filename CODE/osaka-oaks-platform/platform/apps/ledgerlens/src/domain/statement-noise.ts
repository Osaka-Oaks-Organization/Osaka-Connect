/**
 * Drop statement chrome (mailers, vouchers, headers) so it never becomes
 * "unparsed / needs LLM" transaction rows.
 */

const BOILERPLATE =
  /^(?:MARK\s*["'“”]?X["'“”]?\s*TO\s*CHANGE|ADDRESS\s*\/?\s*ORDER|ITEMS\s+ON\s+REVERSE|FOR\s+MAIL\s+USE|DO\s+NOT\s+SEND\s+CASH|DEPOSITS?\s+MAY\s+NOT|DEPOSIT\s+VOUCHER|ACCOUNT\s+NUMBER\s+ACCOUNT\s+TYPE|SAY\s*["']?YES["']?\s+TO\s+PAPERLESS|TOTAL\s*$|PAGE\s+\d|STATEMENT\s+PERIOD|JOINT\s+OWNER|EVERYDAY\s+CHECKING|ACCOUNT\s+(?:NUMBER|TYPE|SUMMARY)|BEGINNING\s+BALANCE|ENDING\s+BALANCE|PREVIOUS\s+BALANCE|NEW\s+BALANCE|CREDITS?\s*$|DEBITS?\s*$|DATE\s+TRANSACTION|TRANSACTION\s+DETAIL|AMOUNT\s*\(\$?\)|BALANCE\s*\(\$?\)|MEMBER\s+NO\.?|ACCESS\s+NO\.?|PO\s*BOX|P\.?\s*O\.?\s*BOX|MERRIFIELD|NFCU\s*$|NAVY\s+FEDERAL(?:\s+CREDIT\s+UNION)?\s*$|PLEASE\s+DETACH|KEEP\s+THIS\s+PORTION|OVERDRAFT|AVAILABLE\s+BALANCE\s*$)/i;

const BOILERPLATE_CONTAINS =
  /\b(?:FOR\s+MAIL\s+USE\s+ONLY|DO\s+NOT\s+SEND\s+CASH|AVAILABLE\s+FOR\s+IMMEDIATE|PAPERLESS\s+STATEMENTS|DEPOSIT\s+VOUCHER|ITEMS\s+ON\s+REVERSE|MARK\s*["'“”]?X["'“”]?\s*TO\s*CHANGE|ADDRESS\s*\/?\s*ORDER)\b/i;

/** Known NFCU / credit-union mailer + summary noise. */
export function isStatementBoilerplate(line: string): boolean {
  const s = line.replace(/\s+/g, ' ').trim();
  if (!s || s.length < 2) return true;
  if (BOILERPLATE.test(s)) return true;
  if (BOILERPLATE_CONTAINS.test(s)) return true;
  // City/state/ZIP address block with no txn keywords
  if (
    /\b[A-Z]{2}\s+\d{5}(?:-\d{4})?\b/.test(s) &&
    !/\b(POS|ATM|ACH|Zelle|Transfer|Deposit|Debit|Credit|Withdrawal|Fee)\b/i.test(s) &&
    !/^\d{2}-\d{2}\b/.test(s)
  ) {
    return true;
  }
  // Lone institution / TOTAL / ALL-CAPS labels under ~40 chars without a money amount
  if (
    s.length <= 40 &&
    /^[A-Z0-9 "'./#-]+$/.test(s) &&
    !/[\d,]+\.\d{2}/.test(s) &&
    !/^\d{2}-\d{2}\b/.test(s)
  ) {
    if (/^(TOTAL|NFCU|CREDITS?|DEBITS?|BALANCE|DATE)$/i.test(s)) return true;
  }
  return false;
}

const TXN_HINT =
  /\b(POS\s*Debit|POS\s*Credit|ATM\s|ACH\s|Zelle\s|Transfer\s+(?:To|From)|Deposit\s*-\s*ACH|Direct\s+Deposit|Check\s*#|Withdrawal|Preauthorized|Government\s+Shutdown|Paid\s+To)\b/i;

/** True when the line is worth attempting Stage-2 parse / LLM. */
export function looksLikeTransactionLine(line: string): boolean {
  const s = line.replace(/\s+/g, ' ').trim();
  if (!s || isStatementBoilerplate(s)) return false;
  if (TXN_HINT.test(s)) return true;
  // Dated ledger row with a money token
  if (/^\d{2}-\d{2}(?:-\d{2})?\s+\S/.test(s) && /[\d,]+\.\d{2}-?/.test(s)) {
    return true;
  }
  return false;
}
