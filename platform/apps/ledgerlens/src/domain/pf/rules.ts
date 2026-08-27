export type RuleMatch = {
  merchant_contains?: string;
  merchant_regex?: string;
  amount_lt?: number;
  amount_gt?: number;
  amount_eq?: number;
  account_type?: string;
  counter_account?: 'own';
};

export type RuleSet = {
  category?: string;
  is_transfer?: boolean;
  merchant_clean_strip_prefix?: boolean;
};

export type CategoryRuleSpec = {
  id?: string;
  priority?: number;
  match: RuleMatch;
  set: RuleSet;
};

export type RuleInput = {
  merchantRaw: string;
  merchantClean: string;
  /** Signed dollars (negative = outflow). */
  amount: number;
  accountType?: string;
  counterAccountOwn?: boolean;
};

function haystack(input: RuleInput): string {
  return `${input.merchantRaw} ${input.merchantClean}`.toUpperCase();
}

export function ruleMatches(rule: CategoryRuleSpec, input: RuleInput): boolean {
  const m = rule.match;
  const text = haystack(input);
  if (m.merchant_contains && !text.includes(m.merchant_contains.toUpperCase())) {
    return false;
  }
  if (m.merchant_regex) {
    try {
      if (!new RegExp(m.merchant_regex, 'i').test(`${input.merchantRaw} ${input.merchantClean}`)) {
        return false;
      }
    } catch {
      return false;
    }
  }
  if (m.amount_lt != null && !(Math.abs(input.amount) < m.amount_lt)) return false;
  if (m.amount_gt != null && !(Math.abs(input.amount) > m.amount_gt)) return false;
  if (m.amount_eq != null && Math.abs(Math.abs(input.amount) - m.amount_eq) > 0.009) {
    return false;
  }
  if (m.account_type && input.accountType !== m.account_type) return false;
  if (m.counter_account === 'own' && !input.counterAccountOwn) return false;
  return true;
}

/** User-editable rules, top-down, first match wins. */
export function firstMatchingRule(
  rules: CategoryRuleSpec[],
  input: RuleInput,
): CategoryRuleSpec | null {
  const ordered = [...rules].sort((a, b) => (b.priority ?? 0) - (a.priority ?? 0));
  for (const rule of ordered) {
    if (ruleMatches(rule, input)) return rule;
  }
  return null;
}
