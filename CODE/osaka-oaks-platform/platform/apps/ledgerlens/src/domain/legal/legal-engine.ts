/**
 * Law as code — three layers that never mix.
 *
 * LAYER 1 AUTHORITY   — verbatim corpus (JSON), content-hashed, immutable in-app
 * LAYER 2 RULE        — deterministic FINDING (observation), never a conclusion
 * LAYER 3 EXPLANATION — authored plain language, looked up by authority id
 *
 * Existing FCRA YAML rules stay in @platform/fcra-rules.
 * This module adds the corpus + explanation lookup + letter-facing helpers.
 */

import { createHash } from 'crypto';
import corpusJson from '@/data/legal-corpus.json';
import { AUTHORITY_EXPLANATIONS } from './explanations';

export type AuthorityRecord = {
  id: string;
  citation: string;
  heading: string;
  text: string;
  jurisdiction: string;
  authority_type: string;
  source_url: string;
  source_system: string;
  verbatim: boolean;
  effective_from?: string | null;
  popular_name?: string | null;
};

export type ExplainedAuthority = {
  id: string;
  citation: string;
  heading: string;
  plain: string | null;
  whenItMatters: string | null;
  explanationVersion: string | null;
  verbatimText: string | null;
  sourceUrl: string;
  contentHash: string;
};

export type AssertedFact = {
  key: string;
  label: string;
  evidencePrompt?: string;
};

export type LegalFinding = {
  ruleCode: string;
  tradelineId: string;
  /** Observation only — never "this is illegal" */
  headline: string;
  computed: Record<string, unknown>;
  authorityIds: string[];
  missingFacts: AssertedFact[];
  evidenceNeeded: string[];
  letterEligible: boolean;
  severity: 'info' | 'review' | 'actionable';
};

type CorpusFile = {
  corpus_version: string;
  pins: Record<string, unknown>;
  authorities: AuthorityRecord[];
};

const corpus = corpusJson as CorpusFile;

function contentHash(text: string): string {
  return createHash('sha256').update(text, 'utf8').digest('hex').slice(0, 16);
}

export function getCorpusMeta() {
  return {
    corpusVersion: corpus.corpus_version,
    pins: corpus.pins,
    authorityCount: corpus.authorities.length,
  };
}

export function getAuthority(id: string): AuthorityRecord | null {
  return corpus.authorities.find((a) => a.id === id) ?? null;
}

/** LAYER 3 lookup — never generate explanations at runtime. */
export function explainAuthorities(authorityIds: string[]): ExplainedAuthority[] {
  return authorityIds.map((id) => {
    const a = getAuthority(id);
    const e = AUTHORITY_EXPLANATIONS[id];
    return {
      id,
      citation: a?.citation ?? id,
      heading: a?.heading ?? '',
      plain: e?.plain ?? null,
      whenItMatters: e?.when_it_matters ?? null,
      explanationVersion: e?.version ?? null,
      verbatimText: a?.verbatim ? a.text : null,
      sourceUrl: a?.source_url ?? '',
      contentHash: a ? contentHash(a.text) : '',
    };
  });
}

/** Map common PotentialIssue citation strings → corpus authority ids. */
export function authorityIdsForCitation(citation: string): string[] {
  const c = citation.toLowerCase();
  const ids: string[] = [];
  if (/§?\s*611|1681i/.test(c)) ids.push('usc-15-1681i-a-1-A');
  if (/1022\.43|reg\s*v/.test(c)) ids.push('cfr-12-1022-43');
  if (/1681e|accuracy|maximum possible/.test(c)) ids.push('usc-15-1681e-b');
  if (/1681c|obsolete|seven.?year|7.?year/.test(c)) {
    ids.push('usc-15-1681c-a-4', 'usc-15-1681c-c-1');
  }
  if (/1681s-?2|furnisher/.test(c)) ids.push('usc-15-1681s2-b');
  return [...new Set(ids)];
}

export type TradelineInput = {
  id: string;
  dofd?: string | null; // ISO date
  lastActivity?: string | null;
  isDerogatory?: boolean;
  recordType?: string | null;
  filedOn?: string | null;
  creditLimit?: number | null;
  balance?: number | null;
};

function parseIso(d: string | null | undefined): Date | null {
  if (!d) return null;
  const isoMatch = /^(\d{4})-(\d{1,2})-(\d{1,2})/.exec(d.trim());
  if (isoMatch) return new Date(Date.UTC(+isoMatch[1], +isoMatch[2] - 1, +isoMatch[3]));
  const usMatch = /^(\d{1,2})[\/-](\d{1,2})[\/-](\d{2}|\d{4})$/.exec(d.trim());
  if (!usMatch) return null;
  const year = +usMatch[3] < 100 ? 2000 + +usMatch[3] : +usMatch[3];
  return new Date(Date.UTC(year, +usMatch[1] - 1, +usMatch[2]));
}

