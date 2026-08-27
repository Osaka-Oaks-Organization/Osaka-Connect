/**
 * Dispute basis taxonomy + evidence gate + letter assembly.
 * Port of engine/app/letters/{basis,generator}.py
 */

export type EvidenceKind =
  | 'transaction'
  | 'statement_field'
  | 'reconciliation'
  | 'consumer_attestation'
  | 'identity_theft_report'
  | 'court_record'
  | 'payoff_letter';

export type DisputeRoute = 'cra' | 'furnisher' | 'both';

export type Basis = {
  key: string;
  label: string;
  requires: EvidenceKind[];
  provisions: string[];
  route: DisputeRoute;
  needsAttestation?: boolean;
  guidance: string;
};

export const BASES: Record<string, Basis> = {
  balance_incorrect: {
    key: 'balance_incorrect',
    label: 'Reported balance does not match the statement',
    requires: ['statement_field', 'reconciliation'],
    provisions: ['fcra_dispute_cra', 'fcra_furnisher_duties'],
    route: 'both',
    guidance:
      'Cite the closing balance from the statement header and attach the reconciled ledger.',
  },
  payment_not_credited: {
    key: 'payment_not_credited',
    label: 'Payment made but reported late or missing',
    requires: ['transaction'],
    provisions: ['fcra_dispute_cra', 'fcra_furnisher_duties'],
    route: 'both',
    guidance: 'Attach the debit showing date and amount.',
  },
  credit_limit_misreported: {
    key: 'credit_limit_misreported',
    label: 'Credit limit reported incorrectly or omitted',
    requires: ['statement_field'],
    provisions: ['fcra_dispute_cra', 'fcra_furnisher_duties'],
    route: 'both',
    guidance: 'Under-reported limits inflate utilization. Provable from the statement header.',
  },
  duplicate_tradeline: {
    key: 'duplicate_tradeline',
    label: 'Same debt reported more than once',
    requires: ['statement_field'],
    provisions: ['fcra_dispute_cra'],
    route: 'cra',
    guidance: 'Common after a charge-off is sold.',
  },
  obsolete: {
    key: 'obsolete',
    label: 'Item past the reporting period',
    requires: ['statement_field'],
    provisions: ['fcra_obsolete', 'fcra_dispute_cra'],
    route: 'cra',
    guidance: 'Establish the start date before asserting obsolescence.',
  },
  paid_but_reported_open: {
    key: 'paid_but_reported_open',
    label: 'Account satisfied but still reported as owing',
    requires: ['transaction', 'payoff_letter'],
    provisions: ['fcra_dispute_cra', 'fcra_furnisher_duties'],
    route: 'both',
    guidance: 'Requires payoff documentation plus the payment transaction.',
  },
  not_mine: {
    key: 'not_mine',
    label: 'Account does not belong to the consumer',
    requires: ['consumer_attestation'],
    provisions: ['fcra_dispute_cra'],
    route: 'cra',
    needsAttestation: true,
    guidance:
      'Requires a signed attestation. Do not use this for an account the consumer recognizes.',
  },
  identity_theft: {
    key: 'identity_theft',
    label: 'Account resulted from identity theft',
    requires: ['identity_theft_report', 'consumer_attestation'],
    provisions: ['fcra_identity_theft_block'],
    route: 'cra',
    needsAttestation: true,
    guidance: 'Requires a genuine identity theft report. Never offer as a fallback.',
  },
};

export const REFUSED: Record<string, string> = {
  '609_no_contract':
    "The '609 letter' demanding deletion for want of a signed contract. 15 USC 1681g is a file-disclosure right and says nothing of the kind.",
  dispute_everything:
    'Bulk disputing every tradeline regardless of accuracy. Triggers frivolous determinations under 1681i(a)(3).',
  cpn_or_sweep:
    "Credit privacy numbers, file segregation, or 'credit sweeps'. Fraud under 1679b(a)(3).",
};

export type Claim = {
  basisKey: string;
  tradelineId: string;
  creditor: string;
  accountLast4?: string | null;
  assertedFact: string;
  evidenceIds: Partial<Record<EvidenceKind, number[]>>;
};

export class EvidenceError extends Error {
  constructor(message: string) {
    super(message);
    this.name = 'EvidenceError';
  }
}

export function validateClaim(claim: Claim): Basis {
  if (claim.basisKey in REFUSED) {
    throw new EvidenceError(`basis '${claim.basisKey}' is refused: ${REFUSED[claim.basisKey]}`);
  }
  const basis = BASES[claim.basisKey];
  if (!basis) throw new EvidenceError(`unknown basis '${claim.basisKey}'`);

  const missing = basis.requires.filter((k) => !claim.evidenceIds[k]?.length);
  if (missing.length) {
    throw new EvidenceError(
      `'${basis.label}' requires evidence of kind(s) ${JSON.stringify(missing)}; none linked.`,
    );
  }
  if (basis.needsAttestation && !claim.evidenceIds.consumer_attestation?.length) {
    throw new EvidenceError(`'${basis.label}' requires a signed consumer attestation on file`);
  }
  if (!claim.assertedFact.trim()) {
    throw new EvidenceError('asserted_fact must state what specifically is wrong');
  }
  return basis;
}

