import { Finding } from './types';
import { authorityStore } from './authority-store';

const BUREAU_ADDRESSES: Record<string, string> = {
  experian: 'Experian\nP.O. Box 4500\nAllen, TX 75013',
  equifax: 'Equifax Information Services LLC\nP.O. Box 740256\nAtlanta, GA 30374',
  transunion: 'TransUnion Consumer Solutions\nP.O. Box 2000\nChester, PA 19016'
};

const BANNED_PHRASES = [
  'violated',
  'violation of',
  'is illegal',
  'must be deleted',
  'you are required by law to delete',
  'guarantee',
  'will increase your score',
  'willful noncompliance',
  'i demand'
];

export interface DisputeItem {
  creditor: string;
  account_mask: string;
  field_disputed: string;
  reported_value: string;
  user_stated_value?: string;
  factual_basis: string;
  computed_note?: string;
  citations: string[];
  evidence: string[];
  requested_action?: string;
}

export interface LetterRequest {
  consumer_name: string;
  consumer_address: string;
  consumer_city_state_zip: string;
  report_number?: string;
  report_date?: string;
  recipient_key: 'experian' | 'equifax' | 'transunion';
  items: DisputeItem[];
  enclosures?: string[];
  letter_date?: Date;
}

export class LetterGateError extends Error {
  constructor(message: string) {
    super(message);
    this.name = 'LetterGateError';
  }
}

function gate(req: LetterRequest): void {
  const problems: string[] = [];

  if (!BUREAU_ADDRESSES[req.recipient_key]) {
    problems.push(`unknown recipient: ${req.recipient_key}`);
  }

  if (!req.items || req.items.length === 0) {
    problems.push('no items to dispute');
  }

  for (let i = 0; i < req.items.length; i++) {
    const it = req.items[i];
    if (!it.factual_basis || it.factual_basis.trim().length < 15) {
      problems.push(
        `item ${i + 1} (${it.creditor}): the consumer must state, in their own words, what is wrong and why. A computed observation is not a substitute.`
      );
    }

    if (!it.citations || it.citations.length === 0) {
      problems.push(`item ${i + 1}: no authority cited`);
    }

    const blob = [it.factual_basis, it.computed_note]
      .filter(Boolean)
      .join(' ')
      .toLowerCase();

    for (const phrase of BANNED_PHRASES) {
      if (blob.includes(phrase)) {
        problems.push(
          `item ${i + 1}: contains a legal conclusion ("${phrase}"). State the facts; let the reader draw conclusions.`
        );
      }
    }
  }

  if (problems.length > 0) {
    throw new LetterGateError('Letter blocked:\n  - ' + problems.join('\n  - '));
  }
}

export function generateDisputeLetter(req: LetterRequest): string {
  gate(req);

  const date = req.letter_date || new Date();
  const dateStr = date.toLocaleDateString('en-US', {
    month: 'long',
    day: 'numeric',
    year: 'numeric'
  });

  const lines: string[] = [];

  lines.push(req.consumer_name);
  lines.push(req.consumer_address);
  lines.push(req.consumer_city_state_zip);
  lines.push('');
  lines.push(dateStr);
  lines.push('');
  lines.push(BUREAU_ADDRESSES[req.recipient_key]);
  lines.push('');
  lines.push('Re: Dispute of inaccurate information in my credit file');
  if (req.report_number) {
    lines.push(`Report number: ${req.report_number}` + (req.report_date ? ` · Report date: ${req.report_date}` : ''));
  }
  lines.push('');
  lines.push('To whom it may concern:');
  lines.push('');
  lines.push(
    'I am writing to dispute information in my credit file. I have identified the item or items below and explained what I believe is inaccurate. I am requesting a reinvestigation under the Fair Credit Reporting Act, 15 U.S.C. § 1681i.'
  );
  lines.push('');

  for (let n = 0; n < req.items.length; n++) {
    const it = req.items[n];
    lines.push(`${n + 1}. ${it.creditor} — account ${it.account_mask}`);
    lines.push('');
    lines.push(`Item disputed: ${it.field_disputed}`);
    lines.push(`Currently reported as: ${it.reported_value}`);
    if (it.user_stated_value) {
      lines.push(`I believe the correct information is: ${it.user_stated_value}`);
    }
    lines.push(`Why I believe it is inaccurate: ${it.factual_basis}`);
    if (it.computed_note) {
      lines.push(`Also noted: ${it.computed_note}`);
    }
    lines.push(
      `Requested action: Please ${it.requested_action || 'reinvestigate and correct or delete if unverifiable'}.`
    );
    if (it.evidence && it.evidence.length > 0) {
      lines.push(`Enclosed in support: ${it.evidence.join('; ')}`);
    }
    if (it.citations && it.citations.length > 0) {
      lines.push(`Relevant authority: ${it.citations.join(', ')}`);
    }
    lines.push('');
  }

  lines.push(
    'Please reinvestigate these items and provide me with written results. If any item cannot be verified, please delete it and send me an updated copy of my file. Please also send me a description of the procedure used to determine the accuracy of the information.'
  );
  lines.push('');

  if (req.enclosures && req.enclosures.length > 0) {
    lines.push('Enclosures:');
    for (const enc of req.enclosures) {
      lines.push(`  • ${enc}`);
    }
    lines.push('');
  }

  lines.push('Sincerely,');
  lines.push('');
  lines.push('');
  lines.push('');
  lines.push(req.consumer_name);

  return lines.join('\n');
}

export function findingsToDisputeItems(findings: Finding[]): DisputeItem[] {
  const items: DisputeItem[] = [];

  for (const finding of findings) {
    if (!finding.letter_eligible) {
      continue;
    }

    const citations = finding.authority_ids.map(aid => {
      const auth = authorityStore.get(aid);
      return auth.citation;
    });

    items.push({
      creditor: finding.computed.creditor || 'Unknown Creditor',
      account_mask: finding.computed.account_mask || '****',
      field_disputed: finding.computed.field_disputed || 'Account information',
      reported_value: finding.computed.reported_value || 'See report',
      user_stated_value: finding.computed.user_stated_value,
      factual_basis: finding.computed.factual_basis || '',
      computed_note: finding.headline,
      citations,
      evidence: finding.evidence_needed,
      requested_action: 'reinvestigate and correct or delete if unverifiable'
    });
  }

  return items;
}
