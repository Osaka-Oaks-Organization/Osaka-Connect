/**
 * Dispute Letter Generator
 * 
 * Generates fact-specific dispute letters based on CFPB templates and FCRA rules.
 * 
 * Complies with:
 * - Fair Credit Reporting Act (FCRA) 15 U.S.C. § 1681
 * - Regulation V (12 CFR Part 1022)
 * - CFPB Sample Letters
 * - FTC Dispute Guidelines
 * 
 * IMPORTANT: This generates DRAFT letters that users must review and modify.
 * Never auto-send disputes. Users must attest to factual accuracy.
 */

export type DisputeRecipientType = 'credit_bureau' | 'furnisher';
export type DisputeIssueType =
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
  | 'paid_account_reported_unpaid'
  | 'incorrect_credit_limit'
  | 'incorrect_account_status';

export type RequestedAction =
  | 'investigate'
  | 'correct'
  | 'delete_if_unverifiable'
  | 'mark_as_disputed'
  | 'update_status';

export interface DisputeLetterInput {
  recipientType: DisputeRecipientType;
  
  // Consumer information
  consumerName: string;
  consumerAddress: string;
  consumerPhone?: string;
  consumerEmail?: string;
  
  // Report information
  reportBureau?: 'Equifax' | 'Experian' | 'TransUnion';
  reportDate?: string;
  reportNumber?: string;
  
  // Account information
  accountName: string; // e.g. "Capital One Credit Card"
  maskedAccountNumber: string; // e.g. "****4821"
  
  // Dispute details
  issueType: DisputeIssueType;
  disputedField: string; // e.g. "payment_status", "balance", "account_status"
  reportedValue: string; // What the report says
  consumerClaimedValue?: string; // What it should be
  factualExplanation: string; // User's explanation
  
  // Action requested
  requestedAction: RequestedAction;
  
  // Supporting evidence
  supportingDocuments: string[]; // List of enclosed documents
  
  // Date
  letterDate?: string;
}

export interface DisputeLetterOutput {
  letterText: string;
  subject: string;
  recipientAddress?: string;
  enclosures: string[];
  mailingInstructions: string;
  trackingRecommendations: string;
  legalBasis: string[];
}

export class DisputeLetterGenerator {
  /**
   * Generate a fact-specific dispute letter
   */
  static generate(input: DisputeLetterInput): DisputeLetterOutput {
    const recipientAddress = this.getRecipientAddress(input.recipientType, input.reportBureau);
    const subject = this.generateSubject(input);
    const letterText = this.generateLetterText(input);
    const legalBasis = this.getLegalBasis(input.issueType);
    
    return {
      letterText,
      subject,
      recipientAddress,
      enclosures: input.supportingDocuments,
      mailingInstructions: this.getMailingInstructions(input.recipientType),
      trackingRecommendations: this.getTrackingRecommendations(),
      legalBasis,
    };
  }
  
  private static generateLetterText(input: DisputeLetterInput): string {
    const date = input.letterDate || new Date().toLocaleDateString('en-US', {
      year: 'numeric',
      month: 'long',
      day: 'numeric',
    });
    
    const sections: string[] = [];
    
    // Header
    sections.push(`${input.consumerName}`);
    sections.push(input.consumerAddress);
    if (input.consumerPhone) sections.push(input.consumerPhone);
    if (input.consumerEmail) sections.push(input.consumerEmail);
    sections.push('');
    sections.push(date);
    sections.push('');
    
    // Recipient
    if (input.recipientType === 'credit_bureau' && input.reportBureau) {
      sections.push(this.getBureauName(input.reportBureau));
      sections.push(this.getBureauDisputeAddress(input.reportBureau));
    } else {
      sections.push(input.accountName);
      sections.push('[Complete furnisher address]');
    }
    sections.push('');
    
    // Subject
    sections.push(`RE: Dispute of Information in Credit Report`);
    if (input.reportNumber) {
      sections.push(`Report Number: ${input.reportNumber}`);
    }
    if (input.reportDate) {
      sections.push(`Report Date: ${input.reportDate}`);
    }
    sections.push('');
    
    // Salutation
    sections.push('To Whom It May Concern:');
    sections.push('');
    
    // Introduction
    sections.push(this.getIntroduction(input.recipientType));
    sections.push('');
    
    // Account identification
    sections.push(`Account: ${input.accountName}`);
    sections.push(`Account Number: ${input.maskedAccountNumber}`);
    sections.push('');
    
    // Disputed information
    sections.push(this.getDisputeDescription(input));
    sections.push('');
    
    // Factual explanation
    sections.push(input.factualExplanation);
    sections.push('');
    
    // Supporting evidence
    if (input.supportingDocuments.length > 0) {
      sections.push('I am enclosing the following documents to support my dispute:');
      for (const doc of input.supportingDocuments) {
        sections.push(`  • ${doc}`);
      }
      sections.push('');
    }
    
    // Requested action
    sections.push(this.getRequestedAction(input));
    sections.push('');
    
    // Legal rights
    sections.push(this.getLegalRightsStatement(input.recipientType));
    sections.push('');
    
    // Closing
    sections.push('Please send me written confirmation of your investigation and any corrections made.');
    sections.push('');
    sections.push('Sincerely,');
    sections.push('');
    sections.push('');
    sections.push(input.consumerName);
    
    // Enclosures
    if (input.supportingDocuments.length > 0) {
      sections.push('');
      sections.push('Enclosures:');
      for (const doc of input.supportingDocuments) {
        sections.push(`  ${doc}`);
      }
    }
    
    return sections.join('\n');
  }
  
