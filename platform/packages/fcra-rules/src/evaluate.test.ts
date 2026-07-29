import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { describe, expect, it } from 'vitest';
import { evaluateRule, loadRuleYaml } from './index';

const rulesDir = join(__dirname, '../rules');

describe('fcra-rules', () => {
  it('loads §611 YAML', () => {
    const rule = loadRuleYaml(
      readFileSync(join(rulesDir, 'fcra-611.yaml'), 'utf8'),
    );
    expect(rule.id).toBe('fcra-611-reinvestigation');
    expect(rule.evidenceNeeded).toContain('dispute_received_at');
  });

  it('medical debt vacatur is bitemporal', () => {
    const rule = loadRuleYaml(
      readFileSync(join(rulesDir, 'regv-medical-debt.yaml'), 'utf8'),
    );
    const before = evaluateRule(rule, {
      eventDate: '2025-04-01',
      knowledgeDate: '2025-05-01',
    });
    expect(before.status).toBe('applicable');
    if (before.status === 'applicable') {
      expect(before.params.medical_debt_reportable).toBe(false);
    }

    const afterVacatur = evaluateRule(rule, {
      eventDate: '2025-04-01',
      knowledgeDate: '2026-07-23',
    });
    expect(afterVacatur.status).toBe('not_applicable');
  });

  it('rejects standard+deadline at parse', () => {
    expect(() =>
      loadRuleYaml(`
id: bad
citation: x
title: x
encodability: standard
kind: deadline
assertions:
  - id: a
    valid_from: "2020-01-01"
    valid_to: null
    knowledge_from: "2020-01-01"
    knowledge_to: null
    params: {}
evidenceNeeded:
  - something
`),
    ).toThrow(/standard cannot use kind:deadline/);
  });
});
