import { classifyFailure, reconcile } from '@/engine/reconcile';
import { parseStatementLines } from '@/engine/parse-statement';
import { parseAdobeStructuredTables, statementHeaderFields } from '@/engine/adobe-tables';
import { enabledRungs } from '@/engine/providers';
import type { AdobeElement } from '@/engine/adobe-tables';
import type { StatementTxn } from '@/engine/types';

export function runStatementPipeline(text: string, rawJson?: unknown) {
  const txns: StatementTxn[] = parseStatementLines(text);
  const rows = txns.map((t) => ({
    index: t.index,
    page: t.page,
    amountCents: t.amountCents,
    balanceCents: t.balanceCents,
  }));
  const recon = reconcile(rows, null, null);
  const failure = classifyFailure(recon, rows);

  let structuredTables: Record<number, string[][]> | undefined;
  let headerFields: Record<string, string> | undefined;
  if (rawJson && typeof rawJson === 'object' && 'elements' in (rawJson as object)) {
    const data = rawJson as { elements?: AdobeElement[] };
    const pages = [
      ...new Set(
        (data.elements ?? [])
          .map((e) => (typeof e.Page === 'number' ? e.Page + 1 : 1)),
      ),
    ];
    structuredTables = parseAdobeStructuredTables(data, pages.length ? pages : [1]);
    headerFields = statementHeaderFields(data);
  }

  return {
    transactions: txns,
    reconcile: recon,
    failureClass: failure,
    structuredTables,
    headerFields,
    ladder: enabledRungs('ledgerlens_hosted'),
  };
}
