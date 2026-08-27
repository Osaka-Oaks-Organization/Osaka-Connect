/**
 * Statement arithmetic quality gate.
 * Port of engine/app/pipeline/reconcile.py
 */

export type ReconcileRow = {
  index: number;
  page: number;
  amountCents: number;
  balanceCents: number | null;
};

export type ReconcileResult = {
  ok: boolean;
  deltaCents: number;
  confidence: number;
  breakIndices: number[];
  suspectPages: number[];
  reason: string;
};

export type FailureClass =
  | 'ok'
  | 'single_row_ocr'
  | 'missing_rows'
  | 'sign_convention'
  | 'unrecoverable';

export function reconcile(
  rows: ReconcileRow[],
  openingCents: number | null,
  closingCents: number | null,
  toleranceCents = 0,
): ReconcileResult {
  if (!rows.length) {
    return {
      ok: false,
      deltaCents: 0,
      confidence: 0,
      breakIndices: [],
      suspectPages: [],
      reason: 'no rows extracted',
    };
  }

  const total = rows.reduce((s, r) => s + r.amountCents, 0);
  let delta = 0;
  let envelopeOk = false;
  if (openingCents != null && closingCents != null) {
    delta = openingCents + total - closingCents;
    envelopeOk = Math.abs(delta) <= toleranceCents;
  }

  const breaks: number[] = [];
  let prev = openingCents;
  for (const r of rows) {
    if (r.balanceCents == null || prev == null) {
      prev = r.balanceCents ?? prev;
      continue;
    }
    if (Math.abs(prev + r.amountCents - r.balanceCents) > toleranceCents) {
      breaks.push(r.index);
    }
    prev = r.balanceCents;
  }

  const suspectPages = [
    ...new Set(
      breaks
        .map((i) => rows.find((r) => r.index === i)?.page)
        .filter((p): p is number => p != null),
    ),
  ].sort((a, b) => a - b);

  const withBalance = rows.filter((r) => r.balanceCents != null).length;
  if (withBalance === 0) {
    return {
      ok: envelopeOk,
      deltaCents: delta,
      confidence: envelopeOk ? 0.85 : 0.3,
      breakIndices: [],
      suspectPages: [],
      reason: 'no running balance column; envelope check only',
    };
  }

  const chainOk = breaks.length === 0;
  const conf = Math.round((1 - breaks.length / withBalance) * 1000) / 1000;

  if (envelopeOk && chainOk) {
    return {
      ok: true,
      deltaCents: 0,
      confidence: 1,
      breakIndices: [],
      suspectPages: [],
      reason: 'fully reconciled',
    };
  }

  const reason: string[] = [];
  if (!envelopeOk) reason.push(`envelope off by ${delta} cents`);
  if (breaks.length) {
    reason.push(`${breaks.length} chain break(s) on page(s) ${suspectPages.join(',')}`);
  }

  return {
    ok: false,
    deltaCents: delta,
    confidence: Math.max(conf, 0),
    breakIndices: breaks,
    suspectPages,
    reason: reason.join('; '),
  };
}

export function classifyFailure(
  res: ReconcileResult,
  rows: ReconcileRow[],
): FailureClass {
  if (res.ok) return 'ok';
  if (res.breakIndices.length === 1) return 'single_row_ocr';
  if (res.deltaCents && res.deltaCents % 2 === 0) {
    const half = Math.abs(res.deltaCents) / 2;
    if (rows.some((r) => Math.abs(r.amountCents) === half)) {
      return 'sign_convention';
    }
  }
  if (res.breakIndices.length > 0.4 * Math.max(rows.length, 1)) {
    return 'unrecoverable';
  }
  return 'missing_rows';
}
