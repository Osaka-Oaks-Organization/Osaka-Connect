export type CategoryGroup =
  | 'income'
  | 'expense'
  | 'transfer'
  | 'debt'
  | 'fee';

export type SeedCategory = {
  slug: string;
  name: string;
  group: CategoryGroup;
};

/** Default chart of accounts — user-editable later, never encoded in bar color. */
export const SEED_CATEGORIES: SeedCategory[] = [
  { slug: 'paycheck', name: 'Paycheck', group: 'income' },
  { slug: 'benefits', name: 'Benefits', group: 'income' },
  { slug: 'other_income', name: 'Other income', group: 'income' },
  { slug: 'groceries', name: 'Groceries', group: 'expense' },
  { slug: 'coffee_shops', name: 'Coffee Shops', group: 'expense' },
  { slug: 'dining', name: 'Dining', group: 'expense' },
  { slug: 'transport', name: 'Transport', group: 'expense' },
  { slug: 'shopping', name: 'Shopping', group: 'expense' },
  { slug: 'bills', name: 'Bills & Utilities', group: 'expense' },
  { slug: 'subscriptions', name: 'Subscriptions', group: 'expense' },
  { slug: 'housing', name: 'Housing', group: 'expense' },
  { slug: 'healthcare', name: 'Healthcare', group: 'expense' },
  { slug: 'entertainment', name: 'Entertainment', group: 'expense' },
  { slug: 'fees', name: 'Fees', group: 'fee' },
  { slug: 'internal_transfer', name: 'Transfer', group: 'transfer' },
  { slug: 'credit_card_payment', name: 'Credit card payment', group: 'debt' },
  { slug: 'loan_payment', name: 'Loan payment', group: 'debt' },
  { slug: 'uncategorized', name: 'Uncategorized', group: 'expense' },
];

const ENGINE_CODE_TO_SLUG: Record<string, string> = {
  payroll: 'paycheck',
  self_employment: 'other_income',
  benefits: 'benefits',
  rental_income: 'other_income',
  groceries: 'groceries',
  internal_transfer: 'internal_transfer',
  nsf_fee: 'fees',
  late_fee: 'fees',
  collections: 'loan_payment',
};

export function slugFromEngineCode(code: string): string {
  return ENGINE_CODE_TO_SLUG[code] ?? (code === 'uncategorized' ? 'uncategorized' : code);
}