export const TEMPLATE_VERSION = '2026.08.1';

export type LetterConsumer = {
  fullName: string;
  addressLines: string[];
  cityStateZip: string;
  ssnLast4?: string | null;
};

export type LetterRecipient = {
  name: string;
  addressLines: string[];
  cityStateZip: string;
  kind: DisputeRoute;
};

export type Letter = {
  body: string;
  corpusVersion: string;
  templateVersion: string;
  claimKeys: string[];
  evidenceManifest: string[];
  enclosures: string[];
  responseDue: string;
};

const CRA_DEMAND = `I dispute the following information in my file. I have identified each item, stated the specific basis for the dispute, and enclosed documentation supporting it.

{claims}

Under 15 U.S.C. § 1681i(a)(1), please conduct a reinvestigation of each item above. Under § 1681i(a)(2), please forward to the furnisher all relevant information I have provided, including the enclosed documents.

If an item cannot be verified, § 1681i(a)(5)(A) requires that it be deleted or modified. If any item is later reinserted, § 1681i(a)(5)(B) requires written notice to me within five business days.

Under § 1681i(a)(7), I request a description of the procedure used to determine the accuracy of each item, including the business name, address, and telephone number of any furnisher contacted.

Please send me an updated copy of my file when the reinvestigation is complete.`;

const FURNISHER_DEMAND = `I am submitting a direct dispute under 12 C.F.R. § 1022.43 concerning information you furnish about the account below.

{claims}

This submission identifies the specific information disputed, explains the basis for the dispute, and encloses supporting documentation as required.

Under 15 U.S.C. § 1681s-2(b), please investigate, review all information enclosed, and report the results to each consumer reporting agency to which you furnished this information. If the information is found inaccurate or incomplete, § 1681s-2(b)(1)(D)–(E) requires that you correct it with every such agency.

Under § 1681s-2(a)(3), if you continue to furnish this information while the dispute is pending, please report it as disputed by the consumer.`;

function renderClaim(i: number, claim: Claim, basis: Basis): string {
  let ident = claim.creditor;
  if (claim.accountLast4) ident += `, account ending ${claim.accountLast4}`;
  return `${i}. ${ident}\n   Disputed: ${basis.label}\n   Basis: ${claim.assertedFact}\n   Enclosure: Exhibit ${String.fromCharCode(64 + i)}`;
}

export function generateLetter(
  consumer: LetterConsumer,
  recipient: LetterRecipient,
  claims: Claim[],
  corpusVersion: string,
  today = new Date(),
  narrative?: string | null,
): Letter {
  if (!claims.length) throw new Error('no claims');
  const validated = claims.map((c) => ({ claim: c, basis: validateClaim(c) }));

  for (const { basis } of validated) {
    if (recipient.kind === 'cra' && basis.route === 'furnisher') {
      throw new Error(`'${basis.label}' is a direct dispute; send it to the furnisher`);
    }
  }

  const rendered = validated
    .map(({ claim, basis }, i) => renderClaim(i + 1, claim, basis))
    .join('\n\n');
  const demand = (recipient.kind === 'cra' ? CRA_DEMAND : FURNISHER_DEMAND).replace(
    '{claims}',
    rendered,
  );

  const due = new Date(today);
  due.setDate(due.getDate() + 30);

  const head = [
    consumer.fullName,
    ...consumer.addressLines,
    consumer.cityStateZip,
    '',
    today.toLocaleDateString('en-US', { month: 'long', day: 'numeric', year: 'numeric' }),
    '',
    recipient.name,
    ...recipient.addressLines,
    recipient.cityStateZip,
    '',
    `Re: Dispute of inaccurate information — ${consumer.fullName}`,
  ];
  if (consumer.ssnLast4) head.push(`    SSN ending ${consumer.ssnLast4}`);

  const parts = [...head, '', 'To whom it may concern:', ''];
  if (narrative?.trim()) parts.push(narrative.trim(), '');
  parts.push(demand, '', 'Sincerely,', '', '', consumer.fullName);

  const manifest: string[] = [];
  const enclosures: string[] = [];
  validated.forEach(({ claim }, i) => {
    for (const [kind, ids] of Object.entries(claim.evidenceIds)) {
      for (const eid of ids ?? []) manifest.push(`${kind}:${eid}`);
    }
    enclosures.push(
      `Exhibit ${String.fromCharCode(65 + i)} — supporting documentation for item ${i + 1}`,
    );
  });
  enclosures.push('Copy of government-issued identification', 'Proof of current address');

  return {
    body: parts.join('\n'),
    corpusVersion,
    templateVersion: TEMPLATE_VERSION,
    claimKeys: claims.map((c) => c.basisKey),
    evidenceManifest: manifest,
    enclosures,
    responseDue: due.toISOString().slice(0, 10),
  };
}

export function acceptNarrative(text: string | null | undefined): string | null {
  if (!text || text.includes('INSUFFICIENT_EVIDENCE')) return null;
  const banned = [
    'U.S.C.',
    'USC',
    'C.F.R.',
    'CFR',
    '§',
    'within 30 days',
    'must delete',
    'required by law',
    'FCRA',
  ];
  const lower = text.toLowerCase();
  if (banned.some((b) => lower.includes(b.toLowerCase()))) return null;
  return text.trim();
}
