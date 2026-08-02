/**
 * Credit-report domain: tradelines, potential issues, health metrics.
 * Potential issues are review candidates — never labeled legal violations from OCR alone.
 */

import {
  estimateFromLiabilities,
  type CreditEstimate,
  type LiabilityAccount,
  type LiabilityKind,
} from '@platform/credit-score';

export type CreditBureau = 'equifax' | 'experian' | 'transunion' | 'unknown';

export type PotentialIssue =
  | 'account_not_recognized'
  | 'incorrect_balance'
  | 'incorrect_payment_status'
  | 'incorrect_open_date'
  | 'incorrect_late_payment'
  | 'duplicate_account'
  | 'account_not_mine'
  | 'identity_theft'
  | 'obsolete_information'
  | 'incorrect_personal_information'
  | 'closed_account_reported_open'
  | 'paid_account_reported_unpaid';

export type PaymentHistoryEntry = {
  period: string;
  status: string;
};

export type Tradeline = {
  id: string;
  bureau: CreditBureau;
  creditorName: string;
  accountNumberMasked: string;
  accountType: string;
  openedDate?: string;
  closedDate?: string;
  lastReportedDate?: string;
  /** Reported date of first delinquency (DOFD), as printed by the bureau. */
  dateOfFirstDelinquency?: string;
  /** Reported last activity/payment date, used only for factual comparisons. */
  lastActivityDate?: string;
  balance?: number;
  creditLimit?: number;
  highBalance?: number;
  monthlyPayment?: number;
  pastDueAmount?: number;
  paymentStatus?: string;
  accountStatus?: string;
  paymentHistory: PaymentHistoryEntry[];
  remarks: string[];
  confidence: number;
  sourceSnippet: string;
};

export type PotentialIssueFinding = {
  id: string;
  tradelineId: string;
  type: PotentialIssue;
  explanation: string;
  plainLanguageLaw: string;
  citation: string;
  requiresUserFacts: boolean;
};

/** @deprecated alias — prefer PotentialIssueFinding */
export type ReviewCandidate = PotentialIssueFinding;

export type CreditProfileMetrics = {
  totalAccounts: number;
  openAccounts: number;
  revolvingBalance: number;
  revolvingLimit: number;
  utilizationOverall: number;
  late30Count: number;
  late60Count: number;
  late90PlusCount: number;
  collectionCount: number;
  chargeOffCount: number;
  oldestAccountAgeMonths: number | null;
  averageAccountAgeMonths: number | null;
  hardInquiries6Months: number;
  installmentAccounts: number;
  revolvingAccounts: number;
  mortgageAccounts: number;
  reportCompleteness: number;
};

export type ParsedCreditReport = {
  bureau: CreditBureau;
  reportDate: string | null;
  tradelines: Tradeline[];
  inquiries: Array<{ creditor: string; date?: string; kind: string }>;
  metrics: CreditProfileMetrics;
  potentialIssues: PotentialIssueFinding[];
  /** @deprecated use potentialIssues */
  reviewCandidates: PotentialIssueFinding[];
  warnings: string[];
};

export type CreditReportAnalysis = ParsedCreditReport & {
  estimate: CreditEstimate;
  disclaimer: string;
};

function uid(): string {
  return crypto.randomUUID();
}

function parseMoney(raw: string | undefined): number | undefined {
  if (!raw) return undefined;
  const n = Number(raw.replace(/[$,\s]/g, ''));
  return Number.isFinite(n) ? n : undefined;
}

export function detectBureau(text: string, filename?: string): CreditBureau {
  const blob = `${filename ?? ''}\n${text.slice(0, 4000)}`.toLowerCase();
  if (blob.includes('equifax')) return 'equifax';
  if (blob.includes('experian')) return 'experian';
  if (blob.includes('transunion') || blob.includes('trans union')) return 'transunion';
  return 'unknown';
}

function inferAccountType(blob: string): string {
  const t = blob.toLowerCase();
  if (/mortgage|real estate/.test(t)) return 'mortgage';
  if (/auto|vehicle/.test(t)) return 'auto';
  if (/student|education/.test(t)) return 'student';
  if (/collection/.test(t)) return 'collection';
  if (/installment/.test(t)) return 'installment';
  if (/revolving|credit card|charge card/.test(t)) return 'revolving';
  return 'unknown';
}

