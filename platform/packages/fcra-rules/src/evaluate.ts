import type { EvaluationResult, RuleDocument } from './types';

function inRange(
  t: number,
  from: string,
  to: string | null,
): boolean {
  const start = Date.parse(from);
  const end = to ? Date.parse(to) : Number.POSITIVE_INFINITY;
  return t >= start && t < end;
}

/**
 * Bitemporal pick: assertion must cover both the *event* time (valid)
 * and the *knowledge* time (what we believed then).
 */
export function evaluateRule(
  rule: RuleDocument,
  opts: { eventDate: string; knowledgeDate: string },
): EvaluationResult {
  const eventT = Date.parse(opts.eventDate);
  const knowledgeT = Date.parse(opts.knowledgeDate);
  if (Number.isNaN(eventT) || Number.isNaN(knowledgeT)) {
    return { status: 'not_applicable', reason: 'Invalid event or knowledge date' };
  }

  const matches = rule.assertions.filter(
    (a) =>
      inRange(eventT, a.valid_from, a.valid_to) &&
      inRange(knowledgeT, a.knowledge_from, a.knowledge_to),
  );

  if (!matches.length) {
    return {
      status: 'not_applicable',
      reason: `No assertion covers event=${opts.eventDate} knowledge=${opts.knowledgeDate}`,
    };
  }

  // Prefer latest knowledge_from among matches (most recent belief)
  matches.sort(
    (a, b) => Date.parse(b.knowledge_from) - Date.parse(a.knowledge_from),
  );
  const chosen = matches[0];

  if (chosen.params?.vacated === true) {
    return {
      status: 'not_applicable',
      reason:
        chosen.note ??
        `Per the assertion recorded ${chosen.knowledge_from}, this rule was never in force.`,
    };
  }

  return {
    status: 'applicable',
    assertionId: chosen.id,
    params: chosen.params ?? {},
    note: chosen.note,
  };
}

/** Calendar-day deadline from received_at (no inference — attestation field). */
export function deadlineFromReceived(
  receivedAt: string | null | undefined,
  calendarDays: number,
): { due: string } | { error: string } {
  if (!receivedAt) {
    return {
      error:
        'received_at required — will not infer from send date (CFPB attestation gate)',
    };
  }
  const start = Date.parse(receivedAt);
  if (Number.isNaN(start)) return { error: 'Invalid received_at' };
  const due = new Date(start);
  due.setUTCDate(due.getUTCDate() + calendarDays);
  return { due: due.toISOString().slice(0, 10) };
}
