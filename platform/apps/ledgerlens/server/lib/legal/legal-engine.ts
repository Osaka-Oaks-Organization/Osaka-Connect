import { Finding, Tradeline, Rule } from './types';
import { RULES } from './rules';

export function evaluate(
  tradelines: Tradeline[],
  asserted: Record<string, Record<string, any>>,
  today?: Date
): Finding[] {
  const evalDate = today || new Date();
  const out: Finding[] = [];

  for (const t of tradelines) {
    const tid = t.id;
    for (const rule of RULES) {
      const computed = rule.evaluate(t, evalDate);
      if (!computed) {
        continue;
      }

      const have = asserted[tid] || {};
      const missing = rule.required_facts.filter(
        f => f.asserted && !(f.key in have)
      );

      const sev = !missing.length && rule.authority_ids.length
        ? 'actionable'
        : rule.authority_ids.length
        ? 'review'
        : 'info';

      out.push({
        rule_code: rule.code,
        tradeline_id: tid,
        headline: rule.headline(computed),
        computed,
        authority_ids: rule.authority_ids,
        missing_facts: missing,
        evidence_needed: rule.evidence,
        letter_eligible: !missing.length && rule.authority_ids.length > 0,
        severity: sev as 'info' | 'review' | 'actionable'
      });
    }
  }

  return out;
}

export { RULES } from './rules';
export { authorityStore } from './authority-store';
export { explain } from './explanations';
export * from './types';
