/**
 * Loan Statement Types
 * Comprehensive type definitions for loan account parsing
 */

export interface LoanDetails {
  loanNumber?: string;
  lender?: string;
  borrower?: string;
  
  loanType?: string; // auto, personal, mortgage, student, etc.
  balanceType?: string; // principal, interest, escrow
  
  // Balances
  balance?: number; // Total remaining balance
  originalAmount?: number;
  outstandingPrincipalBalance?: number;
  outstandingInterestCharge?: number;
  outstandingFees?: number;
  totalOutstandingBalance?: number;
  
  // Rates and Charges
  interestRate?: number;
  apr?: number; // Annual Percentage Rate
  dailyPeriodicRate?: number;
  interestCharges?: number; // Interest charged this period
  
  // Payments
  monthlyPayment?: number;
  minimumPayment?: number;
  
  // Dates
  dueDate?: string;
  effectiveDates?: string[]; // Rate change dates
  
  statementDate?: string;
  statementPeriod?: { start: string; end: string };
  
  // Escrow (for mortgages)
  escrowBalance?: number;
  propertyTaxEscrow?: number;
  insuranceEscrow?: number;
  
  // Payoff details
  payoffAmount?: number;
  payoffGoodThrough?: string;
  
  confidence: number;
}

export interface LoanPaymentBreakdown {
  principal: number;
  interest: number;
  escrow?: number;
  fees?: number;
  lateFees?: number;
  total: number;
}

export interface LoanAmortizationSchedule {
  paymentNumber: number;
  paymentDate: string;
  principal: number;
  interest: number;
  totalPayment: number;
  remainingBalance: number;
}
