/**
 * Turn flattened statement text into typed transactions the matrix can consume.
 * Complements domain/pdf-amounts.ts — does not replace it.
 */

import { classifyDescription } from './categorize';
import { normalizeDescription, toCents, toDate } from './money';
import type { StatementTxn } from './types';

const LINE_RE =
  /^(?<date>\d{1,2}[\/\-]\d{1,2}(?:[\/\-]\d{2,4})?)\s+(?<rest>.+)$/;

export function parseStatementLines(
  text: string,
  periodEnd?: Date | null,
): StatementTxn[] {
  const txns: StatementTxn[] = [];
  const lines = text.split('\n');

  for (const raw of lines) {
    const line = raw.trim();
    if (!line) continue;
    const m = LINE_RE.exec(line);
    if (!m?.groups) continue;

    const date = toDate(m.groups.date, periodEnd);
    if (!date) continue;

    const rest = m.groups.rest;
    const moneyBits = rest.match(/-?\$?\(?\d{1,3}(?:,\d{3})*(?:\.\d{2})\)?(?:\s*(?:CR|DR|-))?/g) ?? [];
    if (!moneyBits.length) continue;

    const amountRaw = moneyBits[0];
    if (!amountRaw) continue;
    const amountCents = toCents(amountRaw);
    if (amountCents == null || amountCents === 0) continue;

    const balanceCents =
      moneyBits.length > 1 ? toCents(moneyBits[moneyBits.length - 1]) : null;
    const descriptionRaw = rest.replace(amountRaw, '').trim();
    const descriptionNorm = normalizeDescription(descriptionRaw);
    const verdict = classifyDescription(descriptionNorm, amountCents);

    txns.push({
      index: txns.length,
      page: 1,
      postDate: date.toISOString().slice(0, 10),
      descriptionRaw,
      descriptionNorm,
      amountCents,
      balanceCents,
      categoryCode: verdict.code,
      categoryKind: verdict.kind,
      ruleLayer: verdict.layer,
      confidence: verdict.confidence,
      tier: 'native',
    });
  }

  return txns;
}
