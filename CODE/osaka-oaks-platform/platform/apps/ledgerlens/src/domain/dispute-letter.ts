/**
 * CFPB-style fact-specific dispute letter drafts.
 * Not a "609 letter" factory — requires user-attested facts.
 */

import type { PotentialIssue } from './credit-report';

export type DisputeRecipientType = 'credit_bureau' | 'furnisher';

export type DisputeRequestedAction =
  | 'investigate'
  | 'correct'
  | 'delete_if_unverifiable'
  | 'mark_as_disputed';

export type DisputeLetterInput = {
  recipientType: DisputeRecipientType;
  consumerName: string;
  consumerAddress: string;
  reportBureau: string;
  reportDate: string;
  accountName: string;
  maskedAccountNumber: string;
  disputedField: string;
  reportedValue: string;
  consumerClaimedValue?: string;
  factualExplanation: string;
  requestedAction: DisputeRequestedAction;
  supportingDocuments: string[];
  issue?: PotentialIssue;
  attestation: boolean;
};

export type DisputeLetterDraft = {
  subject: string;
  body: string;
  evidenceChecklist: string[];
  disclaimer: string;
  citationNote: string;
};

const ACTION_PHRASE: Record<DisputeRequestedAction, string> = {
  investigate: 'investigate this matter',
  correct: 'correct the inaccurate information',
  delete_if_unverifiable: 'delete the information if it cannot be verified',
  mark_as_disputed: 'mark the item as disputed while you investigate',
};

export function generateDisputeLetter(input: DisputeLetterInput): DisputeLetterDraft {
  if (!input.attestation) {
    throw new Error(
      'Attestation required: confirm the facts are accurate before generating a dispute draft.',
    );
  }
  if (!input.factualExplanation.trim()) {
    throw new Error('Add a factual explanation of what is wrong before generating a letter.');
  }

  const recipient =
    input.recipientType === 'credit_bureau'
      ? `${input.reportBureau || 'Credit reporting company'} dispute department`
      : `Furnisher / creditor for ${input.accountName}`;

  const claimed = input.consumerClaimedValue
    ? ` The correct information should be: ${input.consumerClaimedValue}.`
    : '';

  const evidence =
    input.supportingDocuments.length > 0
      ? `I am enclosing the following supporting documents: ${input.supportingDocuments.join(', ')}.`
      : 'I will enclose copies of supporting documents that verify my claim.';

  const body = [
    new Date().toLocaleDateString('en-US', {
      year: 'numeric',
      month: 'long',
      day: 'numeric',
    }),
    '',
    input.consumerName,
    input.consumerAddress,
    '',
    `Re: Dispute of information on my ${input.reportBureau || 'credit'} report dated ${input.reportDate || '[report date]'}`,
    '',
    `To ${recipient}:`,
    '',
    `I am writing to dispute the following information. Under the Fair Credit Reporting Act, I am requesting that you ${ACTION_PHRASE[input.requestedAction]}.`,
    '',
    `Account / furnisher: ${input.accountName}`,
    `Account ending: ${input.maskedAccountNumber || '****'}`,
    `Item disputed: ${input.disputedField}`,
    `Value currently reported: ${input.reportedValue}.${claimed}`,
    '',
    input.factualExplanation.trim(),
    '',
    evidence,
    '',
    'Please investigate and send me written results of your investigation, including any corrections made to my file.',
    '',
    'Sincerely,',
    '',
    input.consumerName,
  ].join('\n');

  return {
    subject: `Dispute — ${input.accountName} (${input.disputedField})`,
    body,
    evidenceChecklist: [
      'Copy of the credit report page showing the disputed item',
      ...input.supportingDocuments,
      'Keep copies of everything you send and note the date mailed',
      'Consider certified mail or another trackable method',
    ].filter(Boolean),
    disclaimer:
      'Educational draft only — not legal advice. Accurate negative information generally cannot be removed merely because it is harmful. Do not claim identity theft unless it occurred. Review every fact before sending.',
    citationNote:
      'Based on CFPB/FTC consumer dispute guidance and FCRA reinvestigation concepts (e.g. §611; Reg V §1022.43 for qualifying direct disputes). This app does not determine that a bureau or furnisher violated the law.',
  };
}
