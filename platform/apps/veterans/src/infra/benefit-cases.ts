import { randomUUID } from 'crypto';
import type {
  BenefitCase,
  BenefitCaseRepository,
  CreateBenefitCaseInput,
} from '../domain/benefit-case';

/** In-memory BenefitCase store keyed by person_id (ADR-0004 app-data layer). */
export class InMemoryBenefitCaseRepository implements BenefitCaseRepository {
  private cases = new Map<string, BenefitCase>();

  async createCase(input: CreateBenefitCaseInput): Promise<BenefitCase> {
    const now = new Date();
    const row: BenefitCase = {
      case_id: randomUUID(),
      person_id: input.person_id,
      case_type: input.case_type,
      status: input.status,
      description: input.description,
      va_reference_id: input.va_reference_id,
      created_at: now,
      updated_at: now,
      metadata: input.metadata ?? {},
    };
    this.cases.set(row.case_id, row);
    return row;
  }

  async getCasesByPerson(personId: string): Promise<BenefitCase[]> {
    return [...this.cases.values()].filter((c) => c.person_id === personId);
  }

  async getCaseById(caseId: string): Promise<BenefitCase | null> {
    return this.cases.get(caseId) ?? null;
  }

  async updateCaseStatus(
    caseId: string,
    status: string,
    metadata?: Record<string, unknown>
  ): Promise<BenefitCase> {
    const existing = this.cases.get(caseId);
    if (!existing) throw new Error(`Case not found: ${caseId}`);
    const updated: BenefitCase = {
      ...existing,
      status,
      updated_at: new Date(),
      metadata: { ...existing.metadata, ...metadata },
    };
    this.cases.set(caseId, updated);
    return updated;
  }
}

let singleton: InMemoryBenefitCaseRepository | null = null;

export function getBenefitCaseRepository(): BenefitCaseRepository {
  if (!singleton) singleton = new InMemoryBenefitCaseRepository();
  return singleton;
}