  private static generateSubject(input: DisputeLetterInput): string {
    return `Dispute - ${input.accountName} - ${input.disputedField}`;
  }
  
  private static getIntroduction(recipientType: DisputeRecipientType): string {
    if (recipientType === 'credit_bureau') {
      return 'I am writing to dispute information in my credit report. Under the Fair Credit Reporting Act, I have the right to request that you investigate and correct inaccurate or incomplete information.';
    } else {
      return 'I am writing to dispute information you have furnished to credit reporting agencies about my account. Under federal law, you are required to investigate direct disputes and correct inaccurate information.';
    }
  }
  
  private static getDisputeDescription(input: DisputeLetterInput): string {
    const descriptions: Record<DisputeIssueType, string> = {
      account_not_recognized: `I do not recognize this account. The report shows ${input.disputedField} as "${input.reportedValue}".`,
      incorrect_balance: `The reported balance is incorrect. The report shows $${input.reportedValue}, but the correct balance is $${input.consumerClaimedValue || '[correct amount]'}.`,
      incorrect_payment_status: `The payment status is incorrect. The report shows "${input.reportedValue}", but the correct status is "${input.consumerClaimedValue || '[correct status]'}".`,
      incorrect_open_date: `The account open date is incorrect. The report shows ${input.reportedValue}, but the account was opened on ${input.consumerClaimedValue || '[correct date]'}.`,
      incorrect_late_payment: `The late payment notation is incorrect. The report shows a late payment in ${input.reportedValue}, but this payment was made on time.`,
      duplicate_account: `This account appears to be a duplicate of another account in my report. Both show similar information and may be reporting the same debt twice.`,
      account_not_mine: `This account does not belong to me. I have never had an account with ${input.accountName}.`,
      identity_theft: `This account is the result of identity theft. I did not open or authorize this account.`,
      obsolete_information: `This negative information is obsolete and should be removed. The date of first delinquency was more than seven years ago.`,
      incorrect_personal_information: `My personal information is incorrect. The report shows "${input.reportedValue}", but the correct information is "${input.consumerClaimedValue}".`,
      closed_account_reported_open: `This account is reported as open, but it was closed on ${input.consumerClaimedValue || '[closure date]'}.`,
      paid_account_reported_unpaid: `This account is reported as unpaid, but it was paid in full on ${input.consumerClaimedValue || '[payment date]'}.`,
      incorrect_credit_limit: `The credit limit is incorrect. The report shows $${input.reportedValue}, but the actual limit is $${input.consumerClaimedValue}.`,
      incorrect_account_status: `The account status is incorrect. The report shows "${input.reportedValue}", but the correct status is "${input.consumerClaimedValue}".`,
    };
    
    return descriptions[input.issueType] || `The ${input.disputedField} is incorrect.`;
  }
  
  private static getRequestedAction(input: DisputeLetterInput): string {
    const actions: Record<RequestedAction, string> = {
      investigate: 'Please investigate this matter and correct the information if it is found to be inaccurate.',
      correct: 'Please correct this information in my credit file and notify the other credit bureaus of the correction.',
      delete_if_unverifiable: 'If you cannot verify the accuracy of this information, please delete it from my credit report as required by the Fair Credit Reporting Act.',
      mark_as_disputed: 'Please mark this item as disputed in my credit report while your investigation is pending.',
      update_status: 'Please update this account to reflect the correct status.',
    };
    
    return actions[input.requestedAction] || 'Please investigate and correct this information.';
  }
  