const ACCOUNT_ANCHOR =
  /Account\s*(?:Number|#|No\.?)(?:\s+ending\s+in)?|Acct\.?\s*(?:Number|#|No\.?)/i;

/**
 * Adobe / OCR often emits Label on one line and the value on the next.
 * Collapse those pairs so Label: value matchers work reliably.
 */
export function normalizeCreditReportText(text: string): string {
  const labels = [
    'Account\\s*Number(?:\\s+ending\\s+in)?',
    'Account\\s*#',
    'Account\\s*No\\.?',
    'Acct\\.?\\s*No\\.?',
    'Account\\s*Name',
    'Creditor(?:\\s*Name)?',
    'Furnisher',
    'Account\\s*Type',
    'Portfolio\\s*Type',
    'Balance',
    'Amount\\s*Owed',
    'Credit\\s*Limit\\s*/\\s*High\\s*Credit',
    'Credit\\s*Limit',
    'High\\s*Credit',
    'High\\s*Balance',
    'Payment\\s*Status',
    'Account\\s*Status',
    'Status',
    'Date\\s*Opened',
    'Opened',
    'Date\\s*Closed',
    'Closed',
    'Date\\s*(?:Reported|Updated)',
    'Last\\s*Reported',
    'Date\\s*of\\s*First\\s*Delinquency',
    'First\\s*Delinquency',
    'DOFD',
    'Date\\s*of\\s*Last\\s*Activity',
    'Last\\s*Activity',
    'Last\\s*Payment',
    'Past\\s*Due',
    'Amount\\s*Past\\s*Due',
    'Monthly\\s*Payment',
  ];
  const labelOnly = new RegExp(`^(?:${labels.join('|')})\\s*:?\\s*$`, 'i');
  const lines = text.replace(/\r\n/g, '\n').split('\n');
  const out: string[] = [];
  for (let i = 0; i < lines.length; i++) {
    const line = lines[i].trim();
    if (!line) {
      out.push('');
      continue;
    }
    if (labelOnly.test(line) && i + 1 < lines.length) {
      const next = lines[i + 1].trim();
      if (next && !labelOnly.test(next)) {
        out.push(`${line.replace(/:\s*$/, '')}: ${next}`);
        i += 1;
        continue;
      }
    }
    const same = line.match(
      /^(Account\s*(?:Number|#|No\.?)(?:\s+ending\s+in)?|Acct\.?\s*(?:Number|#|No\.?))\s+(.+)$/i,
    );
    if (same && !line.includes(':')) {
      out.push(`${same[1]}: ${same[2]}`);
      continue;
    }
    out.push(line);
  }
  return out.join('\n');
}

function field(block: string, labels: string[]): string | undefined {
  const joined = labels.join('|');
  const sameLine = block.match(
    new RegExp(`(?:^|\\n)[ \\t]*(?:${joined})[ \\t]*:[ \\t]*([^\\n]+)`, 'i'),
  )?.[1];
  if (sameLine?.trim()) return sameLine.trim().replace(/\s{2,}.*$/, '').trim();

  const nextLine = block.match(
    new RegExp(`(?:^|\\n)[ \\t]*(?:${joined})[ \\t]*:?[ \\t]*\\n[ \\t]*([^\\n]+)`, 'i'),
  )?.[1];
  return nextLine?.trim();
}

/**
 * Split credit-report text into account-ish blocks.
 */
function extractAccountBlocks(text: string): string[] {
  const normalized = normalizeCreditReportText(text);
  const parts = normalized.split(
    /(?=Account\s*(?:Number|#|No\.?)(?:\s+ending\s+in)?\s*:|Acct\.?\s*(?:Number|#|No\.?)\s*:)/i,
  );
  const blocks: string[] = [];
  for (const part of parts) {
    if (!ACCOUNT_ANCHOR.test(part)) continue;
    if (!/Account\s*(?:Number|#|No\.?)(?:\s+ending\s+in)?\s*:\s*\S|Acct\.?\s*(?:Number|#|No\.?)\s*:\s*\S/i.test(part)) {
      continue;
    }
    const idx = normalized.indexOf(part);
    const before = normalized.slice(Math.max(0, idx - 160), idx);
    const nameLine =
      before
        .split('\n')
        .map((l) => l.trim())
        .filter(Boolean)
        .pop() ?? '';
    blocks.push(`${nameLine}\n${part}`.trim());
  }
  return blocks;
}

function parseBlock(block: string, bureau: CreditBureau): Tradeline | null {
  const accountNumber = field(block, [
    'Account\\s*Number(?:\\s+ending\\s+in)?',
    'Account\\s*#',
    'Account\\s*No\\.?',
    'Acct\\.?\\s*No\\.?',
  ]);
  if (!accountNumber) return null;
  if (/inquir|report|page|total/i.test(accountNumber) && !/[xX*]{2,}|\d{3,}/.test(accountNumber)) {
    return null;
  }

  const lines = block
    .split('\n')
    .map((l) => l.trim())
    .filter(Boolean);
  let creditorName =
    field(block, ['Creditor(?:\\s*Name)?', 'Account\\s*Name', 'Furnisher']) ??
    lines.find(
      (l) =>
        !ACCOUNT_ANCHOR.test(l) &&
        !/^(balance|credit\s*limit|payment|status|type|date|opened|closed|high\s*credit)/i.test(
          l,
        ) &&
        /^[A-Za-z0-9]/.test(l) &&
        l.length >= 3 &&
        l.length < 80,
    ) ??
    'Unknown creditor';

  creditorName = creditorName.replace(/\s+/g, ' ').replace(/:$/, '').trim();

  const balance = parseMoney(field(block, ['Balance', 'Amount\\s*Owed']));
  const creditLimit = parseMoney(
    field(block, [
      'Credit\\s*Limit\\s*/\\s*High\\s*Credit',
      'Credit\\s*Limit',
      'High\\s*Credit',
      'High\\s*Balance',
      'Limit',
    ]),
  );
  const accountType =
    field(block, ['Account\\s*Type', 'Portfolio\\s*Type', 'Type']) ?? inferAccountType(block);
  const paymentStatus = field(block, ['Payment\\s*Status', 'Account\\s*Status', 'Status']);
  const openedDate = field(block, ['Date\\s*Opened', 'Opened']);
  const closedDate = field(block, ['Date\\s*Closed', 'Closed']);
  const lastReportedDate = field(block, ['Date\\s*(?:Reported|Updated)', 'Last\\s*Reported']);
  const dateOfFirstDelinquency = field(block, [
    'Date\\s*of\\s*First\\s*Delinquency',
    'First\\s*Delinquency',
    'DOFD',
  ]);
  const lastActivityDate = field(block, [
    'Date\\s*of\\s*Last\\s*Activity',
    'Last\\s*Activity',
    'Last\\s*Payment',
  ]);
  const pastDueAmount = parseMoney(field(block, ['Past\\s*Due', 'Amount\\s*Past\\s*Due']));
  const monthlyPayment = parseMoney(field(block, ['Monthly\\s*Payment']));

  const remarks: string[] = [];
  if (/collection/i.test(block)) remarks.push('collection');
  if (/charge[\s-]?off/i.test(block)) remarks.push('charge_off');
  if (/late|delinquent|30\s*days|60\s*days|90\s*days/i.test(block)) {
    remarks.push('late_history');
  }

  return {
    id: uid(),
    bureau,
    creditorName,
    accountNumberMasked: accountNumber.replace(/[^\dxX*-]/gi, ''),
    accountType: inferAccountType(accountType + ' ' + block),
    openedDate,
    closedDate,
    lastReportedDate,
    dateOfFirstDelinquency,
    lastActivityDate,
    balance,
    creditLimit,
    monthlyPayment,
    pastDueAmount,
    accountStatus: paymentStatus,
    paymentStatus,
    paymentHistory: [],
    remarks,
    confidence: creditLimit != null && balance != null ? 0.78 : 0.6,
    sourceSnippet: block.replace(/\s+/g, ' ').trim().slice(0, 280),
  };
}

/**
 * Heuristic tradeline extraction from OCR / native PDF text.
 */
export function parseTradelinesFromText(text: string, filename?: string): ParsedCreditReport {
  const normalized = normalizeCreditReportText(text);
  const bureau = detectBureau(normalized, filename);
  const warnings: string[] = [];
  const tradelines: Tradeline[] = [];

  const reportDate =
    normalized.match(
      /(?:Report\s+Date|Date\s+of\s+Report|Generated)[:\s]+(\d{1,2}[\/\-]\d{1,2}[\/\-]\d{2,4}|\w+\s+\d{1,2},\s+\d{4})/i,
    )?.[1] ?? null;

  for (const block of extractAccountBlocks(normalized)) {
    const t = parseBlock(block, bureau);
    if (t) tradelines.push(t);
  }

  if (tradelines.length === 0) {
    warnings.push(
      'No tradelines detected. Confirm this is a credit-report PDF and that text/OCR extracted account sections.',
    );
    if (text.replace(/\s+/g, '').length < 200) {
      warnings.push(
        'Extracted text is nearly empty — this PDF is likely a scan. Adobe OCR must finish before accounts can be read.',
      );
    }
  }

  const inquiries: ParsedCreditReport['inquiries'] = [];
  const inqRe =
    /(?:Inquiry|Hard\s*Inquiry)[:\s]+([A-Z0-9][A-Z0-9 &'.,/-]{2,40})(?:[\s,]+(\d{1,2}[\/\-]\d{1,2}[\/\-]\d{2,4}))?/gi;
  let m: RegExpExecArray | null;
  while ((m = inqRe.exec(text)) !== null) {
    inquiries.push({
      creditor: m[1].trim(),
      date: m[2],
      kind: 'hard',
    });
  }

  const metrics = buildMetrics(tradelines, inquiries);
  const potentialIssues = detectPotentialIssues(tradelines);

  return {
    bureau,
    reportDate,
    tradelines,
    inquiries: inquiries.slice(0, 40),
    metrics,
    potentialIssues,
    reviewCandidates: potentialIssues,
    warnings,
  };
}

/**
 * Full analysis used by PDF extract + Credit workspace.
 * Educational estimate only — never labeled as an official score.
 */
export function analyzeCreditReport(text: string, filename?: string): CreditReportAnalysis {
  const parsed = parseTradelinesFromText(text, filename);
  const accounts = tradelinesToLiabilities(parsed.tradelines);
  const estimate = estimateFromLiabilities(
    accounts.length
      ? accounts
      : [
          {
            id: 'empty',
            name: 'No tradelines',
            kind: 'other',
            balance: 0,
            limit: null,
          },
        ],
  );
  const disclaimer =
    'LedgerLens Credit Health Estimate — not a FICO Score, VantageScore, or official bureau score. Potential issues are review candidates, not legal findings.';

  return {
    ...parsed,
    estimate: {
      ...estimate,
      disclaimer,
    },
    disclaimer,
  };
}

export function buildMetrics(
  tradelines: Tradeline[],
  inquiries: ParsedCreditReport['inquiries'],
): CreditProfileMetrics {
  const revolving = tradelines.filter((t) => /revolving|credit.?card/i.test(t.accountType));
  const revolvingBalance = revolving.reduce((s, t) => s + (t.balance ?? 0), 0);
  const revolvingLimit = revolving.reduce((s, t) => s + (t.creditLimit ?? 0), 0);
  const openAccounts = tradelines.filter(
    (t) => !t.closedDate && !/closed/i.test(t.accountStatus ?? ''),
  ).length;

  let late30 = 0;
  let late60 = 0;
  let late90 = 0;
  for (const t of tradelines) {
    const blob = `${t.paymentStatus ?? ''} ${t.remarks.join(' ')} ${t.sourceSnippet}`;
    if (/90|120|150|180/.test(blob) && /late|days/i.test(blob)) late90 += 1;
    else if (/60/.test(blob) && /late|days/i.test(blob)) late60 += 1;
    else if (/30/.test(blob) && /late|days/i.test(blob)) late30 += 1;
    else if (t.remarks.includes('late_history')) late30 += 1;
  }

  const fields = tradelines.flatMap((t) => [
    t.creditorName,
    t.balance,
    t.creditLimit,
    t.accountStatus,
    t.openedDate,
  ]);
  const filled = fields.filter((v) => v != null && v !== '').length;

  return {
    totalAccounts: tradelines.length,
    openAccounts,
    revolvingBalance,
    revolvingLimit,
    utilizationOverall: revolvingLimit > 0 ? revolvingBalance / revolvingLimit : 0,
    late30Count: late30,
    late60Count: late60,
    late90PlusCount: late90,
    collectionCount: tradelines.filter(
      (t) => t.remarks.includes('collection') || /collection/i.test(t.accountType),
    ).length,
    chargeOffCount: tradelines.filter((t) => t.remarks.includes('charge_off')).length,
    oldestAccountAgeMonths: null,
    averageAccountAgeMonths: null,
    hardInquiries6Months: inquiries.filter((i) => i.kind === 'hard').length,
    installmentAccounts: tradelines.filter((t) => /installment|auto|student/i.test(t.accountType))
      .length,
    revolvingAccounts: revolving.length,
    mortgageAccounts: tradelines.filter((t) => /mortgage/i.test(t.accountType)).length,
    reportCompleteness: fields.length ? filled / fields.length : 0,
  };
}

/** Flag review candidates — never assert legal violations from OCR alone. */
export function detectPotentialIssues(tradelines: Tradeline[]): PotentialIssueFinding[] {
  const out: PotentialIssueFinding[] = [];
  const byKey = new Map<string, Tradeline[]>();

  for (const t of tradelines) {
    const key = `${t.creditorName.toLowerCase()}|${t.accountNumberMasked.slice(-4)}`;
    const list = byKey.get(key) ?? [];
    list.push(t);
    byKey.set(key, list);

    if (t.closedDate && t.accountStatus && /open|current|active/i.test(t.accountStatus)) {
      out.push({
        id: uid(),
        tradelineId: t.id,
        type: 'closed_account_reported_open',
        explanation: `${t.creditorName} shows a closed date but status still looks open/active.`,
        plainLanguageLaw:
          'This issue may qualify for a dispute with the credit-reporting company or the furnisher if the status is inaccurate. Review closure proof before sending.',
        citation: 'FCRA §611 / Reg V §1022.43 (direct disputes — status & dates)',
        requiresUserFacts: true,
      });
    }

    if ((t.pastDueAmount ?? 0) > 0 && (t.balance ?? 0) === 0) {
      out.push({
        id: uid(),
        tradelineId: t.id,
        type: 'paid_account_reported_unpaid',
        explanation: `${t.creditorName} shows past-due amount while balance is $0 — verify payoff timing.`,
        plainLanguageLaw:
          'Payment status and balance disputes are common furnisher direct-dispute topics. Confirm with statements before disputing.',
        citation: 'Reg V §1022.43 (balance / payment status)',
        requiresUserFacts: true,
      });
    }
  }

  for (const [, group] of byKey) {
    if (group.length < 2) continue;
    out.push({
      id: uid(),
      tradelineId: group[0].id,
      type: 'duplicate_account',
      explanation: `Possible duplicate tradelines for ${group[0].creditorName} (×${group.length}).`,
      plainLanguageLaw:
        'Duplicate reporting can be disputed even when the underlying debt is real. Compare creditor, account ending, open date, and balance.',
      citation: 'FCRA §611; CFPB credit report dispute guidance',
      requiresUserFacts: true,
    });
  }

  return out.slice(0, 25);
}

export function tradelinesToLiabilities(tradelines: Tradeline[]): LiabilityAccount[] {
  return tradelines.map((t) => {
    let kind: LiabilityKind = 'other';
    if (/mortgage/i.test(t.accountType)) kind = 'mortgage';
    else if (/student/i.test(t.accountType)) kind = 'student';
    else if (/auto/i.test(t.accountType)) kind = 'auto';
    else if (/revolving|credit/i.test(t.accountType)) kind = 'credit_card';
    else if (/installment/i.test(t.accountType)) kind = 'personal';

    return {
      id: t.id,
      name: t.creditorName,
      kind,
      balance: t.balance ?? 0,
      limit:
        t.creditLimit ?? (kind === 'credit_card' ? Math.max((t.balance ?? 0) * 2, 1000) : null),
      pastDue: (t.pastDueAmount ?? 0) > 0 || /late|delinquent/i.test(t.paymentStatus ?? ''),
      ageMonths: null,
      isNew: false,
    };
  });
}

export function debtsToLiabilities(
  debts: Array<{
    id: string;
    name: string;
    balance: number;
    aprAnnual: number;
  }>,
): LiabilityAccount[] {
  return debts.map((d) => {
    const revolving = /card|visa|mastercard|amex|revolving/i.test(d.name);
    return {
      id: d.id,
      name: d.name,
      kind: revolving ? ('credit_card' as const) : ('personal' as const),
      balance: d.balance,
      limit: revolving ? Math.max(d.balance * 1.25, d.balance + 500) : null,
      apr: d.aprAnnual,
      pastDue: false,
      ageMonths: 24,
      isNew: false,
    };
  });
}

export const ISSUE_LABELS: Record<PotentialIssue, string> = {
  account_not_recognized: 'Account not recognized',
  incorrect_balance: 'Incorrect balance',
  incorrect_payment_status: 'Incorrect payment status',
  incorrect_open_date: 'Incorrect open date',
  incorrect_late_payment: 'Incorrect late payment',
  duplicate_account: 'Possible duplicate account',
  account_not_mine: 'Account not mine',
  identity_theft: 'Identity theft (user-confirmed)',
  obsolete_information: 'Possibly obsolete information',
  incorrect_personal_information: 'Incorrect personal information',
  closed_account_reported_open: 'Closed account reported open',
  paid_account_reported_unpaid: 'Paid account reported unpaid',
};