function addDays(d: Date, days: number): Date {
  const x = new Date(d.getTime());
  x.setUTCDate(x.getUTCDate() + days);
  return x;
}

function iso(d: Date): string {
  return d.toISOString().slice(0, 10);
}

/**
 * LAYER 2 sample rules — observations only.
 * Asserted facts gate letterEligible; findings still show when facts are missing.
 */
export function evaluateTradelines(
  tradelines: TradelineInput[],
  asserted: Record<string, Record<string, unknown>> = {},
  today = new Date(),
): LegalFinding[] {
  const out: LegalFinding[] = [];
  const todayUtc = new Date(
    Date.UTC(today.getUTCFullYear(), today.getUTCMonth(), today.getUTCDate()),
  );

  for (const t of tradelines) {
    const have = asserted[t.id] ?? {};

    // Obsolete collection clock
    const dofd = parseIso(t.dofd ?? undefined);
    if (dofd && t.isDerogatory) {
      const end = addDays(dofd, 180 + 365 * 7 + 2);
      const elapsed = todayUtc > end;
      const missing: AssertedFact[] = [];
      if (have.dofd_correct !== true) {
        missing.push({
          key: 'dofd_correct',
          label: 'The date of first delinquency shown is correct',
          evidencePrompt: 'Any statement or letter showing when the account first went delinquent',
        });
      }
      out.push({
        ruleCode: 'FCRA_OBSOLETE_COLLECTION',
        tradelineId: t.id,
        headline: elapsed
          ? `The reporting period computed from the date of first delinquency (${iso(dofd)}) ended on ${iso(end)}.`
          : `The reporting period computed from this date of first delinquency runs until ${iso(end)} (${Math.ceil((end.getTime() - todayUtc.getTime()) / 86400000)} days remaining).`,
        computed: {
          dofd: iso(dofd),
          periodEnds: iso(end),
          elapsed,
        },
        authorityIds: ['usc-15-1681c-a-4', 'usc-15-1681c-c-1', 'usc-15-1681i-a-1-A'],
        missingFacts: missing,
        evidenceNeeded: [
          'Copy of the credit report page showing the account',
          'Anything showing the actual first-delinquency date',
        ],
        letterEligible: missing.length === 0,
        severity: missing.length ? 'review' : 'actionable',
      });
    }

    // Possible re-aging
    const last = parseIso(t.lastActivity ?? undefined);
    if (dofd && last && dofd > last) {
      const missing: AssertedFact[] = [];
      if (have.account_is_mine !== true) {
        missing.push({ key: 'account_is_mine', label: 'This is your account' });
      }
      if (have.actual_dofd !== true) {
        missing.push({
          key: 'actual_dofd',
          label: 'The date the account actually first went delinquent',
          evidencePrompt: 'Earliest statement or notice showing the delinquency',
        });
      }
      const gap = Math.round((dofd.getTime() - last.getTime()) / 86400000);
      out.push({
        ruleCode: 'FCRA_POSSIBLE_REAGING',
        tradelineId: t.id,
        headline: `The reported date of first delinquency (${iso(dofd)}) is ${gap} days later than the reported date of last activity (${iso(last)}). A first delinquency cannot postdate the last activity.`,
        computed: { dofd: iso(dofd), lastActivity: iso(last), gapDays: gap },
        authorityIds: ['usc-15-1681e-b', 'usc-15-1681s2-b', 'cfr-12-1022-43'],
        missingFacts: missing,
        evidenceNeeded: [
          'Statements covering the period around the delinquency',
          'Any correspondence from the original creditor',
        ],
        letterEligible: missing.length === 0,
        severity: missing.length ? 'review' : 'actionable',
      });
    }

    // Utilization education (no letter)
    if (t.creditLimit && t.creditLimit > 0 && t.balance != null) {
      const pct = Math.round((Math.abs(t.balance) / t.creditLimit) * 1000) / 10;
      if (pct >= 30) {
        out.push({
          ruleCode: 'EDU_UTILIZATION',
          tradelineId: t.id,
          headline: `Reported balance is ${pct}% of the reported limit ($${Math.abs(t.balance).toFixed(2)} of $${t.creditLimit.toFixed(2)}).`,
          computed: { utilizationPct: pct, balance: t.balance, limit: t.creditLimit },
          authorityIds: [],
          missingFacts: [],
          evidenceNeeded: [],
          letterEligible: false,
          severity: 'info',
        });
      }
    }
  }

  return out;
}
