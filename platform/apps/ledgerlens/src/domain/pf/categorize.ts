import { classifyDescription } from '../../engine/categorize';
import { slugFromEngineCode } from './categories';
import { cleanMerchant, merchantMatchKey } from './merchant';
import { firstMatchingRule, type CategoryRuleSpec, type RuleSet } from './rules';

const MERCHANT_CATEGORY: Record<string, string> = {
  STARBUCKS: 'coffee_shops',
  'BLUE BOTTLE COFFEE': 'coffee_shops',
  NETFLIX: 'subscriptions',
  SPOTIFY: 'subscriptions',
  HULU: 'subscriptions',
  COSTCO: 'groceries',
  'WHOLE FOODS': 'groceries',
  "TRADER JOE'S": 'groceries',
  'TRADER JOES': 'groceries',
};

export type CategorySource = 'provider' | 'rule' | 'model' | 'user' | 'none';

export type MerchantMemory = {
  matchKey: string;
  categorySlug: string;
};

export type ClassifyInput = {
  merchantRaw: string;
  amount: number;
  accountType?: string;
  /** Aggregator / statement-engine default, if any. */
  providerCategorySlug?: string | null;
  /** Existing source on a re-sync. User always wins. */
  existingSource?: CategorySource | null;
  existingCategorySlug?: string | null;
  counterAccountOwn?: boolean;
};

export type ClassifyResult = {
  merchantClean: string;
  categorySlug: string;
  categorySource: CategorySource;
  isTransfer: boolean;
  appliedRuleId?: string;
};

/**
 * Two-stage categorize, then user training.
 * Re-sync never overwrites category_source=user.
 */
export function classifyLine(
  input: ClassifyInput,
  opts: {
    userRules?: CategoryRuleSpec[];
    memory?: MerchantMemory[];
  } = {},
): ClassifyResult {
  const merchantClean = cleanMerchant(input.merchantRaw);
  const key = merchantMatchKey(input.merchantRaw);

  if (input.existingSource === 'user' && input.existingCategorySlug) {
    return {
      merchantClean,
      categorySlug: input.existingCategorySlug,
      categorySource: 'user',
      isTransfer: input.existingCategorySlug === 'internal_transfer',
    };
  }

  const remembered = opts.memory?.find((m) => m.matchKey === key);
  if (remembered) {
    return {
      merchantClean,
      categorySlug: remembered.categorySlug,
      categorySource: 'user',
      isTransfer: remembered.categorySlug === 'internal_transfer',
    };
  }

  const hit = firstMatchingRule(opts.userRules ?? [], {
    merchantRaw: input.merchantRaw,
    merchantClean,
    amount: input.amount,
    accountType: input.accountType,
    counterAccountOwn: input.counterAccountOwn,
  });
  if (hit) {
    return applySet(merchantClean, hit.set, 'rule', hit.id);
  }

  const hinted = MERCHANT_CATEGORY[key];
  if (hinted) {
    return {
      merchantClean,
      categorySlug: hinted,
      categorySource: 'rule',
      isTransfer: hinted === 'internal_transfer',
    };
  }

  const cents = Math.round(input.amount * 100);
  const engine = classifyDescription(input.merchantRaw, cents, 'unknown');
  if (engine.layer === 'rule' && engine.code !== 'uncategorized') {
    const slug = slugFromEngineCode(engine.code);
    return {
      merchantClean,
      categorySlug: slug,
      categorySource: 'rule',
      isTransfer: engine.kind === 'transfer' || slug === 'internal_transfer',
    };
  }

  if (input.providerCategorySlug) {
    return {
      merchantClean,
      categorySlug: input.providerCategorySlug,
      categorySource: 'provider',
      isTransfer: input.providerCategorySlug === 'internal_transfer',
    };
  }

  return {
    merchantClean,
    categorySlug: 'uncategorized',
    categorySource: 'none',
    isTransfer: false,
  };
}

function applySet(
  merchantClean: string,
  set: RuleSet,
  source: CategorySource,
  ruleId?: string,
): ClassifyResult {
  const slug = set.category
    ? set.category.toLowerCase().replace(/[^a-z0-9]+/g, '_').replace(/^_|_$/g, '')
    : 'uncategorized';
  const isTransfer = Boolean(set.is_transfer) || slug === 'internal_transfer';
  return {
    merchantClean,
    categorySlug: slug || 'uncategorized',
    categorySource: source,
    isTransfer,
    appliedRuleId: ruleId,
  };
}

export function rememberOverride(
  merchantRaw: string,
  categorySlug: string,
): MerchantMemory {
  return { matchKey: merchantMatchKey(merchantRaw), categorySlug };
}
