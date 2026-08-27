/**
 * Layered categorization. Cache → regex rules → uncategorized.
 * Port of engine/app/pipeline/categorize.py
 */

import { RULES_VERSION, SEED_RULES, type CategoryRule } from './rules';
import type { AccountType, CategoryKind } from './types';

export { RULES_VERSION };

export type Verdict = {
  code: string;
  kind: CategoryKind;
  layer: 'cache' | 'rule' | 'none';
  confidence: number;
};

export class Categorizer {
  private rules: CategoryRule[];
  private cache: Map<string, { code: string; kind: CategoryKind }>;

  constructor(
    rules: CategoryRule[] = SEED_RULES,
    merchantCache?: Record<string, { code: string; kind: CategoryKind }>,
  ) {
    this.rules = [...rules].sort((a, b) => b.priority - a.priority);
    this.cache = new Map(Object.entries(merchantCache ?? {}));
  }

  classify(
    descriptionNorm: string,
    amountCents: number,
    accountType: AccountType = 'unknown',
  ): Verdict {
    const cached = this.cache.get(descriptionNorm);
    if (cached) {
      return { ...cached, layer: 'cache', confidence: 0.97 };
    }

    for (const r of this.rules) {
      r.pattern.lastIndex = 0;
      if (!r.pattern.test(descriptionNorm)) continue;
      if (r.sign === 'credit' && amountCents <= 0) continue;
      if (r.sign === 'debit' && amountCents >= 0) continue;
      if (r.accountType && r.accountType !== accountType) continue;
      return {
        code: r.code,
        kind: r.kind,
        layer: 'rule',
        confidence: r.confidence,
      };
    }

    return { code: 'uncategorized', kind: 'unknown', layer: 'none', confidence: 0 };
  }

  learn(descriptionNorm: string, code: string, kind: CategoryKind): void {
    this.cache.set(descriptionNorm, { code, kind });
  }
}

const defaultCategorizer = new Categorizer();

export function classifyDescription(
  description: string,
  amountCents: number,
  accountType: AccountType = 'unknown',
): Verdict {
  return defaultCategorizer.classify(description, amountCents, accountType);
}
