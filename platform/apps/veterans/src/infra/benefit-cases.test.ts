import { describe, expect, it } from 'vitest';
import { InMemoryBenefitCaseRepository } from '../infra/benefit-cases';

describe('InMemoryBenefitCaseRepository', () => {
  it('creates and lists cases by person_id only', async () => {
    const repo = new InMemoryBenefitCaseRepository();
    const a = await repo.createCase({
      person_id: 'person-a',
      case_type: 'claim',
      status: 'open',
      description: 'Claim A',
    });
    await repo.createCase({
      person_id: 'person-b',
      case_type: 'appeal',
      status: 'open',
      description: 'Claim B',
    });

    const list = await repo.getCasesByPerson('person-a');
    expect(list).toHaveLength(1);
    expect(list[0].case_id).toBe(a.case_id);
    expect(list[0].person_id).toBe('person-a');
  });

  it('updates status', async () => {
    const repo = new InMemoryBenefitCaseRepository();
    const created = await repo.createCase({
      person_id: 'person-a',
      case_type: 'eligibility',
      status: 'pending',
      description: 'Confirm',
    });
    const updated = await repo.updateCaseStatus(created.case_id, 'confirmed', {
      source: 'test',
    });
    expect(updated.status).toBe('confirmed');
    expect(updated.metadata.source).toBe('test');
  });
});
