/**
 * Route statement text by country → US / JP Stage-2 parsers → one normalized table.
 */

import { extractCreditCardSummary, type CreditCardSummary } from './credit-card-summary';
import {
  currencyForCountry,
  detectStatementCountry,
  type NormalizedStatementTxn,
  type StatementCountry,
} from './statement-txn';
import { parseJpStatement } from './statement-txn-jp';
import { parseUsStatement } from './statement-txn-us';

export type StatementParseBundle = {
  country: StatementCountry;
  currency: ReturnType<typeof currencyForCountry>;
  transactions: NormalizedStatementTxn[];
  deterministicCount: number;
  needsLlmCount: number;
  creditCardSummary: CreditCardSummary | null;
};

export function parseStatementByCountry(
  text: string,
  opts?: { country?: StatementCountry | null; statementYear?: number },
): StatementParseBundle {
  const country = detectStatementCountry(text, opts?.country);
  const currency = currencyForCountry(country);
  const year = opts?.statementYear ?? new Date().getFullYear();

  let transactions: NormalizedStatementTxn[] = [];
  if (country === 'JP') {
    transactions = parseJpStatement(text);
  } else if (country === 'US') {
    transactions = parseUsStatement(text, year);
  } else {
    // Try US grammar first, then JP if mostly unparsed
    const us = parseUsStatement(text, year);
    const usOk = us.filter((t) => !t.needsLlm && t.kind !== 'unparsed').length;
    if (usOk >= 2) {
      transactions = us;
    } else {
      const jp = parseJpStatement(text);
      const jpOk = jp.filter((t) => !t.needsLlm && t.kind !== 'unparsed').length;
      transactions = jpOk > usOk ? jp : us;
    }
  }

  const looksLikeCard =
    /credit\s*limit|available\s*credit|daily\s*periodic\s*rate|type\s*of\s*balance|new\s*balance/i.test(
      text,
    );
  const creditCardSummary = looksLikeCard ? extractCreditCardSummary(text) : null;

  return {
    country: transactions[0]?.country ?? country,
    currency: transactions[0]?.currency ?? currency,
    transactions,
    deterministicCount: transactions.filter((t) => !t.needsLlm).length,
    needsLlmCount: transactions.filter((t) => t.needsLlm).length,
    creditCardSummary,
  };
}
