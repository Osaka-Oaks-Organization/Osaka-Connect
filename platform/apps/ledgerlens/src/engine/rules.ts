import type { AccountType, CategoryKind } from './types';

export const RULES_VERSION = '2026.08.1';

export type CategoryRule = {
  code: string;
  kind: CategoryKind;
  pattern: RegExp;
  priority: number;
  confidence: number;
  sign?: 'credit' | 'debit';
  accountType?: AccountType;
};

/** Seed rules from engine/app/pipeline/seed_rules.yaml. Transfers beat income. */
export const SEED_RULES: CategoryRule[] = [
  {
    code: 'internal_transfer',
    kind: 'transfer',
    priority: 130,
    confidence: 0.9,
    pattern:
      /\b(TRANSFER ?(TO|FROM)|ONLINE ?TRANSFER|XFER|ZELLE ?(TO|FROM)? ?(SELF)?|TO ?SAVINGS|FROM ?CHECKING|OVERDRAFT ?PROTECT)\b/i,
  },
  {
    code: 'payroll',
    kind: 'income',
    sign: 'credit',
    priority: 120,
    confidence: 0.97,
    pattern:
      /\b(PAYROLL|DIR ?DEP|DIRECT ?DEP(OSIT)?|SALARY|ADP|GUSTO|PAYCHEX|WORKDAY|INTUIT PAYROLL)\b/i,
  },
  {
    code: 'self_employment',
    kind: 'income',
    sign: 'credit',
    priority: 110,
    confidence: 0.9,
    pattern:
      /\b(STRIPE|SQUARE|PAYPAL|VENMO|UPWORK|FIVERR|SHOPIFY|DOORDASH|UBER|LYFT|INSTACART)\b.*\b(PAYOUT|TRANSFER|DEPOSIT|EARNINGS)?\b/i,
  },
  {
    code: 'benefits',
    kind: 'income',
    sign: 'credit',
    priority: 110,
    confidence: 0.95,
    pattern:
      /\b(SSA|SOC(IAL)? SEC|VA BENEFIT|UNEMPLOY|EDD|IRS TREAS|TREAS 310|PENSION|ANNUITY)\b/i,
  },
  {
    code: 'rental_income',
    kind: 'income',
    sign: 'credit',
    priority: 100,
    confidence: 0.85,
    pattern: /\b(RENT (PMT|PAYMENT|RECEIVED)|TENANT|AIRBNB|VRBO)\b/i,
  },
  {
    code: 'collections',
    kind: 'debt_payment',
    sign: 'debit',
    priority: 99,
    confidence: 0.9,
    pattern:
      /\b(COLLECT(ION)?S?|PORTFOLIO ?RECOV|MIDLAND ?(CRED|FUND)|LVNV|ENHANCED ?RECOV|IC ?SYSTEM|CONVERGENT|ARS ?NATIONAL)\b/i,
  },
  {
    code: 'nsf_fee',
    kind: 'fee',
    sign: 'debit',
    priority: 98,
    confidence: 0.97,
    pattern:
      /\b(NSF|INSUFFICIENT ?FUNDS|OVERDRAFT|RETURNED ?ITEM|UNCOLLECTED ?FUNDS)\b/i,
  },
  {
    code: 'late_fee',
    kind: 'fee',
    sign: 'debit',
    priority: 97,
    confidence: 0.95,
    pattern: /\b(LATE ?(FEE|CHARGE|PAYMENT)|PAST ?DUE ?FEE|DELINQUEN)\b/i,
  },
  {
    code: 'mortgage_payment',
    kind: 'debt_payment',
    sign: 'debit',
    priority: 95,
    confidence: 0.95,
    pattern:
      /\b(MORTGAGE|MTG|LOANCARE|MR ?COOPER|ROCKET ?MTG|FREEDOM ?MTG|WELLS FARGO HOME|ESCROW)\b/i,
  },
  {
    code: 'auto_loan',
    kind: 'debt_payment',
    sign: 'debit',
    priority: 95,
    confidence: 0.93,
    pattern:
      /\b(AUTO ?(LOAN|PAY)|VEHICLE ?LOAN|ALLY ?FIN|CAPITAL ONE AUTO|TOYOTA ?FIN|HONDA ?FIN|FORD ?CRED|GM ?FIN|CARMAX|CARVANA)\b/i,
  },
  {
    code: 'student_loan',
    kind: 'debt_payment',
    sign: 'debit',
    priority: 95,
    confidence: 0.95,
    pattern:
      /\b(NELNET|MOHELA|SALLIE ?MAE|NAVIENT|GREAT ?LAKES|AIDVANTAGE|EDFINANCIAL|DEPT ?OF ?ED|STUDENT ?LOAN)\b/i,
  },
  {
    code: 'credit_card_payment',
    kind: 'debt_payment',
    sign: 'debit',
    priority: 90,
    confidence: 0.93,
    pattern:
      /\b(CHASE ?CARD|CARDMEMBER ?SERV|AMEX ?EPAYMENT|AMERICAN ?EXPRESS|DISCOVER ?E-?PAYMENT|CITI ?CARD|CAPITAL ?ONE ?(CRD|MOBILE)?|BARCLAYCARD|SYNCHRONY|COMENITY)\b/i,
  },
  {
    code: 'interest_charge',
    kind: 'fee',
    sign: 'debit',
    priority: 90,
    confidence: 0.95,
    pattern:
      /\b(INTEREST ?CHARGE(D)?|FINANCE ?CHARGE|PURCHASE ?INTEREST|CASH ?ADVANCE ?FEE)\b/i,
  },
  {
    code: 'bnpl',
    kind: 'debt_payment',
    sign: 'debit',
    priority: 88,
    confidence: 0.9,
    pattern: /\b(AFFIRM|KLARNA|AFTERPAY|SEZZLE|ZIP ?PAY|QUADPAY)\b/i,
  },
  {
    code: 'personal_loan',
    kind: 'debt_payment',
    sign: 'debit',
    priority: 85,
    confidence: 0.85,
    pattern:
      /\b(UPSTART|LENDING ?CLUB|SOFI|PROSPER|BEST ?EGG|AVANT|OPPLOANS|ONEMAIN)\b/i,
  },
  {
    code: 'bank_fee',
    kind: 'fee',
    sign: 'debit',
    priority: 80,
    confidence: 0.9,
    pattern:
      /\b(MONTHLY ?(MAINT|SERVICE) ?FEE|ATM ?FEE|FOREIGN ?TRANS|WIRE ?FEE|ANNUAL ?FEE)\b/i,
  },
  {
    code: 'housing',
    kind: 'expense',
    sign: 'debit',
    priority: 70,
    confidence: 0.85,
    pattern: /\b(RENT|LANDLORD|PROPERTY ?MGMT|HOA|APARTMENT)\b/i,
  },
  {
    code: 'utilities',
    kind: 'expense',
    sign: 'debit',
    priority: 65,
    confidence: 0.9,
    pattern:
      /\b(ELECTRIC|PG&?E|CON ?ED|WATER ?DEPT|GAS ?CO|COMCAST|XFINITY|SPECTRUM|VERIZON|AT&?T|T-?MOBILE)\b/i,
  },
  {
    code: 'insurance',
    kind: 'expense',
    sign: 'debit',
    priority: 65,
    confidence: 0.9,
    pattern:
      /\b(GEICO|STATE ?FARM|PROGRESSIVE|ALLSTATE|USAA|LIBERTY ?MUT|INSURANCE|PREMIUM)\b/i,
  },
  {
    code: 'medical',
    kind: 'expense',
    sign: 'debit',
    priority: 55,
    confidence: 0.85,
    pattern:
      /\b(CVS|WALGREENS|RITE ?AID|HOSPITAL|CLINIC|MEDICAL|DENTAL|PHARMACY|QUEST ?DIAG|LABCORP)\b/i,
  },
  {
    code: 'groceries',
    kind: 'expense',
    sign: 'debit',
    priority: 50,
    confidence: 0.85,
    pattern:
      /\b(SAFEWAY|KROGER|TRADER ?JOE|WHOLE ?FOODS|ALDI|PUBLIX|WEGMANS|COSTCO|WALMART ?(GROCERY|SUPERCENTER)|HEB)\b/i,
  },
  {
    code: 'transport',
    kind: 'expense',
    sign: 'debit',
    priority: 50,
    confidence: 0.8,
    pattern: /\b(SHELL|CHEVRON|EXXON|BP |ARCO|76 |UBER|LYFT|MTA|BART|PARKING|TOLL)\b/i,
  },
].sort((a, b) => b.priority - a.priority) as CategoryRule[];
