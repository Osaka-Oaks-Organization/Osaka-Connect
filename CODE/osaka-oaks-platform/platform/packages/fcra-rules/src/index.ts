export * from './types';
export * from './loader';
export * from './evaluate';

import { defaultRulesDir, loadRulesFromDir } from './loader';
import type { RuleDocument } from './types';

/** Load all shipped FCRA / Reg V rule YAML documents. */
export function loadBundledRules(): RuleDocument[] {
  return loadRulesFromDir(defaultRulesDir());
}
