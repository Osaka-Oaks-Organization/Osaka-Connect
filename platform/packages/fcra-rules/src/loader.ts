import { readFileSync, readdirSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import YAML from 'yaml';
import { RuleDocumentSchema, type RuleAssertion, type RuleDocument } from './types';

/** Packaged YAML rules shipped next to this package. */
export function defaultRulesDir(): string {
  return join(dirname(fileURLToPath(import.meta.url)), '../rules');
}

function parseDate(iso: string): number {
  const t = Date.parse(iso);
  if (Number.isNaN(t)) throw new Error(`Invalid date: ${iso}`);
  return t;
}

/** Reject overlapping valid intervals for the same knowledge slice. */
export function validateAssertionHistory(assertions: RuleAssertion[]): void {
  const sorted = [...assertions].sort(
    (a, b) => parseDate(a.knowledge_from) - parseDate(b.knowledge_from),
  );
  for (let i = 0; i < sorted.length; i++) {
    for (let j = i + 1; j < sorted.length; j++) {
      const a = sorted[i];
      const b = sorted[j];
      const aEnd = a.knowledge_to ? parseDate(a.knowledge_to) : Number.POSITIVE_INFINITY;
      const bStart = parseDate(b.knowledge_from);
      if (bStart < aEnd) {
        // Allow non-overlapping valid_from ranges that share knowledge edges only at boundary
        if (bStart === aEnd) continue;
        throw new Error(
          `Overlapping knowledge intervals: ${a.id} and ${b.id}`,
        );
      }
    }
  }
}

export function loadRuleYaml(raw: string): RuleDocument {
  const parsed = YAML.parse(raw);
  const doc = RuleDocumentSchema.parse(parsed);
  validateAssertionHistory(doc.assertions);
  return doc;
}

export function loadRulesFromDir(dir: string): RuleDocument[] {
  const files = readdirSync(dir).filter((f) => f.endsWith('.yaml') || f.endsWith('.yml'));
  return files.map((f) => loadRuleYaml(readFileSync(join(dir, f), 'utf8')));
}
