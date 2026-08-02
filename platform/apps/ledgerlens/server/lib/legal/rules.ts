import { Rule, Tradeline, Fact } from './types';

function addDays(date: Date, days: number): Date {
  const result = new Date(date);
  result.setDate(result.getDate() + days);
  return result;
}

function _obsolete_collection(t: Tradeline, today: Date): Record<string, any> | null {
  const dofd = t.dofd;
  if (!dofd || !t.is_derogatory) {
    return null;
  }
  const end = addDays(dofd, 180 + 365 * 7 + 2);
  return {
    dofd: dofd.toISOString().split('T')[0],
    period_ends: end.toISOString().split('T')[0],
    elapsed: today > end,
    days_remaining: Math.floor((end.getTime() - today.getTime()) / (1000 * 60 * 60 * 24))
  };
}

function _obsolete_bankruptcy(t: Tradeline, today: Date): Record<string, any> | null {
  if (t.record_type !== 'bankruptcy' || !t.filed_on) {
    return null;
  }
  const end = addDays(t.filed_on, 365 * 10 + 3);
  return {
    filed_on: t.filed_on.toISOString().split('T')[0],
    period_ends: end.toISOString().split('T')[0],
    elapsed: today > end,
    days_remaining: Math.floor((end.getTime() - today.getTime()) / (1000 * 60 * 60 * 24))
  };
}

function _reaged(t: Tradeline, today: Date): Record<string, any> | null {
  const dofd = t.dofd;
  const last = t.last_activity;
  if (!dofd || !last || dofd <= last) {
    return null;
  }
  return {
    dofd: dofd.toISOString().split('T')[0],
    last_activity: last.toISOString().split('T')[0],
    gap_days: Math.floor((dofd.getTime() - last.getTime()) / (1000 * 60 * 60 * 24))
  };
}

function _cross_bureau(t: Tradeline, today: Date): Record<string, any> | null {
  const vals = t.bureau_values || {};
  const bureaus = Object.keys(vals);
  if (bureaus.length < 2) {
    return null;
  }

  const fields = ['balance', 'date_opened', 'dofd', 'status'] as const;
  const diffs: Record<string, any> = {};

  for (const field of fields) {
    const values = new Set<string>();
    for (const bureau of bureaus) {
      const val = vals[bureau][field];
      if (val !== undefined && val !== null) {
        values.add(String(val));
      }
    }
    if (values.size > 1) {
      diffs[field] = {};
      for (const bureau of bureaus) {
        diffs[field][bureau] = vals[bureau][field];
      }
    }
  }

  return Object.keys(diffs).length > 0 ? { differing_fields: diffs } : null;
}

function _utilization(t: Tradeline, today: Date): Record<string, any> | null {
  const lim = t.credit_limit;
  const bal = t.balance;
  if (!lim || bal === undefined || bal === null || lim <= 0) {
    return null;
  }
  const u = Math.round((bal / lim) * 1000) / 10;
  return u >= 30 ? { utilization_pct: u, balance: bal, limit: lim } : null;
}

export const RULES: Rule[] = [
  {
    code: 'FCRA_OBSOLETE_COLLECTION',
    topic: 'obsolescence',
    authority_ids: ['usc-15-1681c-a-4', 'usc-15-1681c-c-1', 'usc-15-1681i-a-1-A'],
    required_facts: [
      {
        key: 'dofd_correct',
        label: 'The date of first delinquency shown is correct',
        asserted: true,
        evidence_prompt: 'Any statement or letter showing when the account first went delinquent'
      }
    ],
    evaluate: _obsolete_collection,
    headline: (c) => c.elapsed
      ? `The reporting period computed from the date of first delinquency (${c.dofd}) ended on ${c.period_ends}.`
      : `The reporting period computed from this date of first delinquency runs until ${c.period_ends} (${c.days_remaining} days remaining).`,
    evidence: [
      'Copy of the credit report page showing the account',
      'Anything showing the actual first-delinquency date'
    ],
    rule_version: '1.0.0',
    reviewed_by_counsel: false
  },
  {
    code: 'FCRA_OBSOLETE_BANKRUPTCY',
    topic: 'obsolescence',
    authority_ids: ['usc-15-1681c-a-1', 'usc-15-1681i-a-1-A'],
    required_facts: [
      {
        key: 'filing_date_correct',
        label: 'The filing date shown is correct',
        asserted: true,
        evidence_prompt: 'Bankruptcy docket sheet or discharge order'
      }
    ],
    evaluate: _obsolete_bankruptcy,
    headline: (c) => c.elapsed
      ? `The 10-year period from the filing date (${c.filed_on}) ended on ${c.period_ends}.`
      : `The 10-year period runs until ${c.period_ends}.`,
    evidence: ['Court docket showing the filing date'],
    rule_version: '1.0.0',
    reviewed_by_counsel: false
  },
  {
    code: 'FCRA_POSSIBLE_REAGING',
    topic: 'accuracy',
    authority_ids: ['usc-15-1681e-b', 'usc-15-1681s2-b', 'cfr-12-1022-43'],
    required_facts: [
      {
        key: 'account_is_mine',
        label: 'This is your account',
        asserted: true
      },
      {
        key: 'actual_dofd',
        label: 'The date the account actually first went delinquent',
        asserted: true,
        evidence_prompt: 'Earliest statement or notice showing the delinquency'
      }
    ],
    evaluate: _reaged,
    headline: (c) =>
      `The reported date of first delinquency (${c.dofd}) is ${c.gap_days} days LATER than the reported date of last activity (${c.last_activity}). A first delinquency cannot postdate the last activity.`,
    evidence: [
      'Statements covering the period around the delinquency',
      'Any correspondence from the original creditor'
    ],
    rule_version: '1.0.0',
    reviewed_by_counsel: false
  },
  {
    code: 'FCRA_CROSS_BUREAU_DIFF',
    topic: 'accuracy',
    authority_ids: ['usc-15-1681e-b', 'usc-15-1681i-a-1-A'],
    required_facts: [
      {
        key: 'account_is_mine',
        label: 'This is your account',
        asserted: true
      }
    ],
    evaluate: _cross_bureau,
    headline: (c) => {
      const parts: string[] = [];
      for (const [field, bureauVals] of Object.entries(c.differing_fields)) {
        const valStr = Object.entries(bureauVals as Record<string, any>)
          .map(([b, v]) => `${b}=${v}`)
          .join(', ');
        parts.push(`${field}: ${valStr}`);
      }
      return 'The bureaus report different values for this account: ' + parts.join('; ');
    },
    evidence: ['Reports from each bureau showing the differing values'],
    rule_version: '1.0.0',
    reviewed_by_counsel: false
  },
  {
    code: 'EDU_UTILIZATION',
    topic: 'education',
    authority_ids: [],
    required_facts: [],
    evaluate: _utilization,
    headline: (c) =>
      `Reported balance is ${c.utilization_pct}% of the reported limit ($${c.balance.toFixed(2)} of $${c.limit.toFixed(2)}).`,
    evidence: [],
    rule_version: '1.0.0',
    reviewed_by_counsel: false
  }
];
