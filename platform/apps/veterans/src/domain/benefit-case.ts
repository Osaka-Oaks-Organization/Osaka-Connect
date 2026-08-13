export interface BenefitCase {
  case_id: string;
  person_id: string;
  case_type: 'appeal' | 'claim' | 'eligibility';
  status: string;
  description: string;
  va_reference_id?: string;
  created_at: Date;
  updated_at: Date;
  metadata: Record<string, unknown>;
}

export interface CreateBenefitCaseInput {
  person_id: string;
  case_type: BenefitCase['case_type'];
  status: string;
  description: string;
  va_reference_id?: string;
  metadata?: Record<string, unknown>;
}

export interface BenefitCaseRepository {
  createCase(input: CreateBenefitCaseInput): Promise<BenefitCase>;
  getCasesByPerson(personId: string): Promise<BenefitCase[]>;
  getCaseById(caseId: string): Promise<BenefitCase | null>;
  updateCaseStatus(
    caseId: string,
    status: string,
    metadata?: Record<string, unknown>
  ): Promise<BenefitCase>;
}