  private static getLegalRightsStatement(recipientType: DisputeRecipientType): string {
    if (recipientType === 'credit_bureau') {
      return 'Under 15 U.S.C. § 1681i(a), you must conduct a reasonable investigation and complete your review within 30 days. If you cannot verify the information, it must be deleted.';
    } else {
      return 'Under 12 CFR § 1022.43, you must conduct a reasonable investigation of direct disputes about account liability, terms, payment status, balance, account dates, and account ownership.';
    }
  }
  
  private static getLegalBasis(issueType: DisputeIssueType): string[] {
    const basis: string[] = [
      'Fair Credit Reporting Act (15 U.S.C. § 1681)',
      'Regulation V (12 CFR Part 1022)',
    ];
    
    const specific: Record<DisputeIssueType, string[]> = {
      account_not_recognized: ['§ 1681e(b) - Maximum possible accuracy'],
      incorrect_balance: ['§ 1681e(b) - Maximum possible accuracy'],
      incorrect_payment_status: ['§ 1681e(b) - Maximum possible accuracy', '§ 1022.43 - Direct disputes'],
      incorrect_open_date: ['§ 1681e(b) - Maximum possible accuracy'],
      incorrect_late_payment: ['§ 1681e(b) - Maximum possible accuracy', '§ 1022.43 - Direct disputes'],
      duplicate_account: ['§ 1681e(b) - Maximum possible accuracy'],
      account_not_mine: ['§ 1681e(b) - Maximum possible accuracy'],
      identity_theft: ['§ 1681c-2 - Identity theft protections'],
      obsolete_information: ['§ 1681c - Obsolete information (7-year rule)'],
      incorrect_personal_information: ['§ 1681e(b) - Maximum possible accuracy'],
      closed_account_reported_open: ['§ 1681e(b) - Maximum possible accuracy', '§ 1022.43 - Account status'],
      paid_account_reported_unpaid: ['§ 1681e(b) - Maximum possible accuracy', '§ 1022.43 - Payment status'],
      incorrect_credit_limit: ['§ 1022.43 - Account terms'],
      incorrect_account_status: ['§ 1022.43 - Account status'],
    };
    
    return [...basis, ...(specific[issueType] || [])];
  }
  
  private static getMailingInstructions(recipientType: DisputeRecipientType): string {
    return `
MAILING INSTRUCTIONS:

1. Print this letter and sign it in ink
2. Make copies of all supporting documents (do not send originals)
3. Keep a copy of the letter and all enclosures for your records
4. Send via USPS Certified Mail with Return Receipt Requested
5. Keep the certified mail receipt and return receipt
6. Track the delivery date

${recipientType === 'credit_bureau' ? 'Credit bureaus must respond within 30 days of receiving your dispute.' : 'Furnishers typically respond within 30 days.'}

Cost: Approximately $7-10 for certified mail with return receipt.
    `.trim();
  }
  
  private static getTrackingRecommendations(): string {
    return `
TRACKING RECOMMENDATIONS:

1. Note the date you mailed the letter
2. Save the certified mail tracking number
3. When the return receipt arrives, file it with your copy
4. Set a calendar reminder for 30 days from delivery
5. If no response in 30 days, follow up in writing
6. Document all responses in a dispute log
7. If the bureau or furnisher fails to investigate or correct verified errors, you may have legal remedies

For additional help, visit:
- CFPB: consumerfinance.gov/ask-cfpb
- FTC: consumer.ftc.gov/articles/disputing-errors-credit-reports
    `.trim();
  }
  
  private static getBureauName(bureau: 'Equifax' | 'Experian' | 'TransUnion'): string {
    const names: Record<string, string> = {
      Equifax: 'Equifax Information Services LLC',
      Experian: 'Experian',
      TransUnion: 'TransUnion LLC',
    };
    return names[bureau] || bureau;
  }
  
  private static getBureauDisputeAddress(bureau: 'Equifax' | 'Experian' | 'TransUnion'): string {
    const addresses: Record<string, string> = {
      Equifax: 'P.O. Box 740256\nAtlanta, GA 30374',
      Experian: 'P.O. Box 4500\nAllen, TX 75013',
      TransUnion: 'P.O. Box 2000\nChester, PA 19016',
    };
    return addresses[bureau] || '[Complete bureau address]';
  }
  
  private static getRecipientAddress(
    recipientType: DisputeRecipientType,
    bureau?: 'Equifax' | 'Experian' | 'TransUnion'
  ): string {
    if (recipientType === 'credit_bureau' && bureau) {
      return this.getBureauDisputeAddress(bureau);
    }
    return '[Complete furnisher dispute address]';
  }
}
